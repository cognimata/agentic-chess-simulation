import type { FastifyInstance } from 'fastify';
import { desc } from 'drizzle-orm';
import { db } from '../db/index.js';
import { matches } from '../db/schema.js';
import type { MatchRecord } from '@agentic-chess/shared';

export async function matchesRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/matches', () => {
    const rows = db.select().from(matches).orderBy(desc(matches.endedAt)).limit(100).all();
    return rows.map((r): MatchRecord => ({
      id: r.id,
      whiteModel: r.whiteModel,
      blackModel: r.blackModel,
      winner: r.winner as MatchRecord['winner'],
      status: r.status as MatchRecord['status'],
      endedAt: r.endedAt,
      createdAt: r.createdAt,
    }));
  });
}
