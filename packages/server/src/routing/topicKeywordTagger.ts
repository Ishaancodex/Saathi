import { loadActionableIntents, type ActionableIntent } from '../config/loadConfig.js';

export interface KeywordMatch {
  intentKey: string;
  intent: ActionableIntent;
}

/**
 * Second signal for the actionable-vs-non-actionable out-of-scope split.
 *
 * Empirically (see packages/kb-pipeline spot-check against the real corpus),
 * short imperative queries like "Book me a slot for swimming pool" score
 * LOW on embedding similarity against the KB (~0.35) — in the same range as
 * genuinely unrelated queries like "nearest coffee shop" (~0.29). Embedding
 * similarity alone can't reliably separate "in-scope topic, oddly phrased"
 * from "truly unrelated" at that range with this small local model. A
 * curated keyword table (derived from the KB's own section topics) is used
 * as a second signal specifically for that split.
 */
export function findActionableIntent(message: string): KeywordMatch | undefined {
  const lower = message.toLowerCase();
  const { intents } = loadActionableIntents();

  for (const [intentKey, intent] of Object.entries(intents)) {
    if (intent.keywords.some((keyword) => lower.includes(keyword.toLowerCase()))) {
      return { intentKey, intent };
    }
  }
  return undefined;
}
