import type { FastifyInstance } from 'fastify';
import type { FeedbackRequest, FeedbackResponse } from '@ask-saathi/shared-types';
import { logFeedbackEvent, logPersistenceError } from '../logging/logEvent.js';
import { buildFallbackPayload } from '../routing/buildFallback.js';
import { insertFeedbackEvent } from '../db/chatEventsRepo.js';

export async function registerFeedbackRoute(app: FastifyInstance): Promise<void> {
  app.post<{ Body: FeedbackRequest }>('/feedback', async (request, reply) => {
    const body = request.body;

    if (!body?.sessionId || !body?.messageId || !body?.rating) {
      return reply.status(400).send({ error: 'sessionId, messageId, and rating are required' });
    }
    if (body.rating !== 'positive' && body.rating !== 'negative') {
      return reply.status(400).send({ error: 'rating must be "positive" or "negative"' });
    }

    logFeedbackEvent({
      timestamp: new Date().toISOString(),
      sessionId: body.sessionId,
      messageId: body.messageId,
      matchedEntryId: body.matchedEntryId,
      rating: body.rating,
    });

    // messageId is the server-issued chat_events.id (QueryResponse.eventId), not the
    // client's local React-key id — best-effort, a Supabase outage must not break feedback.
    try {
      await insertFeedbackEvent({
        chatEventId: body.messageId,
        rating: body.rating,
        triggersFallback: !!body.triggersFallback,
      });
    } catch (err) {
      logPersistenceError('/feedback', err);
    }

    const response: FeedbackResponse =
      body.rating === 'negative' && body.triggersFallback ? { fallback: buildFallbackPayload() } : {};

    return reply.status(200).send(response);
  });
}
