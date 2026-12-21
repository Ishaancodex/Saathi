import type { FastifyInstance } from 'fastify';
import type { QueryRequest, QueryLogEvent, QueryResponse, ResponseSource } from '@ask-saathi/shared-types';
import { decide } from '../routing/decide.js';
import { logQueryEvent, logPersistenceError } from '../logging/logEvent.js';
import { insertChatEvent, markDissatisfaction, upsertSession } from '../db/chatEventsRepo.js';

/** decide() sets response.responseSource for direct_answer/closest_answer (groq_generated/cache_hit/kb_raw_fallback) — every other scenario derives straight from the scenario itself. */
function deriveResponseSource(response: QueryResponse): ResponseSource {
  if (response.responseSource) return response.responseSource;

  switch (response.scenario) {
    case 'help':
      return 'scope_card';
    case 'actionable_redirect':
      return 'redirect';
    case 'fallback':
      return 'fallback';
    case 'out_of_scope':
      return 'out_of_scope';
    case 'clarification':
      return 'clarification';
    case 'direct_answer':
    case 'closest_answer':
    default:
      return 'kb_raw';
  }
}

/** The text actually shown to the user for this turn, for the chat_events.response_text column. */
function extractResponseText(response: QueryResponse): string | undefined {
  switch (response.scenario) {
    case 'direct_answer':
    case 'closest_answer':
      return response.answer?.answerMarkdown;
    case 'help':
      return response.scopeCard?.intro;
    case 'actionable_redirect':
      return response.redirect?.message;
    case 'fallback':
      return response.fallback?.message;
    case 'out_of_scope':
      return response.outOfScopeMessage;
    case 'clarification':
      return response.clarification?.message;
    default:
      return undefined;
  }
}

export async function registerQueryRoute(app: FastifyInstance): Promise<void> {
  app.post<{ Body: QueryRequest }>('/query', async (request, reply) => {
    const body = request.body;

    if (!body || typeof body.message !== 'string' || !body.message.trim()) {
      return reply.status(400).send({ error: 'message is required' });
    }
    if (!body.sessionId || typeof body.sessionId !== 'string') {
      return reply.status(400).send({ error: 'sessionId is required' });
    }

    const priorCount = body.context?.consecutiveOutOfScopeCount ?? 0;
    const lastScenarioWasClosestAnswer = body.context?.lastScenarioWasClosestAnswer ?? false;
    const lastEventId = body.context?.lastEventId;
    const lastMatchedEntryId = body.context?.lastMatchedEntryId;
    const response = await decide({
      sessionId: body.sessionId,
      message: body.message,
      context: { consecutiveOutOfScopeCount: priorCount, lastScenarioWasClosestAnswer, lastEventId, lastMatchedEntryId },
    });

    const logEvent: QueryLogEvent = {
      timestamp: new Date().toISOString(),
      sessionId: body.sessionId,
      queryText: body.message,
      scenario: response.scenario,
      matchedEntryId: response.matchedEntryId,
      matchedScore: response.matchedScore,
      latencyMs: response.latencyMs,
      consecutiveOutOfScopeCountBefore: priorCount,
      consecutiveOutOfScopeCountAfter: response.newConsecutiveOutOfScopeCount,
    };
    logQueryEvent(logEvent);

    // Persistence is best-effort — a Supabase outage must never break the chat turn.
    try {
      await upsertSession(body.sessionId, response.newConsecutiveOutOfScopeCount);
      const { id: eventId } = await insertChatEvent({
        sessionId: body.sessionId,
        queryText: body.message,
        scenario: response.scenario,
        matchedEntryId: response.matchedEntryId,
        matchedScore: response.matchedScore,
        responseText: extractResponseText(response),
        responseSource: deriveResponseSource(response),
        latencyMs: response.latencyMs,
        priorEventId: response.dissatisfactionWithPriorTurn && lastEventId ? lastEventId : undefined,
        consecutiveOutOfScopeCountBefore: priorCount,
        consecutiveOutOfScopeCountAfter: response.newConsecutiveOutOfScopeCount,
      });
      response.eventId = eventId;

      if (response.dissatisfactionWithPriorTurn && lastEventId) {
        await markDissatisfaction(lastEventId);
      }
    } catch (err) {
      logPersistenceError('/query', err);
    }

    return reply.status(200).send(response);
  });
}
