import type { FeedbackRating, ResponseSource, ScenarioType, SessionSummary, TranscriptTurn } from '@ask-saathi/shared-types';
import { getSupabaseClient } from '../db/supabaseClient.js';
import { getEntryById } from '../kb/matcher.js';

interface SessionRow {
  id: string;
  user_id: string | null;
  started_at: string;
  last_active_at: string;
}

/**
 * N+1 (one count query per session) rather than an embedded-relation count —
 * simpler and more predictable than relying on PostgREST's implicit
 * foreign-key aggregation syntax, and fine at this scale (a paginated
 * dashboard list, not a hot path).
 */
export async function listSessions(limit = 50, offset = 0): Promise<SessionSummary[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('sessions')
    .select('id, user_id, started_at, last_active_at')
    .order('last_active_at', { ascending: false })
    .range(offset, offset + limit - 1);
  if (error) throw error;

  const sessions = (data ?? []) as SessionRow[];
  const counts = await Promise.all(
    sessions.map((s) => supabase.from('chat_events').select('*', { count: 'exact', head: true }).eq('session_id', s.id)),
  );

  return sessions.map((s, i) => {
    const countResult = counts[i];
    if (countResult?.error) throw countResult.error;
    return {
      id: s.id,
      userId: s.user_id,
      startedAt: s.started_at,
      lastActiveAt: s.last_active_at,
      messageCount: countResult?.count ?? 0,
    };
  });
}

interface ChatEventRow {
  id: string;
  created_at: string;
  query_text: string;
  scenario: ScenarioType;
  matched_entry_id: string | null;
  response_text: string | null;
  response_source: ResponseSource;
}

interface FeedbackEventRow {
  chat_event_id: string;
  rating: FeedbackRating;
  created_at: string;
}

export async function getSessionTranscript(sessionId: string): Promise<TranscriptTurn[]> {
  const supabase = getSupabaseClient();
  const { data: events, error } = await supabase
    .from('chat_events')
    .select('id, created_at, query_text, scenario, matched_entry_id, response_text, response_source')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: true });
  if (error) throw error;

  const rows = (events ?? []) as ChatEventRow[];
  const eventIds = rows.map((e) => e.id);

  const { data: feedbackRows, error: feedbackError } = eventIds.length
    ? await supabase.from('feedback_events').select('chat_event_id, rating, created_at').in('chat_event_id', eventIds)
    : { data: [] as FeedbackEventRow[], error: null };
  if (feedbackError) throw feedbackError;

  const feedbackByEventId = new Map((feedbackRows as FeedbackEventRow[]).map((f) => [f.chat_event_id, f]));

  return rows.map((e) => {
    const entry = e.matched_entry_id ? getEntryById(e.matched_entry_id) : undefined;
    const feedback = feedbackByEventId.get(e.id);
    return {
      eventId: e.id,
      createdAt: e.created_at,
      queryText: e.query_text,
      scenario: e.scenario,
      matchedEntryId: e.matched_entry_id,
      canonicalQuestion: entry?.question,
      responseText: e.response_text,
      responseSource: e.response_source,
      feedback: feedback ? { rating: feedback.rating, createdAt: feedback.created_at } : null,
    };
  });
}
