import { useCallback, useEffect, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { GameState, MoveResult, Side } from '@agentic-chess/shared';
import { createGame, streamMove } from '../api/client';

export interface ThinkingState {
  side: Side | null;
  raw: string;
}

export interface GameLoopState {
  game: GameState | null;
  fen: string;
  history: string[];
  lastMove: MoveResult | null;
  thinking: ThinkingState;
  reasonings: { white: string | null; black: string | null };
  capturedByWhite: string[];
  capturedByBlack: string[];
  isAutoplay: boolean;
  isMoving: boolean;
  isOver: boolean;
  banner: { kind: 'win' | 'draw' | 'error'; text: string } | null;
  delayMs: number;
  timeLimitMs: number;
  whiteTimeRemainingMs: number;
  blackTimeRemainingMs: number;
}

const STARTING_FEN =
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function describeStatus(move: MoveResult): {
  banner: GameLoopState['banner'];
  isOver: boolean;
} {
  switch (move.status) {
    case 'checkmate':
      return {
        banner: {
          kind: 'win',
          text: `Checkmate — ${move.winner === 'white' ? 'White' : 'Black'} wins.`,
        },
        isOver: true,
      };
    case 'stalemate':
      return { banner: { kind: 'draw', text: 'Draw by stalemate.' }, isOver: true };
    case 'draw_threefold':
      return {
        banner: { kind: 'draw', text: 'Draw by threefold repetition.' },
        isOver: true,
      };
    case 'draw_50_moves':
      return { banner: { kind: 'draw', text: 'Draw (50-move / draw rule).' }, isOver: true };
    case 'draw_insufficient':
      return {
        banner: { kind: 'draw', text: 'Draw by insufficient material.' },
        isOver: true,
      };
    case 'resigned_illegal_moves':
      return {
        banner: {
          kind: 'error',
          text: `Game ended — ${move.side === 'white' ? 'White' : 'Black'} could not produce a legal move.`,
        },
        isOver: true,
      };
    case 'timeout':
      return {
        banner: {
          kind: 'win',
          text: `Time out — ${move.winner === 'white' ? 'White' : 'Black'} wins.`,
        },
        isOver: true,
      };
    default:
      return { banner: null, isOver: false };
  }
}

export function useGameLoop() {
  const [game, setGame] = useState<GameState | null>(null);
  const [fen, setFen] = useState<string>(STARTING_FEN);
  const [history, setHistory] = useState<string[]>([]);
  const [lastMove, setLastMove] = useState<MoveResult | null>(null);
  const [thinking, setThinking] = useState<ThinkingState>({ side: null, raw: '' });
  const [reasonings, setReasonings] = useState<{
    white: string | null;
    black: string | null;
  }>({ white: null, black: null });
  const [capturedByWhite, setCapturedByWhite] = useState<string[]>([]);
  const [capturedByBlack, setCapturedByBlack] = useState<string[]>([]);
  const [isAutoplay, setIsAutoplay] = useState(false);
  const [isMoving, setIsMoving] = useState(false);
  const [isOver, setIsOver] = useState(false);
  const [banner, setBanner] = useState<GameLoopState['banner']>(null);
  const [delayMs, setDelayMs] = useState(3000);
  const [timeLimitMs, setTimeLimitMs] = useState(0);
  const [whiteTimeRemainingMs, setWhiteTimeRemainingMs] = useState(0);
  const [blackTimeRemainingMs, setBlackTimeRemainingMs] = useState(0);

  const autoplayRef = useRef(isAutoplay);
  const overRef = useRef(isOver);
  const gameRef = useRef<GameState | null>(game);
  const isMovingRef = useRef(false);
  const delayMsRef = useRef(delayMs);

  useEffect(() => {
    autoplayRef.current = isAutoplay;
  }, [isAutoplay]);
  useEffect(() => {
    overRef.current = isOver;
  }, [isOver]);
  useEffect(() => {
    gameRef.current = game;
  }, [game]);
  useEffect(() => {
    delayMsRef.current = delayMs;
  }, [delayMs]);

  const startGame = useCallback(
    async (whiteModel: string, blackModel: string, timeLimitSeconds: number) => {
      const created = await createGame(whiteModel, blackModel, timeLimitSeconds);
      setGame(created);
      setFen(created.fen);
      setHistory([]);
      setLastMove(null);
      setThinking({ side: null, raw: '' });
      setReasonings({ white: null, black: null });
      setCapturedByWhite([]);
      setCapturedByBlack([]);
      setIsOver(false);
      setBanner(null);
      setTimeLimitMs(created.timeLimitMs);
      setWhiteTimeRemainingMs(created.whiteTimeRemainingMs);
      setBlackTimeRemainingMs(created.blackTimeRemainingMs);
      return created;
    },
    [],
  );

  const reset = useCallback(() => {
    setIsAutoplay(false);
    setGame(null);
    setFen(STARTING_FEN);
    setHistory([]);
    setLastMove(null);
    setThinking({ side: null, raw: '' });
    setReasonings({ white: null, black: null });
    setCapturedByWhite([]);
    setCapturedByBlack([]);
    setIsOver(false);
    setBanner(null);
    setTimeLimitMs(0);
    setWhiteTimeRemainingMs(0);
    setBlackTimeRemainingMs(0);
  }, []);

  const requestSingleMove = useCallback(async (): Promise<MoveResult | null> => {
    const current = gameRef.current;
    if (!current) return null;
    isMovingRef.current = true;
    setIsMoving(true);
    setThinking({ side: current.sideToMove, raw: '' });
    let resolved: MoveResult | null = null;
    try {
      await streamMove(current.id, {
        onEvent: (event) => {
          if (event.type === 'thinking') {
            setThinking((prev) => ({
              side: event.side,
              raw: prev.side === event.side ? prev.raw + event.delta : event.delta,
            }));
          } else if (event.type === 'move') {
            resolved = event.move;
            setWhiteTimeRemainingMs(event.move.whiteTimeRemainingMs);
            setBlackTimeRemainingMs(event.move.blackTimeRemainingMs);
            const prevChess = new Chess(current.fen);
            const moveDetail = prevChess.move(event.move.san);
            if (moveDetail?.captured) {
              if (event.move.side === 'white') {
                setCapturedByWhite((prev) => [...prev, moveDetail.captured!]);
              } else {
                setCapturedByBlack((prev) => [...prev, moveDetail.captured!]);
              }
            }
            setLastMove(event.move);
            setFen(event.move.fen);
            setHistory((prev) => [...prev, event.move.san]);
            setReasonings((prev) => ({
              ...prev,
              [event.move.side]: event.move.reasoning,
            }));
            const desc = describeStatus(event.move);
            if (desc.banner) setBanner(desc.banner);
            if (desc.isOver) {
              setIsOver(true);
              setIsAutoplay(false);
            }
            const chess = new Chess(event.move.fen);
            setGame((prev) =>
              prev
                ? {
                    ...prev,
                    fen: event.move.fen,
                    ply: event.move.ply,
                    history: [...prev.history, event.move.san],
                    sideToMove: chess.turn() === 'w' ? 'white' : 'black',
                    status: event.move.status,
                    winner: event.move.winner,
                    whiteTimeRemainingMs: event.move.whiteTimeRemainingMs,
                    blackTimeRemainingMs: event.move.blackTimeRemainingMs,
                  }
                : prev,
            );
          } else if (event.type === 'error') {
            setBanner({ kind: 'error', text: event.message });
            setIsOver(true);
            setIsAutoplay(false);
          }
        },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setBanner({ kind: 'error', text: `stream error: ${message}` });
      setIsOver(true);
      setIsAutoplay(false);
    } finally {
      isMovingRef.current = false;
      setIsMoving(false);
      setThinking({ side: null, raw: '' });
    }
    return resolved;
  }, []);

  useEffect(() => {
    if (!isAutoplay) return;
    // Don't start a second loop if a move is already in flight.
    // The existing loop will check autoplayRef after the move completes and continue.
    if (isMovingRef.current) return;
    let cancelled = false;
    (async () => {
      while (!cancelled && autoplayRef.current && !overRef.current) {
        const move = await requestSingleMove();
        if (cancelled || !autoplayRef.current || overRef.current) break;
        if (!move) break;
        await new Promise((r) => setTimeout(r, delayMsRef.current));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAutoplay, requestSingleMove]);

  const stepOnce = useCallback(async () => {
    if (isMoving || isOver || !game) return;
    await requestSingleMove();
  }, [isMoving, isOver, game, requestSingleMove]);

  return {
    game,
    fen,
    history,
    lastMove,
    thinking,
    reasonings,
    capturedByWhite,
    capturedByBlack,
    isAutoplay,
    isMoving,
    isOver,
    banner,
    delayMs,
    setDelayMs,
    setIsAutoplay,
    startGame,
    stepOnce,
    reset,
    timeLimitMs,
    whiteTimeRemainingMs,
    blackTimeRemainingMs,
  };
}
