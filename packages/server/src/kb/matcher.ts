import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { KBEntryWithEmbedding, KBIndex } from '@ask-saathi/shared-types';
import { cosineSimilarity, getDefaultEmbeddingProvider } from '@ask-saathi/kb-pipeline';
import { buildVocabulary, generateCorrectionCandidates } from './typoCorrection.js';
import { loadThresholds } from '../config/loadConfig.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const INDEX_PATH = resolve(__dirname, './index.json');

let cachedIndex: KBIndex | null = null;
let cachedVocabulary: Set<string> | null = null;

/** Bounds how many typo-corrected variants get an extra embed call, to keep worst-case latency predictable. */
const MAX_CORRECTION_CANDIDATES = 4;

function loadIndex(): KBIndex {
  if (!cachedIndex) {
    cachedIndex = JSON.parse(readFileSync(INDEX_PATH, 'utf-8')) as KBIndex;
  }
  return cachedIndex;
}

/**
 * Only caches for the real default index — a caller-supplied test fixture
 * index must always get a freshly-built vocabulary matching THAT fixture,
 * never a stale one cached from a previous real (or different-fixture) call.
 */
function loadVocabulary(index: KBIndex, isDefaultIndex: boolean): Set<string> {
  if (!isDefaultIndex) {
    return buildVocabulary(index);
  }
  if (!cachedVocabulary) {
    cachedVocabulary = buildVocabulary(index);
  }
  return cachedVocabulary;
}

export interface MatchResult {
  entry: KBEntryWithEmbedding;
  score: number;
}

export interface MatchQueryOptions {
  /** Injectable for tests — defaults to the real bundled kb/index.json. */
  index?: KBIndex;
  /** Injectable for tests — defaults to the real local MiniLM provider. */
  embedFn?: (texts: string[]) => Promise<number[][]>;
}

function scoreAgainst(index: KBIndex, queryEmbedding: number[]): MatchResult[] {
  const scored: MatchResult[] = index.entries.map((entry) => ({
    entry,
    score: cosineSimilarity(queryEmbedding, entry.embedding),
  }));
  scored.sort((a, b) => b.score - a.score);
  return scored;
}

/**
 * Embeds the live user message with the same local model used at KB-build
 * time, then does a linear in-memory cosine-similarity scan against all KB
 * entries (~100, sub-millisecond — no vector DB needed at this scale).
 * Returns results sorted best-match-first.
 *
 * When the raw-message match is below highConfidence, also tries several
 * typo-corrected variants (spelling-corrected against the KB's own question
 * vocabulary — the fully-combined correction plus each individual word's
 * correction tried on its own) and keeps whichever scores highest — a bad
 * correction guess can therefore never make the result worse than doing
 * nothing, only equal or better. Trying single-word variants separately
 * recovers cases where one word's correction is good but bundling it with
 * another word's bad/uncertain correction would have masked it.
 */
export async function matchQuery(
  message: string,
  options: MatchQueryOptions = {},
): Promise<MatchResult[]> {
  const index = options.index ?? loadIndex();
  const embed = options.embedFn ?? ((texts: string[]) => getDefaultEmbeddingProvider().embed(texts));

  const [queryEmbedding] = await embed([message]);
  const rawResults = scoreAgainst(index, queryEmbedding!);

  const topScore = rawResults[0]?.score ?? 0;
  if (topScore >= loadThresholds().highConfidence) {
    return rawResults; // already a confident match — no need to try correcting it
  }

  const vocabulary = loadVocabulary(index, !options.index);
  const candidates = generateCorrectionCandidates(message, vocabulary).slice(0, MAX_CORRECTION_CANDIDATES);
  if (candidates.length === 0) {
    return rawResults; // nothing to correct
  }

  let best = rawResults;
  let bestScore = topScore;

  for (const candidate of candidates) {
    const [candidateEmbedding] = await embed([candidate]);
    const candidateResults = scoreAgainst(index, candidateEmbedding!);
    const candidateScore = candidateResults[0]?.score ?? 0;
    if (candidateScore > bestScore) {
      best = candidateResults;
      bestScore = candidateScore;
    }
  }

  return best;
}

/** Direct id lookup for canned/deterministic flows — no embedding call, no matcher involved. */
export function getEntryById(id: string): KBEntryWithEmbedding | undefined {
  return loadIndex().entries.find((entry) => entry.id === id);
}
