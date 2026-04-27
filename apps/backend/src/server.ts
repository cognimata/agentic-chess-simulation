import Fastify from 'fastify';
import cors from '@fastify/cors';
import { env } from './env.js';
import { gamesRoutes } from './routes/games.js';
import { leaderboardRoutes } from './routes/leaderboard.js';
import { matchesRoutes } from './routes/matches.js';
import { modelsRoutes } from './routes/models.js';
import { moveRoutes } from './routes/move.js';

async function main() {
  const app = Fastify({ logger: { level: 'info' } });

  await app.register(cors, { origin: true });
  await app.register(modelsRoutes);
  await app.register(gamesRoutes);
  await app.register(moveRoutes);
  await app.register(matchesRoutes);
  await app.register(leaderboardRoutes);

  app.get('/api/health', async () => ({ ok: true }));

  try {
    await app.listen({ port: env.BACKEND_PORT, host: '0.0.0.0' });
    app.log.info(`backend listening on http://localhost:${env.BACKEND_PORT}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

main();
