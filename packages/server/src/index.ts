import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { registerQueryRoute } from './routes/query.js';
import { registerFeedbackRoute } from './routes/feedback.js';
import { registerSuggestRoute } from './routes/suggest.js';
import { registerKbEntryRoute } from './routes/kbEntry.js';
import { registerLogCannedRoute } from './routes/logCanned.js';
import { registerAnalyticsRoutes } from './routes/analytics.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
// Repo-root .env, resolved relative to this file (not process.cwd()) — npm
// workspace scripts run with cwd set to the workspace dir (packages/server),
// so an unqualified process.loadEnvFile() would miss a repo-root .env.
const ROOT_ENV_PATH = resolve(__dirname, '../../../.env');

export async function buildServer() {
  const app = Fastify({ logger: false });

  await app.register(cors, { origin: true });

  app.get('/health', async () => ({ status: 'ok' }));

  await registerQueryRoute(app);
  await registerFeedbackRoute(app);
  await registerSuggestRoute(app);
  await registerKbEntryRoute(app);
  await registerLogCannedRoute(app);
  await registerAnalyticsRoutes(app);

  return app;
}

async function main() {
  // Native Node 20.6+ env-file loading — no dotenv dependency needed. The
  // file won't exist in environments where real env vars are injected by
  // the platform instead, so a missing file is not fatal.
  try {
    process.loadEnvFile(ROOT_ENV_PATH);
  } catch {
    // .env not found — assume env vars are already set in the environment.
  }

  const app = await buildServer();
  const port = Number(process.env.PORT ?? 4310);
  await app.listen({ port, host: '0.0.0.0' });
  console.log(`Ask Saathi server listening on http://localhost:${port}`);
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  main().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
