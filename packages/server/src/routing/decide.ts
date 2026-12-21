import type { MatchedAnswer, QueryRequest, QueryResponse } from '@ask-saathi/shared-types';
import { matchQuery, type MatchResult } from '../kb/matcher.js';
import { classifyPhrasing } from './phrasingHeuristic.js';
import { findActionableIntent, type KeywordMatch } from './topicKeywordTagger.js';
import { extractAmenityBookingRequest } from './amenityBookingHeuristic.js';
import { isNegativeFeedback } from './negativeFeedbackHeuristic.js';
import { findClarificationCandidates } from './clarificationHeuristic.js';
import { buildFallbackPayload } from './buildFallback.js';
import { generateAnswer, type GeneratedAnswer, type GenerateAnswerOptions } from './generateAnswer.js';
import { buildScopeCardPayload, loadThresholds } from '../config/loadConfig.js';

const HELP_TRIGGER_RE = /^\/?help$/i;

const GENERIC_OUT_OF_SCOPE_MESSAGE =
  'I can assist you only with community details, society guidelines, FAQs, and unit related queries.\n\nLet me know if I can assist you with something else?';

const GENERIC_ACTIONABLE_MESSAGE =
  "I can help you get to the right place in the app for that — check the relevant section from the home screen.\n\nLet me know if I can assist you with something else?";

/** Consecutive out-of-scope/unresolved turns before the fallback (call CTA) fires. */
const FALLBACK_TRIGGER_COUNT = 2;

function toMatchedAnswer(result: MatchResult, answerMarkdown: string): MatchedAnswer {
  return {
    question: result.entry.question,
    answerMarkdown,
    source: result.entry.source,
  };
}

function buildActionableRedirectResponse(
  keywordMatch: KeywordMatch | undefined,
  matchedEntryId: string | undefined,
  matchedScore: number,
): Pick<QueryResponse, 'scenario' | 'matchedEntryId' | 'matchedScore' | 'redirect' | 'newConsecutiveOutOfScopeCount'> {
  return {
    scenario: 'actionable_redirect',
    matchedEntryId,
    matchedScore,
    redirect: keywordMatch
      ? { message: keywordMatch.intent.message, deepLink: keywordMatch.intent.deepLink }
      : { message: GENERIC_ACTIONABLE_MESSAGE },
    // Actionable requests ARE handled (redirected), just not fetched/answered —
    // this counts as contained, not a miss, so the fallback streak resets.
    newConsecutiveOutOfScopeCount: 0,
  };
}

export interface DecideDeps {
  /** Injectable for tests — defaults to the real embedding-based matchQuery. */
  matchFn?: (message: string) => Promise<MatchResult[]>;
  /** Injectable for tests — defaults to the real Groq-backed generateAnswer (cache-check + Groq call + raw-markdown fallback). */
  generateAnswerFn?: (
    userQuestion: string,
    entry: MatchResult['entry'],
    options: GenerateAnswerOptions,
  ) => Promise<GeneratedAnswer>;
}

