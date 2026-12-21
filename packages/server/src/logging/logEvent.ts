import type { FeedbackLogEvent, QueryLogEvent } from '@ask-saathi/shared-types';

/**
 * Structured JSON events to stdout — pipeable to any log aggregator later.
 * No analytics backend is built in v1.0, just this hook, sized to the
 * roadmap's Phase 1 success metrics: matchedScore sampling -> intent
 * accuracy; scenario ratios -> containment/fallback rate; latencyMs ->
 * p50/p90; feedback rating -> CSAT proxy.
 */
export function logQueryEvent(event: QueryLogEvent): void {
  console.log(JSON.stringify({ type: 'query', ...event }));
}

export function logFeedbackEvent(event: FeedbackLogEvent): void {
  console.log(JSON.stringify({ type: 'feedback', ...event }));
}

/** Supabase client errors are plain objects ({message, details, hint, code}), not Error instances. */
function extractErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (err && typeof err === 'object' && 'message' in err) return String((err as { message: unknown }).message);
  return String(err);
}

/** Best-effort persistence (Supabase/Groq) failures are logged here, never thrown — a DB/LLM outage must never break a chat turn. */
export function logPersistenceError(route: string, err: unknown): void {
  console.error(JSON.stringify({ type: 'persistence_error', route, error: extractErrorMessage(err) }));
}
