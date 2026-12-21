import type { KpiSummary, ScenarioType } from '@ask-saathi/shared-types';
import { getSupabaseClient } from '../db/supabaseClient.js';

const SCENARIOS: ScenarioType[] = [
  'help',
  'direct_answer',
  'closest_answer',
  'out_of_scope',
  'actionable_redirect',
  'fallback',
];

async function countChatEvents(build?: (query: ReturnType<typeof baseCountQuery>) => ReturnType<typeof baseCountQuery>): Promise<number> {
  let query = baseCountQuery();
  if (build) query = build(query);
  const { count, error } = await query;
  if (error) throw error;
  return count ?? 0;
}

function baseCountQuery() {
  return getSupabaseClient().from('chat_events').select('*', { count: 'exact', head: true });
}

/**
 * A handful of small count-only queries rather than one big fetch-and-reduce
 * — cheap on an events table this size, and every query stays a single
 * indexed count instead of pulling rows into Node just to tally them.
 * Not on the chat hot path (dashboard load only), so simplicity here beats
 * collapsing into one aggregate SQL view.
 */
export async function getKpis(): Promise<KpiSummary> {
  const totalEvents = await countChatEvents();

  const scenarioMixEntries = await Promise.all(
    SCENARIOS.map(async (scenario) => [scenario, await countChatEvents((q) => q.eq('scenario', scenario))] as const),
  );
  const scenarioMix = Object.fromEntries(scenarioMixEntries);

  const fallbackCount = scenarioMix.fallback ?? 0;
  const fallbackRate = totalEvents > 0 ? fallbackCount / totalEvents : null;
  const containmentRate = totalEvents > 0 ? 1 - fallbackCount / totalEvents : null;

  const dissatisfactionCount = await countChatEvents((q) => q.eq('dissatisfaction_detected', true));
  const closestAnswerCount = scenarioMix.closest_answer ?? 0;
  const inferredDissatisfactionRate = closestAnswerCount > 0 ? dissatisfactionCount / closestAnswerCount : null;

  const cacheHitCount = await countChatEvents((q) => q.eq('response_source', 'cache_hit'));
  const groqGeneratedCount = await countChatEvents((q) => q.eq('response_source', 'groq_generated'));
  const cacheAttempts = cacheHitCount + groqGeneratedCount;
  const cacheHitRate = cacheAttempts > 0 ? cacheHitCount / cacheAttempts : null;

  const supabase = getSupabaseClient();
  const { count: positiveCount, error: posError } = await supabase
    .from('feedback_events')
    .select('*', { count: 'exact', head: true })
    .eq('rating', 'positive');
  if (posError) throw posError;

  const { count: negativeCount, error: negError } = await supabase
    .from('feedback_events')
    .select('*', { count: 'exact', head: true })
    .eq('rating', 'negative');
  if (negError) throw negError;

  const totalFeedback = (positiveCount ?? 0) + (negativeCount ?? 0);
  const csatRate = totalFeedback > 0 ? (positiveCount ?? 0) / totalFeedback : null;

  return {
    totalEvents,
    scenarioMix,
    containmentRate,
    fallbackRate,
    csat: { positiveCount: positiveCount ?? 0, negativeCount: negativeCount ?? 0, rate: csatRate },
    inferredDissatisfactionRate,
    cache: { cacheHitCount, groqGeneratedCount, hitRate: cacheHitRate },
  };
}