export async function decide(request: QueryRequest, deps: DecideDeps = {}): Promise<QueryResponse> {
  const start = Date.now();
  const message = request.message.trim();
  const priorCount = request.context.consecutiveOutOfScopeCount;
  const matchFn = deps.matchFn ?? matchQuery;

  if (HELP_TRIGGER_RE.test(message)) {
    return {
      scenario: 'help',
      scopeCard: buildScopeCardPayload(),
      // Neutral: "help" neither resolves nor fails a query, so it doesn't
      // move the fallback streak either way (flagged as an open decision).
      newConsecutiveOutOfScopeCount: priorCount,
      latencyMs: Date.now() - start,
    };
  }

  // Deterministic override, checked before the matcher: a "book me X"-style
  // request naming one of the known bookable amenities gets the exact
  // templated redirect instead of running through embedding match / the
  // generic keyword-based facility-booking redirect.
  const amenityBooking = extractAmenityBookingRequest(message);
  if (amenityBooking) {
    return {
      scenario: 'actionable_redirect',
      redirect: { message: amenityBooking.message, deepLink: amenityBooking.deepLink },
      // Handled (redirected), not fetched/answered — counts as contained,
      // same rationale as the generic actionable-redirect path.
      newConsecutiveOutOfScopeCount: 0,
      latencyMs: Date.now() - start,
    };
  }

  // Cheap check before touching the matcher: if the prior turn served a
  // best-effort "closest answer" and this message reads as dissatisfaction
  // with it, apologize and hand off to the fallback card directly.
  if (request.context.lastScenarioWasClosestAnswer && isNegativeFeedback(message)) {
    return {
      scenario: 'fallback',
      matchedScore: 0,
      fallback: buildFallbackPayload(),
      newConsecutiveOutOfScopeCount: 0,
      // Verdict belongs to the PRIOR turn (the closest_answer being rejected),
      // not this one — the route layer uses this + context.lastEventId to
      // flag that prior chat_events row's dissatisfaction_detected column.
      dissatisfactionWithPriorTurn: true,
      latencyMs: Date.now() - start,
    };
  }

  const thresholds = loadThresholds();
  const results = await matchFn(message);
  const top = results[0];
  const topScore = top?.score ?? 0;
  const generateAnswerFn = deps.generateAnswerFn ?? generateAnswer;

  let partial: Omit<QueryResponse, 'latencyMs'>;

  if (top && topScore >= thresholds.highConfidence) {
    const phrasing = classifyPhrasing(message);
    if (phrasing === 'informational') {
      const generated = await generateAnswerFn(message, top.entry, { cacheable: true });
      partial = {
        scenario: 'direct_answer',
        matchedEntryId: top.entry.id,
        matchedScore: topScore,
        answer: toMatchedAnswer(top, generated.text),
        responseSource: generated.source,
        newConsecutiveOutOfScopeCount: 0,
      };
    } else {
      partial = buildActionableRedirectResponse(findActionableIntent(message), top.entry.id, topScore);
    }
  } else if (top && topScore >= thresholds.lowConfidenceFloor) {
    // If the prior turn was also a 'closest_answer' hedge and this message's
    // own best match lands on the SAME entry again, the resident is very
    // likely following up on the exact thing the hedge referenced but didn't
    // state ("...mentions X under step 4") — answer directly this time
    // instead of hedging again, per the confirmed fix design.
    const isFollowUpOnSameEntry =
      Boolean(request.context.lastScenarioWasClosestAnswer) && request.context.lastMatchedEntryId === top.entry.id;

    // On a FRESH (non-follow-up) match in this band, check for a genuine
    // multi-candidate toss-up before confidently guessing — embedding
    // similarity alone can't reliably separate e.g. "pre-approve a guest"
    // from "guest move-in" at this confidence range, and confidently
    // answering the wrong one is exactly the bug this check fixes (the
    // answer card's header shows the MATCHED entry's question, not the
    // resident's literal text, so a wrong pick reads as "it answered a
    // different question than I asked"). An active follow-up-elaboration
    // flow is a stronger, more specific signal than a same-turn embedding
    // coincidence, so it's checked first and skips this entirely.
    const clarificationOptions = isFollowUpOnSameEntry ? undefined : findClarificationCandidates(results);

    if (clarificationOptions) {
      partial = {
        scenario: 'clarification',
        matchedScore: topScore,
        clarification: {
          message: "I'm not entirely sure what you mean — did you mean one of these?",
          options: clarificationOptions,
        },
        // Unresolved until the user picks one — same semantics as closest_answer.
        newConsecutiveOutOfScopeCount: priorCount,
      };
    } else {
      const generated = await generateAnswerFn(message, top.entry, {
        // Never cached: a hedge is tied to the literal phrasing that produced
        // it (and may quote it back), so reusing it for a different question
        // on the same entry would silently serve a wrong/stale answer — this
        // was the root cause of the reported bug.
        cacheable: false,
        isFollowUpElaboration: isFollowUpOnSameEntry,
      });
      partial = {
        scenario: 'closest_answer',
        matchedEntryId: top.entry.id,
        matchedScore: topScore,
        answer: toMatchedAnswer(top, generated.text),
        responseSource: generated.source,
        // Unresolved until the user confirms/rejects the closest answer — only
        // counts as a miss if the *next* turn also fails to resolve. EXCEPT
        // when we just delivered a direct elaboration on the same topic —
        // that's a resolution, not another guess, so reset the streak.
        newConsecutiveOutOfScopeCount: isFollowUpOnSameEntry ? 0 : priorCount,
      };
    }
  } else {
    const keywordMatch = findActionableIntent(message);
    if (keywordMatch) {
      partial = buildActionableRedirectResponse(keywordMatch, top?.entry.id, topScore);
    } else {
      // Before giving up (generic out-of-scope message, or the 2-miss
      // fallback/call-CTA), check whether there's a genuine multi-candidate
      // toss-up worth asking the user to disambiguate — offering to help
      // beats giving up whenever there's real signal. This can preempt the
      // fallback/call-CTA even on a would-be 2nd consecutive miss.
      const clarificationOptions = findClarificationCandidates(results);
      if (clarificationOptions) {
        partial = {
          scenario: 'clarification',
          matchedScore: topScore,
          clarification: {
            message: "I'm not entirely sure what you mean — did you mean one of these?",
            options: clarificationOptions,
          },
          // Unresolved until the user picks one or the next turn resolves
          // another way — same semantics as closest_answer.
          newConsecutiveOutOfScopeCount: priorCount,
        };
      } else {
        const newCount = priorCount + 1;
        if (newCount >= FALLBACK_TRIGGER_COUNT) {
          partial = {
            scenario: 'fallback',
            matchedScore: topScore,
            fallback: buildFallbackPayload(),
            // Reset after serving the fallback so the next turn starts fresh
            // instead of fallback-looping on every subsequent message.
            newConsecutiveOutOfScopeCount: 0,
          };
        } else {
          partial = {
            scenario: 'out_of_scope',
            matchedScore: topScore,
            outOfScopeMessage: GENERIC_OUT_OF_SCOPE_MESSAGE,
            newConsecutiveOutOfScopeCount: newCount,
          };
        }
      }
    }
  }

  return { ...partial, latencyMs: Date.now() - start };
}
