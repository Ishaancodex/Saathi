import { loadNegativeFeedbackKeywords } from '../config/loadConfig.js';

/**
 * Detects a typed follow-up expressing dissatisfaction with the prior answer
 * (e.g. "that's wrong", "not what I asked"). Same curated-keyword approach as
 * findActionableIntent in topicKeywordTagger.ts, rather than an ML classifier.
 */
export function isNegativeFeedback(message: string): boolean {
  const lower = message.toLowerCase();
  const { keywords } = loadNegativeFeedbackKeywords();
  return keywords.some((keyword) => lower.includes(keyword.toLowerCase()));
}
