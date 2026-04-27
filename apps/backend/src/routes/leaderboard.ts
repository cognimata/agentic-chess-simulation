import type { FastifyInstance } from 'fastify';
import { db } from '../db/index.js';
import { matches } from '../db/schema.js';
import type { LeaderboardEntry } from '@agentic-chess/shared';

export async function leaderboardRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/leaderboard', () => {
    const rows = db.select().from(matches).all();

    const stats = new Map<string, { wins: number; losses: number; draws: number }>();
    const ensure = (model: string) => {
      if (!stats.has(model)) stats.set(model, { wins: 0, losses: 0, draws: 0 });
      return stats.get(model)!;
    };

    for (const row of rows) {
      const white = ensure(row.whiteModel);
      const black = ensure(row.blackModel);
      if (row.winner === 'white') {
        white.wins++;
        black.losses++;
      } else if (row.winner === 'black') {
        black.wins++;
        white.losses++;
      } else {
        white.draws++;
        black.draws++;
      }
    }

    const entries: LeaderboardEntry[] = [...stats.entries()]
      .map(([model, s]) => {
        const total = s.wins + s.losses + s.draws;
        return {
          model,
          wins: s.wins,
          losses: s.losses,
          draws: s.draws,
          total,
          winRate: total > 0 ? Math.round((s.wins / total) * 100) : 0,
        };
      })
      .sort((a, b) => b.winRate - a.winRate || b.total - a.total);

    return entries;
  });
}
