import { randomUUID } from 'node:crypto';
import { Chess } from 'chess.js';
import type { GameState } from '@agentic-chess/shared';
import {
  gameStatus,
  newGame,
  sideToMove,
  winnerFor,
} from '../chess/validator.js';
import { db } from '../db/index.js';
import { matches } from '../db/schema.js';

export interface GameRecord {
  id: string;
  whiteModel: string;
  blackModel: string;
  chess: Chess;
  history: string[];
  createdAt: number;
  status: GameState['status'];
  winner: GameState['winner'];
  resignedSide: GameState['resignedSide'];
  timeLimitMs: number;
  whiteTimeRemainingMs: number;
  blackTimeRemainingMs: number;
}

const games = new Map<string, GameRecord>();

export function createGame(args: {
  whiteModel: string;
  blackModel: string;
  timeLimitSeconds: number;
}): GameRecord {
  const timeLimitMs = args.timeLimitSeconds * 1000;
  const record: GameRecord = {
    id: randomUUID(),
    whiteModel: args.whiteModel,
    blackModel: args.blackModel,
    chess: newGame(),
    history: [],
    createdAt: Date.now(),
    status: 'in_progress',
    winner: null,
    resignedSide: null,
    timeLimitMs,
    whiteTimeRemainingMs: timeLimitMs,
    blackTimeRemainingMs: timeLimitMs,
  };
  games.set(record.id, record);
  return record;
}

export function getGame(id: string): GameRecord | undefined {
  return games.get(id);
}

export function toGameState(record: GameRecord): GameState {
  return {
    id: record.id,
    whiteModel: record.whiteModel,
    blackModel: record.blackModel,
    fen: record.chess.fen(),
    ply: record.history.length,
    sideToMove: sideToMove(record.chess),
    history: [...record.history],
    status: record.status,
    winner: record.winner,
    resignedSide: record.resignedSide,
    createdAt: record.createdAt,
    timeLimitMs: record.timeLimitMs,
    whiteTimeRemainingMs: record.whiteTimeRemainingMs,
    blackTimeRemainingMs: record.blackTimeRemainingMs,
  };
}

export function refreshStatus(record: GameRecord): void {
  if (record.status !== 'in_progress') return;
  const status = gameStatus(record.chess);
  record.status = status;
  if (status === 'checkmate') {
    record.winner = winnerFor(record.chess);
  }
}

export function resignCurrentSide(record: GameRecord): void {
  record.resignedSide = sideToMove(record.chess);
  record.status = 'resigned_illegal_moves';
  record.winner = record.resignedSide === 'white' ? 'black' : 'white';
}

export function timeoutCurrentSide(record: GameRecord): void {
  const timedOutSide = sideToMove(record.chess);
  record.status = 'timeout';
  record.winner = timedOutSide === 'white' ? 'black' : 'white';
}

export function persistMatchIfOver(record: GameRecord): void {
  if (record.status === 'in_progress') return;
  db.insert(matches).values({
    id: record.id,
    whiteModel: record.whiteModel,
    blackModel: record.blackModel,
    winner: record.winner,
    status: record.status,
    endedAt: Date.now(),
    createdAt: record.createdAt,
  }).onConflictDoNothing().run();
}
