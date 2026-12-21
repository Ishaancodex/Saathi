import type { KBIndex } from '@ask-saathi/shared-types';

/**
 * Words too generic/short to safely typo-correct against — leaving them
 * alone avoids nonsense "corrections" (e.g. "is" nudged toward some
 * unrelated 2-letter vocabulary word) and keeps the vocabulary scan focused
 * on domain-specific terms (vehicle, facility, complaint, ...).
 */
const STOPWORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'do', 'does', 'did', 'how', 'i', 'to', 'of',
  'for', 'in', 'on', 'at', 'and', 'or', 'my', 'me', 'can', 'you', 'it', 'be',
  'this', 'that', 'with', 'from', 'as', 'if',
]);

const MIN_CORRECTABLE_LENGTH = 3;

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((word) => word.length >= 3);
}

/** Distinct domain vocabulary derived from the KB's own question text — cheap to build, tiny (~104 entries), cached by the caller. */
export function buildVocabulary(index: KBIndex): Set<string> {
  const vocabulary = new Set<string>();
  for (const entry of index.entries) {
    for (const word of tokenize(entry.question)) {
      vocabulary.add(word);
    }
  }
  return vocabulary;
}

/** Classic edit-distance DP — hand-rolled, no dependency, same style as the repo's other heuristics. */
export function levenshtein(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const dp: number[][] = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));

  for (let i = 0; i < rows; i++) dp[i]![0] = i;
  for (let j = 0; j < cols; j++) dp[0]![j] = j;

  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i]![j] = Math.min(
        dp[i - 1]![j]! + 1, // deletion
        dp[i]![j - 1]! + 1, // insertion
        dp[i - 1]![j - 1]! + cost, // substitution
      );
    }
  }

  return dp[rows - 1]![cols - 1]!;
}

/** Graduated tolerance — short words have too many close neighbors to safely correct at distance 2. */
function maxDistanceFor(wordLength: number): number {
  return wordLength <= 5 ? 1 : 2;
}

/**
 * Attempts to correct a single word against the KB vocabulary. Only
 * substitutes when the closest vocabulary match is both within a small,
 * length-scaled edit distance AND unambiguously closer than the next-best
 * candidate — an uncertain "correction" is worse than none, since callers
 * compare this against the uncorrected match anyway and keep whichever
 * scores higher. Returns undefined when the word shouldn't be touched
 * (already known, too short/generic, punctuation-mixed, or no confident
 * candidate).
 */
export function correctWord(word: string, vocabulary: Set<string>): string | undefined {
  const lower = word.toLowerCase();
  if (lower.length < MIN_CORRECTABLE_LENGTH || STOPWORDS.has(lower) || vocabulary.has(lower)) {
    return undefined;
  }
  if (!/^[a-z]+$/.test(lower)) {
    return undefined; // skip punctuation-mixed tokens entirely rather than mangling them
  }

  let best: string | undefined;
  let bestDistance = Infinity;
  let secondBestDistance = Infinity;

  for (const candidate of vocabulary) {
    const distance = levenshtein(lower, candidate);
    if (distance < bestDistance) {
      secondBestDistance = bestDistance;
      bestDistance = distance;
      best = candidate;
    } else if (distance < secondBestDistance) {
      secondBestDistance = distance;
    }
  }

  const withinTolerance = best !== undefined && bestDistance > 0 && bestDistance <= maxDistanceFor(lower.length);
  // Required margin scales with the distance itself (the runner-up must be at
  // least twice as far as the best match), not a flat +1. A flat margin let
  // real, unrelated English words slip through as "unambiguous" distance-2
  // corrections whenever only one vocabulary word happened to be nearby —
  // e.g. "invite" (a real word the KB just doesn't use) sat at distance 2
  // from "invoice" with a flat margin of 1, so it got silently rewritten to
  // "invoice" and matched into a completely unrelated invoicing topic. A
  // single-edit (distance 1) typo is safe with the old +1 margin; a two-edit
  // "correction" needs a much clearer gap before it's trustworthy.
  const unambiguous = secondBestDistance - bestDistance >= bestDistance;

  return withinTolerance && unambiguous ? best : undefined;
}

/**
 * Best-effort spelling correction against the KB's own vocabulary, applying
 * a correction to every correctable word at once. Kept for callers that just
 * want the single best-guess combined correction — see
 * generateCorrectionCandidates for callers that want to try individual
 * word corrections separately too.
 */
export function correctTypos(message: string, vocabulary: Set<string>): string {
  return generateCorrectionCandidates(message, vocabulary)[0] ?? message;
}

/**
 * Produces candidate corrected variants of `message`: the fully-combined
 * correction (every correctable word fixed at once) followed by one variant
 * per individual word correction (only that word fixed, rest left as-is).
 * Trying single-word variants separately — not just the one all-or-nothing
 * combined correction — recovers cases where one word's correction is good
 * but bundling it with another word's bad/uncertain correction would have
 * masked it. Deduplicated and excludes anything identical to `message`;
 * empty array means nothing in the message looked correctable.
 */
export function generateCorrectionCandidates(message: string, vocabulary: Set<string>): string[] {
  const words = message.split(/(\s+)/); // keep whitespace so we can rejoin losslessly
  const corrections = words.map((token) => correctWord(token, vocabulary));

  const candidates: string[] = [];

  if (corrections.some((correction) => correction !== undefined)) {
    const combined = words.map((token, i) => corrections[i] ?? token).join('');
    candidates.push(combined);
  }

  corrections.forEach((correction, i) => {
    if (correction === undefined) return;
    const singleWordVariant = words.map((token, j) => (j === i ? correction : token)).join('');
    candidates.push(singleWordVariant);
  });

  return [...new Set(candidates)].filter((candidate) => candidate !== message);
}
