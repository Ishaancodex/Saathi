-- Ask Saathi analytics: Groq response cache (Phase 2).
-- Keyed by the local embedding matcher's stable matched_entry_id — the
-- matcher already resolves any phrasing to that id, so a plain key-value
-- cache here is sufficient without a second vector-search system.

create table if not exists response_cache (
  matched_entry_id text primary key,
  generated_response text not null,
  model text not null,
  created_at timestamptz not null default now(),
  last_used_at timestamptz not null default now(),
  hit_count int not null default 0
);

-- Atomic increment (avoids a lost-update race vs. a select-then-update
-- round trip from the app) — called via cache-hit path, never on write.
create or replace function increment_response_cache_hit(p_matched_entry_id text)
returns void
language sql
as $$
  update response_cache
  set hit_count = hit_count + 1, last_used_at = now()
  where matched_entry_id = p_matched_entry_id;
$$;
