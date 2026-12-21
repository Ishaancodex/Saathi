import type { FastifyInstance } from 'fastify';
import type { MatchedAnswer } from '@ask-saathi/shared-types';
import { getEntryById } from '../kb/matcher.js';

/** Deterministic lookup for canned flows (e.g. starter chips) — no embedding call, no matcher scan. */
export async function registerKbEntryRoute(app: FastifyInstance): Promise<void> {
  app.get<{ Params: { id: string } }>('/kb/entry/:id', async (request, reply) => {
    const entry = getEntryById(request.params.id);

    if (!entry) {
      return reply.status(404).send({ error: 'not found' });
    }

    const answer: MatchedAnswer = {
      question: entry.question,
      answerMarkdown: entry.answerMarkdown,
      source: entry.source,
    };

    return reply.status(200).send(answer);
  });
}
