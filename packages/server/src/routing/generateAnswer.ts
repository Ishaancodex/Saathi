import type { KBEntryWithEmbedding } from '@ask-saathi/shared-types';
import { loadGroqConfig } from '../config/loadConfig.js';
import { callGroq } from '../groq/groqClient.js';
import { getCachedResponse, recordCacheHit, upsertCachedResponse, type CachedResponse } from '../db/responseCacheRepo.js';

export interface GeneratedAnswer {
  text: string;
  source: 'groq_generated' | 'cache_hit' | 'kb_raw_fallback';
}

export interface GenerateAnswerDeps {
  /** Injectable for tests — defaults to the real Groq call. */
  callGroqFn?: (systemPrompt: string, userMessage: string) => Promise<string>;
  /** Injectable for tests — defaults to the real Supabase-backed cache. */
  getCachedResponseFn?: (matchedEntryId: string) => Promise<CachedResponse | null>;
  recordCacheHitFn?: (matchedEntryId: string) => Promise<void>;
  upsertCachedResponseFn?: (matchedEntryId: string, generatedResponse: string, model: string) => Promise<void>;
}

type KBEntryForGeneration = Pick<KBEntryWithEmbedding, 'id' | 'question' | 'answerMarkdown'>;

export interface GenerateAnswerOptions {
  /**
   * Whether this answer is safe to cache/reuse across different questions
   * that map to the same entry. Only true for high-confidence direct
   * answers — a 'closest_answer' hedge is tied to the literal phrasing of
   * the question that produced it (it may even quote the question back,
   * e.g. "doesn't specifically address X"), so replaying it verbatim for a
   * different question on the same entry would be wrong. Required (not
   * defaulted) so call sites must consciously opt in to caching.
   */
  cacheable: boolean;
  /**
   * True when this is a same-topic follow-up to a prior 'closest_answer'
   * hedge on the same KB entry — the resident is likely asking for the
   * detail the hedge referenced but didn't state. Adds a directive to the
   * (per-call, non-cached) user message asking Groq to answer directly
   * instead of hedging again.
   */
  isFollowUpElaboration?: boolean;
}

const ELABORATION_DIRECTIVE =
  "Note: this is a follow-up in the same conversation. Your previous reply mentioned this topic might be covered without stating the detail directly. The resident is now asking for that detail — answer plainly and concretely using the reference content above. Do not say the content doesn't address the question.";

function buildUserMessage(userQuestion: string, entry: KBEntryForGeneration, isFollowUpElaboration?: boolean): string {
  const lines = [
    `Reference help-doc question: "${entry.question}"`,
    'Reference help-doc content:',
    entry.answerMarkdown,
    '',
    `The resident asked: "${userQuestion}"`,
  ];
  if (isFollowUpElaboration) {
    lines.push('', ELABORATION_DIRECTIVE);
  }
  return lines.join('\n');
}

/**
 * Even a high-confidence embedding match can produce a hedged Groq response
 * — match confidence measures topical similarity, not whether the matched
 * content literally answers the specific question asked. A hedge is tied to
 * the exact phrasing that produced it (it may quote the question back), so
 * it must never be cached regardless of scenario/confidence tier — caching
 * one is exactly what caused the reported bug (a stale hedge served
 * verbatim to every future question mapping to that entry).
 *
 * A fixed substring list previously used here missed adverb-modified
 * phrasing (e.g. Groq saying "doesn't *actually* address" instead of
 * "doesn't address"), which let a hedge slip past and get cached — regexes
 * tolerant of an inserted adverb close that gap.
 */
const HEDGE_RE =
  /\b(doesn't|does not|isn't|is not|wasn't|was not)\s+(specifically\s+|actually\s+|really\s+|explicitly\s+|directly\s+)?(address|mention|cover|discuss|explain|say|talk about)\b/i;
const HEDGE_PASSIVE_RE =
  /\b(isn't|is not|wasn't|was not)\s+(specifically\s+|actually\s+|explicitly\s+)?(covered|addressed|mentioned|discussed)\b/i;

function looksLikeHedge(text: string): boolean {
  return HEDGE_RE.test(text) || HEDGE_PASSIVE_RE.test(text);
}

/**
 * Generates a RAG-style answer grounded in the matched KB entry. When
 * options.cacheable is true, checks the response_cache first (keyed by
 * entry.id) to bound Groq API consumption; when false, always calls Groq
 * fresh and never reads or writes the cache. Never throws — any cache or
 * Groq failure falls back to the raw KB markdown so an LLM/DB outage never
 * breaks a chat turn.
 */
export async function generateAnswer(
  userQuestion: string,
  entry: KBEntryForGeneration,
  options: GenerateAnswerOptions,
  deps: GenerateAnswerDeps = {},
): Promise<GeneratedAnswer> {
  const getCached = deps.getCachedResponseFn ?? getCachedResponse;
  const recordHit = deps.recordCacheHitFn ?? recordCacheHit;
  const upsertCached = deps.upsertCachedResponseFn ?? upsertCachedResponse;
  const callGroqFn = deps.callGroqFn ?? callGroq;

  if (options.cacheable) {
    try {
      const cached = await getCached(entry.id);
      if (cached) {
        try {
          await recordHit(entry.id);
        } catch {
          // Best-effort — a failed hit-count bump must not stop us serving the cached answer.
        }
        return { text: cached.generatedResponse, source: 'cache_hit' };
      }
    } catch {
      // Cache lookup failed (e.g. Supabase down) — fall through to a live Groq call.
    }
  }

  try {
    const config = loadGroqConfig();
    const text = await callGroqFn(config.systemPrompt, buildUserMessage(userQuestion, entry, options.isFollowUpElaboration));
    if (options.cacheable && !looksLikeHedge(text)) {
      try {
        await upsertCached(entry.id, text, config.model);
      } catch {
        // Best-effort — a failed cache write must not stop us returning the freshly generated answer.
      }
    }
    return { text, source: 'groq_generated' };
  } catch {
    return { text: entry.answerMarkdown, source: 'kb_raw_fallback' };
  }
}
