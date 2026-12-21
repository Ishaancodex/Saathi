-- Ask Saathi analytics: core session/event schema (Phase 1).
-- Normalized columns (not JSONB) so the dashboard's charting/BI layer can
-- query columns directly. KB question/answer text is intentionally NOT
-- duplicated here — dashboard/analytics code resolves canonical question
-- text by joining matched_entry_id against the existing local KB index
-- (packages/server/src/kb/matcher.ts's getEntryById), keeping this database
-- purely about events/sessions/feedback.

create table if not exists sessions (
  id uuid primary key,
  user_id text,
  started_at timestamptz not null default now(),
  last_active_at timestamptz not null default now(),
  consecutive_out_of_scope_count int not null default 0
);

create table if not exists chat_events (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id),
  created_at timestamptz not null default now(),
  query_text text not null,
  scenario text not null,
  matched_entry_id text,
  matched_score real,
  response_text text,
  -- 'kb_raw' | 'canned' | 'redirect' | 'fallback' | 'scope_card' | 'out_of_scope'
  -- | 'groq_generated' | 'cache_hit' | 'kb_raw_fallback' (Phase 2 values) —
  -- see @ask-saathi/shared-types' ResponseSource union, kept in sync manually
  -- since Postgres doesn't share TS union types.
  response_source text not null,
  latency_ms int not null,
  -- Set true when a later turn's follow-up message reads as dissatisfaction
  -- with THIS turn (see prior_event_id on the later row, and
  -- QueryRequestContext.lastEventId / QueryResponse.dissatisfactionWithPriorTurn).
  dissatisfaction_detected boolean not null default false,
  -- Set on the follow-up turn itself, pointing back at the turn it is
  -- reacting to (only meaningful when this row caused the referenced row's
  -- dissatisfaction_detected to flip true).
  prior_event_id uuid references chat_events(id),
  consecutive_out_of_scope_count_before int not null,
  consecutive_out_of_scope_count_after int not null
);

create index if not exists chat_events_session_id_idx on chat_events (session_id);
create index if not exists chat_events_matched_entry_id_idx on chat_events (matched_entry_id);
create index if not exists chat_events_created_at_idx on chat_events (created_at);

create table if not exists feedback_events (
  id uuid primary key default gen_random_uuid(),
  chat_event_id uuid not null references chat_events(id),
  rating text not null,
  triggers_fallback boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists feedback_events_chat_event_id_idx on feedback_events (chat_event_id);

-- FAQ / question repository view. Two distinct bucketing strategies unioned
-- into one queryable shape, per the plan's "unanswered bucket" decision:
--   - matched rows: bucketed by matched_entry_id (the KB matcher's stable id)
--   - unmatched rows (out_of_scope/fallback with no match): bucketed by
--     normalized query text, so distinct unanswered questions don't all
--     collapse into a single NULL group.
create or replace view v_faq as
select
  bucket_key,
  bucket_type,
  max(matched_entry_id) as matched_entry_id,
  count(*) as total_frequency,
  count(*) filter (where rating = 'positive') as satisfied_count,
  count(*) filter (where rating = 'negative') as dissatisfied_count,
  count(*) filter (where dissatisfaction_detected) as inferred_dissatisfied_count,
  max(created_at) as last_asked_at,
  (array_agg(sample_query_text order by created_at desc))[1] as sample_query_text
from (
  select
    ce.id,
    ce.created_at,
    ce.matched_entry_id,
    ce.dissatisfaction_detected,
    ce.query_text as sample_query_text,
    coalesce(ce.matched_entry_id, 'text:' || lower(trim(ce.query_text))) as bucket_key,
    case when ce.matched_entry_id is not null then 'matched' else 'unmatched' end as bucket_type,
    fe.rating
  from chat_events ce
  left join feedback_events fe on fe.chat_event_id = ce.id
) t
group by bucket_key, bucket_type;
