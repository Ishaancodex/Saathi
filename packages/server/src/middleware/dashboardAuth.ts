import { timingSafeEqual } from 'node:crypto';
import type { FastifyReply, FastifyRequest } from 'fastify';

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  // timingSafeEqual throws on length mismatch — different lengths are never
  // equal anyway, and this check itself doesn't leak useful timing info
  // (token length isn't secret).
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * Fastify preHandler gating the /analytics/* dashboard routes behind a
 * shared-secret header — deliberately not a full auth system (see plan:
 * internal ops tool, confirmed acceptable for v1). Applied only where
 * registered, never globally, so /query /feedback /suggest /kb/entry stay
 * open for the chat widget itself.
 */
export async function requireDashboardToken(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const expected = process.env.DASHBOARD_ACCESS_TOKEN;
  if (!expected) {
    reply.status(500).send({ error: 'DASHBOARD_ACCESS_TOKEN is not configured on the server' });
    return;
  }

  const provided = request.headers['x-dashboard-token'];
  if (typeof provided !== 'string' || !safeCompare(provided, expected)) {
    reply.status(401).send({ error: 'unauthorized' });
    return;
  }
}
