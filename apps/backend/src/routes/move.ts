import type { FastifyInstance, FastifyReply } from 'fastify';
import type { MoveResult, SseEvent, Side } from '@agentic-chess/shared';
import {
  getGame,
  persistMatchIfOver,
  refreshStatus,
  resignCurrentSide,
  timeoutCurrentSide,
  toGameState,
} from '../games/store.js';
import { findModel } from '../models/registry.js';
import {
  legalSanMoves,
  sideToMove,
  tryApplyMove,
} from '../chess/validator.js';
import {
  IllegalMoveError,
  chooseMove,
} from '../llm/chooseMove.js';

function writeSse(reply: FastifyReply, event: SseEvent): void {
  reply.raw.write(`data: ${JSON.stringify(event)}\n\n`);
}

export async function moveRoutes(app: FastifyInstance): Promise<void> {
  app.post<{ Params: { id: string } }>(
    '/api/games/:id/move',
    async (request, reply) => {
      const record = getGame(request.params.id);
      if (!record) {
        return reply.code(404).send({ error: 'game not found' });
      }
      if (record.status !== 'in_progress') {
        return reply.code(409).send({ error: 'game is over', state: toGameState(record) });
      }

      const side: Side = sideToMove(record.chess);
      const modelId = side === 'white' ? record.whiteModel : record.blackModel;
      const model = findModel(modelId);
      if (!model) {
        return reply.code(500).send({ error: `model ${modelId} no longer in registry` });
      }

      const legalMoves = legalSanMoves(record.chess);
      const fen = record.chess.fen();
      const timeRemainingMs = side === 'white' ? record.whiteTimeRemainingMs : record.blackTimeRemainingMs;

      reply.raw.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      });

      const turnStartedAt = Date.now();

      try {
        const choice = await chooseMove({
          model,
          fen,
          side,
          legalMoves,
          timeRemainingMs,
          timeLimitMs: record.timeLimitMs,
          onDelta: (delta) => {
            writeSse(reply, { type: 'thinking', side, delta });
          },
        });

        const elapsedMs = Date.now() - turnStartedAt;
        if (side === 'white') {
          record.whiteTimeRemainingMs = Math.max(0, record.whiteTimeRemainingMs - elapsedMs);
        } else {
          record.blackTimeRemainingMs = Math.max(0, record.blackTimeRemainingMs - elapsedMs);
        }

        const activeTimeRemaining = side === 'white' ? record.whiteTimeRemainingMs : record.blackTimeRemainingMs;
        if (activeTimeRemaining <= 0) {
          timeoutCurrentSide(record);
          persistMatchIfOver(record);
          const timeoutResult: MoveResult = {
            san: choice.san,
            reasoning: choice.reasoning,
            from: '',
            to: '',
            fen: record.chess.fen(),
            ply: record.history.length,
            side,
            status: record.status,
            winner: record.winner,
            whiteTimeRemainingMs: record.whiteTimeRemainingMs,
            blackTimeRemainingMs: record.blackTimeRemainingMs,
          };
          writeSse(reply, { type: 'move', move: timeoutResult });
          writeSse(reply, { type: 'done' });
          reply.raw.end();
          return;
        }

        const apply = tryApplyMove(record.chess, choice.san);
        if (!apply.ok) {
          resignCurrentSide(record);
          persistMatchIfOver(record);
          writeSse(reply, {
            type: 'error',
            message: `failed to apply move "${choice.san}": ${apply.reason}`,
          });
          writeSse(reply, { type: 'done' });
          reply.raw.end();
          return;
        }

        record.history.push(apply.move.san);
        refreshStatus(record);
        persistMatchIfOver(record);

        const moveResult: MoveResult = {
          san: apply.move.san,
          reasoning: choice.reasoning,
          from: apply.move.from,
          to: apply.move.to,
          fen: record.chess.fen(),
          ply: record.history.length,
          side,
          status: record.status,
          winner: record.winner,
          whiteTimeRemainingMs: record.whiteTimeRemainingMs,
          blackTimeRemainingMs: record.blackTimeRemainingMs,
        };

        writeSse(reply, { type: 'move', move: moveResult });
        writeSse(reply, { type: 'done' });
        reply.raw.end();
      } catch (err) {
        if (err instanceof IllegalMoveError) {
          resignCurrentSide(record);
          persistMatchIfOver(record);
          writeSse(reply, {
            type: 'error',
            message: err.message,
          });
        } else {
          resignCurrentSide(record);
          persistMatchIfOver(record);
          const message = err instanceof Error ? err.message : 'unknown error';
          writeSse(reply, { type: 'error', message });
        }
        writeSse(reply, { type: 'done' });
        reply.raw.end();
      }
    },
  );
}
