import { Chess, type Move } from 'chess.js';
import type { GameStatus, Side } from '@agentic-chess/shared';

export function newGame(): Chess {
  return new Chess();
}

export function fromFen(fen: string): Chess {
  return new Chess(fen);
}

export function legalSanMoves(chess: Chess): string[] {
  return chess.moves();
}

export function sideToMove(chess: Chess): Side {
  return chess.turn() === 'w' ? 'white' : 'black';
}

export function tryApplyMove(
  chess: Chess,
  san: string,
): { ok: true; move: Move } | { ok: false; reason: string } {
  try {
    const move = chess.move(san, { strict: false });
    if (!move) return { ok: false, reason: 'move was not applied' };
    return { ok: true, move };
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error ? err.message : 'unknown chess.js error',
    };
  }
}

export function gameStatus(chess: Chess): GameStatus {
  if (chess.isCheckmate()) return 'checkmate';
  if (chess.isStalemate()) return 'stalemate';
  if (chess.isThreefoldRepetition()) return 'draw_threefold';
  if (chess.isInsufficientMaterial()) return 'draw_insufficient';
  if (chess.isDraw()) return 'draw_50_moves';
  return 'in_progress';
}

export function winnerFor(chess: Chess): Side | null {
  if (!chess.isCheckmate()) return null;
  return chess.turn() === 'w' ? 'black' : 'white';
}
