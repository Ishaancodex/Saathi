import { getSupabaseClient } from './supabaseClient.js';

export interface NewChatEvent {
  sessionId: string;
  queryText: string;
  scenario: string;
  matchedEntryId?: string;
  matchedScore?: number;
  responseText?: string;
  responseSource: string;
  latencyMs: number;
  /** Set when this turn is a follow-up reacting to a prior closest_answer turn. */
  priorEventId?: string;
  consecutiveOutOfScopeCountBefore: number;
  consecutiveOutOfScopeCountAfter: number;
}

export interface NewFeedbackEvent {
  chatEventId: string;
  rating: string;
  triggersFallback: boolean;
}

/**
 * Bumps last_active_at, inserting the session row (defaulting the streak
 * counter to 0) on first contact. Pass consecutiveOutOfScopeCount to also
 * update the streak on an existing session (from /query); omit it for
 * endpoints like /log/canned that must not clobber the real streak tracked
 * by /query.
 */
export async function upsertSession(sessionId: string, consecutiveOutOfScopeCount?: number): Promise<void> {
  const row: Record<string, unknown> = {
    id: sessionId,
    last_active_at: new Date().toISOString(),
  };
  if (consecutiveOutOfScopeCount !== undefined) {
    row.consecutive_out_of_scope_count = consecutiveOutOfScopeCount;
  }

  const { error } = await getSupabaseClient().from('sessions').upsert(row, { onConflict: 'id' });
  if (error) throw error;
}

export async function insertChatEvent(event: NewChatEvent): Promise<{ id: string }> {
  const { data, error } = await getSupabaseClient()
    .from('chat_events')
    .insert({
      session_id: event.sessionId,
      query_text: event.queryText,
      scenario: event.scenario,
      matched_entry_id: event.matchedEntryId ?? null,
      matched_score: event.matchedScore ?? null,
      response_text: event.responseText ?? null,
      response_source: event.responseSource,
      latency_ms: event.latencyMs,
      prior_event_id: event.priorEventId ?? null,
      consecutive_out_of_scope_count_before: event.consecutiveOutOfScopeCountBefore,
      consecutive_out_of_scope_count_after: event.consecutiveOutOfScopeCountAfter,
    })
    .select('id')
    .single();

  if (error || !data) throw error ?? new Error('insertChatEvent: no row returned');
  return { id: data.id as string };
}

/** Flips dissatisfaction_detected on a PRIOR turn once a later follow-up reads as dissatisfied with it. */
export async function markDissatisfaction(eventId: string): Promise<void> {
  const { error } = await getSupabaseClient().from('chat_events').update({ dissatisfaction_detected: true }).eq('id', eventId);
  if (error) throw error;
}

export async function insertFeedbackEvent(event: NewFeedbackEvent): Promise<void> {
  const { error } = await getSupabaseClient()
    .from('feedback_events')
    .insert({
      chat_event_id: event.chatEventId,
      rating: event.rating,
      triggers_fallback: event.triggersFallback,
    });
  if (error) throw error;
}
