import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { createGame, getGame, toGameState } from '../games/store.js';
import { findModel } from '../models/registry.js';

const CreateGameBody = z.object({
  whiteModel: z.string().min(1),
  blackModel: z.string().min(1),
  timeLimitSeconds: z.number().int().positive().default(180),
});

export async function gamesRoutes(app: FastifyInstance): Promise<void> {
  app.post('/api/games', async (request, reply) => {
    const parsed = CreateGameBody.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'invalid body', issues: parsed.error.issues });
    }
    const { whiteModel, blackModel, timeLimitSeconds } = parsed.data;
    if (!findModel(whiteModel)) {
      return reply.code(400).send({ error: `unknown model: ${whiteModel}` });
    }
    if (!findModel(blackModel)) {
      return reply.code(400).send({ error: `unknown model: ${blackModel}` });
    }
    const record = createGame({ whiteModel, blackModel, timeLimitSeconds });
    return toGameState(record);
  });

  app.get<{ Params: { id: string } }>('/api/games/:id', async (request, reply) => {
    const record = getGame(request.params.id);
    if (!record) return reply.code(404).send({ error: 'game not found' });
    return toGameState(record);
  });
}
