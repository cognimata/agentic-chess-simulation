import type { FastifyInstance } from 'fastify';
import { MODELS } from '../models/registry.js';

export async function modelsRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/models', async () => {
    return MODELS;
  });
}
