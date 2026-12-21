import type { SuggestResponse } from '@ask-saathi/shared-types';
import type { MatchResult } from '../kb/matcher.js';
import type { Thresholds } from '../config/loadConfig.js';
import { findClarificationCandidates } from './clarificationHeuristic.js';

export type SuggestMatch = NonNullable<SuggestResponse['match']>;

/**
 * Decides what (if anything) the live-typing "Did you mean?" chip should
 * show. Suppresses the suggestion — rather than confidently offering the
 * wrong one — whenever the top match has a close competitor, using the same
 * toss-up detection as the below-floor and closest_answer clarification
 * paths in decide(). A chip is worse than no chip when it's wrong: the user
 * has no way to tell it's a guess, so an ambiguous top score should stay
 * silent instead of confidently pointing at a coin-flip candidate.
 */
export function pickSuggestMatch(results: MatchResult[], thresholds: Thresholds): SuggestMatch | null {
  const top = results[0];
  if (!top || top.score < thresholds.mediumConfidence) return null;
  if (findClarificationCandidates(results)) return null;
  return { question: top.entry.question, matchedEntryId: top.entry.id, score: top.score };
}
