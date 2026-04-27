export type Side = 'white' | 'black';

export type ResponseFormat = 'json_schema' | 'json_object';

export interface ModelInfo {
  id: string;
  label: string;
  responseFormat: ResponseFormat;
}

export type GameStatus =
  | 'in_progress'
  | 'checkmate'
  | 'stalemate'
  | 'draw_50_moves'
  | 'draw_threefold'
  | 'draw_insufficient'
  | 'resigned_illegal_moves'
  | 'timeout';

export interface GameState {
  id: string;
  whiteModel: string;
  blackModel: string;
  fen: string;
  ply: number;
  sideToMove: Side;
  history: string[];
  status: GameStatus;
  winner: Side | null;
  resignedSide: Side | null;
  createdAt: number;
  timeLimitMs: number;
  whiteTimeRemainingMs: number;
  blackTimeRemainingMs: number;
}

export interface MoveResult {
  san: string;
  reasoning: string;
  from: string;
  to: string;
  fen: string;
  ply: number;
  side: Side;
  status: GameStatus;
  winner: Side | null;
  whiteTimeRemainingMs: number;
  blackTimeRemainingMs: number;
}

export type SseEvent =
  | { type: 'thinking'; side: Side; delta: string }
  | { type: 'move'; move: MoveResult }
  | { type: 'error'; message: string }
  | { type: 'done' };

export interface MatchRecord {
  id: string;
  whiteModel: string;
  blackModel: string;
  winner: Side | null;
  status: GameStatus;
  endedAt: number;
  createdAt: number;
}

export interface LeaderboardEntry {
  model: string;
  wins: number;
  losses: number;
  draws: number;
  total: number;
  winRate: number;
}
