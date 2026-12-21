import type { ClarificationOption } from '@ask-saathi/shared-types';
import type { MatchResult } from '../kb/matcher.js';
import { loadClarificationConfig } from '../config/loadConfig.js';

/**
 * Distinguishes "genuinely ambiguous but on-topic" from "truly unrelated"
 * below the KB matcher's lowConfidenceFloor. A single new score cutoff
 * can't do this alone — thresholds.json's own calibration notes show
 * unrelated queries and borderline in-scope queries overlap in the same
 * score range (~0.3-0.4) with this small local model. Requiring MULTIPLE
 * candidates clustered close together (a genuine toss-up between specific
 * topics) is a much stronger signal than one weak guess in isolation.
 */
export function findClarificationCandidates(results: MatchResult[]): ClarificationOption[] | undefined {
  const { scoreFloor, scoreDelta, maxOptions } = loadClarificationConfig();
  const top = results[0];
  if (!top || top.score < scoreFloor) return undefined;

  const clustered = results.filter((result) => top.score - result.score <= scoreDelta);
  if (clustered.length < 2) return undefined; // a single isolated guess isn't a toss-up

  return clustered.slice(0, maxOptions).map((result) => ({
    question: result.entry.question,
    matchedEntryId: result.entry.id,
  }));
}
