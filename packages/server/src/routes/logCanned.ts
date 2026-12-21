import type { FastifyInstance } from 'fastify';
import type { LogCannedRequest, LogCannedResponse } from '@ask-saathi/shared-types';
import { getEntryById } from '../kb/matcher.js';
import { insertChatEvent, upsertSession } from '../db/chatEventsRepo.js';
import { logPersistenceError } from '../logging/logEvent.js';

/**
 * Lightweight persistence-only endpoint for starter-chip / canned-flow
 * usage. These never go through decide()/matchQuery (a deterministic KB
 * entry id is already known client-side), so they'd otherwise be invisible
 * to the FAQ repository and unjoinable to feedback — this gives them a real
 * eventId the same way /query does, without distorting /query's own
 * matcher/heuristic-event semantics.
 */
export async function registerLogCannedRoute(app: FastifyInstance): Promise<void> {
  app.post<{ Body: LogCannedRequest }>('/log/canned', async (request, reply) => {
    const body = request.body;

    if (!body?.sessionId || !body?.kbEntryId || !body?.label) {
      return reply.status(400).send({ error: 'sessionId, kbEntryId, and label are required' });
    }

    const entry = getEntryById(body.kbEntryId);
    if (!entry) {
      return reply.status(404).send({ error: 'kbEntryId not found' });
    }

    const response: LogCannedResponse = {};

    try {
      await upsertSession(body.sessionId);
      const { id: eventId } = await insertChatEvent({
        sessionId: body.sessionId,
        queryText: body.label,
        scenario: 'direct_answer',
        matchedEntryId: entry.id,
        matchedScore: 1,
        responseText: entry.answerMarkdown,
        responseSource: 'canned',
        latencyMs: 0,
        consecutiveOutOfScopeCountBefore: 0,
        consecutiveOutOfScopeCountAfter: 0,
      });
      response.eventId = eventId;
    } catch (err) {
      logPersistenceError('/log/canned', err);
    }

    return reply.status(200).send(response);
  });
}
