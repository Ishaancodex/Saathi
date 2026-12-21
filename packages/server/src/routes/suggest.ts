import type { FastifyInstance } from 'fastify';
import type { SuggestRequest, SuggestResponse } from '@ask-saathi/shared-types';
import { matchQuery } from '../kb/matcher.js';
import { loadThresholds } from '../config/loadConfig.js';
import { pickSuggestMatch } from '../routing/suggestHeuristic.js';

/**
 * Lightweight "did you mean?" lookup for the live-typing chip. Calls the
 * matcher directly — bypasses decide() entirely, so it never mutates session
 * state (consecutiveOutOfScopeCount) or produces a logged query event.
 */
export async function registerSuggestRoute(app: FastifyInstance): Promise<void> {
  app.post<{ Body: SuggestRequest }>('/suggest', async (request, reply) => {
    const body = request.body;

    if (!body || typeof body.message !== 'string' || !body.message.trim()) {
      return reply.status(400).send({ error: 'message is required' });
    }

    const thresholds = loadThresholds();
    const results = await matchQuery(body.message);

    const response: SuggestResponse = {
      match: pickSuggestMatch(results, thresholds),
    };

    return reply.status(200).send(response);
  });
}
