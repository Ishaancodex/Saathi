import type { FastifyInstance } from 'fastify';
import { requireDashboardToken } from '../middleware/dashboardAuth.js';
import { getKpis } from '../analytics/kpiQueries.js';
import { getFaqLeaderboard } from '../analytics/faqQueries.js';
import { getSessionTranscript, listSessions } from '../analytics/sessionQueries.js';

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/** Read-only dashboard endpoints — all gated by requireDashboardToken, unlike the chat widget's own routes. */
export async function registerAnalyticsRoutes(app: FastifyInstance): Promise<void> {
  app.get('/analytics/kpis', { preHandler: requireDashboardToken }, async (_request, reply) => {
    try {
      const kpis = await getKpis();
      return reply.status(200).send(kpis);
    } catch (err) {
      return reply.status(500).send({ error: errorMessage(err) });
    }
  });

  app.get<{ Querystring: { limit?: string } }>(
    '/analytics/faq',
    { preHandler: requireDashboardToken },
    async (request, reply) => {
      const limit = request.query.limit ? Number(request.query.limit) : 50;
      try {
        const rows = await getFaqLeaderboard(limit);
        return reply.status(200).send({ rows });
      } catch (err) {
        return reply.status(500).send({ error: errorMessage(err) });
      }
    },
  );

  app.get<{ Querystring: { limit?: string; offset?: string } }>(
    '/analytics/sessions',
    { preHandler: requireDashboardToken },
    async (request, reply) => {
      const limit = request.query.limit ? Number(request.query.limit) : 50;
      const offset = request.query.offset ? Number(request.query.offset) : 0;
      try {
        const sessions = await listSessions(limit, offset);
        return reply.status(200).send({ sessions });
      } catch (err) {
        return reply.status(500).send({ error: errorMessage(err) });
      }
    },
  );

  app.get<{ Params: { id: string } }>(
    '/analytics/sessions/:id',
    { preHandler: requireDashboardToken },
    async (request, reply) => {
      try {
        const transcript = await getSessionTranscript(request.params.id);
        return reply.status(200).send({ transcript });
      } catch (err) {
        return reply.status(500).send({ error: errorMessage(err) });
      }
    },
  );
}
