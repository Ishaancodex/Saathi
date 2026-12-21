export type ScenarioType =
  | 'help'
  | 'direct_answer'
  | 'closest_answer'
  | 'clarification'
  | 'out_of_scope'
  | 'actionable_redirect'
  | 'fallback';

export interface KBEntry {
  id: string;
  section: string;
  question: string;
  answerMarkdown: string;
  source: string;
}

export interface KBEntryWithEmbedding extends KBEntry {
  embedding: number[];
}

export interface KBIndex {
  generatedAt: string;
  model: string;
  entries: KBEntryWithEmbedding[];
}

export interface QueryRequestContext {
  consecutiveOutOfScopeCount: number;
  /** Whether the immediately preceding bot turn was a 'closest_answer' awaiting confirmation. */
  lastScenarioWasClosestAnswer?: boolean;
  /** The persisted chat_events row id of the immediately preceding bot turn, so a dissatisfied follow-up can be attributed back to it. */
  lastEventId?: string;
  /** The matchedEntryId of the immediately preceding bot turn, so a same-topic follow-up to a 'closest_answer' can be detected and answered directly instead of hedging again. */
  lastMatchedEntryId?: string;
}

export interface QueryRequest {
  sessionId: string;
  message: string;
  context: QueryRequestContext;
}

export interface MatchedAnswer {
  question: string;
  answerMarkdown: string;
  source: string;
}

export interface BusinessHoursEntry {
  day: string;
  open?: string;
  close?: string;
  closed?: boolean;
}

export interface FallbackPayload {
  message: string;
  hours: BusinessHoursEntry[];
  callNumber: string;
}

export interface RedirectPayload {
  message: string;
  deepLink?: string;
}

export interface ScopeCardPayload {
  intro: string;
  bullets: string[];
}

/**
 * Provenance of the text actually shown to the user, persisted per chat_events
 * row for analytics (Groq cache-hit rate, containment mix, etc). Extended in
 * Phase 2 with 'groq_generated' | 'cache_hit' | 'kb_raw_fallback'.
 */
export type ResponseSource =
  | 'kb_raw'
  | 'canned'
  | 'redirect'
  | 'fallback'
  | 'scope_card'
  | 'out_of_scope'
  | 'groq_generated'
  | 'cache_hit'
  | 'kb_raw_fallback'
  | 'clarification';

export interface ClarificationOption {
  question: string;
  matchedEntryId: string;
}

export interface ClarificationPayload {
  message: string;
  options: ClarificationOption[];
}

export interface QueryResponse {
  scenario: ScenarioType;
  matchedEntryId?: string;
  matchedScore?: number;
  answer?: MatchedAnswer;
  scopeCard?: ScopeCardPayload;
  redirect?: RedirectPayload;
  fallback?: FallbackPayload;
  outOfScopeMessage?: string;
  clarification?: ClarificationPayload;
  newConsecutiveOutOfScopeCount: number;
  latencyMs: number;
  /** The persisted chat_events row id for this turn, once analytics persistence succeeds. Absent if the DB write failed or is unavailable. */
  eventId?: string;
  /** True only when this turn's message was judged as dissatisfaction with the *previous* turn (see QueryRequestContext.lastEventId). */
  dissatisfactionWithPriorTurn?: boolean;
  /** Provenance of answer.answerMarkdown for direct_answer/closest_answer turns (set by decide()'s Groq-generation step); the route persists this into chat_events.response_source. Harmless if the frontend ignores it. */
  responseSource?: ResponseSource;
}

export type FeedbackRating = 'positive' | 'negative';

export interface FeedbackRequest {
  sessionId: string;
  messageId: string;
  matchedEntryId?: string;
  rating: FeedbackRating;
  /** True when a negative rating on a 'closest_answer' message should surface the apology/fallback card. */
  triggersFallback?: boolean;
}

export interface FeedbackResponse {
  fallback?: FallbackPayload;
}

export interface SuggestRequest {
  message: string;
}

export interface SuggestMatch {
  question: string;
  matchedEntryId: string;
  score: number;
}

export interface SuggestResponse {
  match: SuggestMatch | null;
}

export interface LogCannedRequest {
  sessionId: string;
  kbEntryId: string;
  label: string;
}

export interface LogCannedResponse {
  eventId?: string;
}

export interface QueryLogEvent {
  timestamp: string;
  sessionId: string;
  queryText: string;
  scenario: ScenarioType;
  matchedEntryId?: string;
  matchedScore?: number;
  latencyMs: number;
  consecutiveOutOfScopeCountBefore: number;
  consecutiveOutOfScopeCountAfter: number;
}

export interface FeedbackLogEvent {
  timestamp: string;
  sessionId: string;
  messageId: string;
  matchedEntryId?: string;
  rating: FeedbackRating;
}

// --- Dashboard analytics (Phase 3) ---
// Read-only shapes returned by /analytics/* — shared so the dashboard app's
// apiClient.ts and the server's analytics query modules can't drift apart.

export interface KpiSummary {
  totalEvents: number;
  /** Count per ScenarioType, e.g. { direct_answer: 42, fallback: 3, ... }. */
  scenarioMix: Record<string, number>;
  /** 1 - (fallback count / total) — null when there are no events yet. */
  containmentRate: number | null;
  fallbackRate: number | null;
  csat: {
    positiveCount: number;
    negativeCount: number;
    /** positive / (positive + negative) — null when there's no explicit feedback yet. */
    rate: number | null;
  };
  /** dissatisfaction_detected count / closest_answer count — the free-heuristic secondary CSAT signal. */
  inferredDissatisfactionRate: number | null;
  cache: {
    cacheHitCount: number;
    groqGeneratedCount: number;
    /** cacheHitCount / (cacheHitCount + groqGeneratedCount) — null before any Groq-backed answer has been served. */
    hitRate: number | null;
  };
}

export interface FaqRow {
  bucketKey: string;
  bucketType: 'matched' | 'unmatched';
  matchedEntryId: string | null;
  /** Canonical KB question (matched) or the raw normalized query text (unmatched — a content-gap candidate). */
  question: string;
  section?: string;
  totalFrequency: number;
  satisfiedCount: number;
  dissatisfiedCount: number;
  inferredDissatisfiedCount: number;
  lastAskedAt: string;
}

export interface FaqResponse {
  rows: FaqRow[];
}

export interface SessionSummary {
  id: string;
  userId: string | null;
  startedAt: string;
  lastActiveAt: string;
  messageCount: number;
}

export interface SessionsResponse {
  sessions: SessionSummary[];
}

export interface TranscriptTurn {
  eventId: string;
  createdAt: string;
  queryText: string;
  scenario: ScenarioType;
  matchedEntryId: string | null;
  canonicalQuestion?: string;
  responseText: string | null;
  responseSource: ResponseSource;
  feedback: { rating: FeedbackRating; createdAt: string } | null;
}

export interface SessionTranscriptResponse {
  transcript: TranscriptTurn[];
}
