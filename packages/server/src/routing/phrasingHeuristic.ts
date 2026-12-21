/**
 * Distinguishes informational ("how do I...") from actionable/transactional
 * ("book me...") phrasing on an in-scope-topic query. v1.0 is fetch-only —
 * imperative requests get redirected to the real app screen (Scenario 4)
 * instead of answered, since the bot can't perform writes yet.
 *
 * Lightweight regex table, not a second model call — keeps v1.0 latency and
 * complexity low. Expected to need tuning against real misclassified logged
 * queries once the bot is live.
 */

const INFORMATIONAL_PATTERNS: RegExp[] = [
  /^(how (do|does|can) i)\b/i,
  /^(what is|what are|what's)\b/i,
  /^(can you tell me|could you tell me)\b/i,
  /^(where (do|can) i)\b/i,
  /^(is there|are there)\b/i,
  /^(when (do|does|can) i)\b/i,
];

const ACTIONABLE_PATTERNS: RegExp[] = [
  /\b(book|raise|add|pay|cancel|submit|approve|register|create|extend|renew|invite)\s+(me|my|for me|us)\b/i,
  /^(book|raise|pay|add|cancel|submit|register|create|extend|renew|invite)\b/i,
];

export type Phrasing = 'informational' | 'actionable';

export function classifyPhrasing(message: string): Phrasing {
  const trimmed = message.trim();

  if (INFORMATIONAL_PATTERNS.some((pattern) => pattern.test(trimmed))) {
    return 'informational';
  }
  if (ACTIONABLE_PATTERNS.some((pattern) => pattern.test(trimmed))) {
    return 'actionable';
  }
  // Safer default: most helpguide.md entries are already "How do I..."
  // phrased, so an unmatched query is more likely informational than not.
  return 'informational';
}
