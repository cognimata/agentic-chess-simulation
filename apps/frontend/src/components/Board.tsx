import { Chessboard } from 'react-chessboard';
import type { MoveResult, Side } from '@agentic-chess/shared';
import { CapturedPieces } from './CapturedPieces';
import { ChessClock } from './ChessClock';

const PIECE_VALUES: Record<string, number> = {
  p: 1, n: 3, b: 3, r: 5, q: 9,
};

function materialSum(pieces: string[]) {
  return pieces.reduce((sum, p) => sum + (PIECE_VALUES[p] ?? 0), 0);
}

interface Props {
  fen: string;
  lastMove: MoveResult | null;
  capturedByWhite: string[];
  capturedByBlack: string[];
  timeLimitMs: number;
  whiteTimeRemainingMs: number;
  blackTimeRemainingMs: number;
  sideToMove: Side | null;
  isMoving: boolean;
  hasGame: boolean;
}

export function Board({
  fen,
  lastMove,
  capturedByWhite,
  capturedByBlack,
  timeLimitMs,
  whiteTimeRemainingMs,
  blackTimeRemainingMs,
  sideToMove,
  isMoving,
  hasGame,
}: Props) {
  const customSquareStyles: Record<string, React.CSSProperties> = {};
  if (lastMove) {
    customSquareStyles[lastMove.from] = {
      background: 'rgba(110, 168, 254, 0.35)',
    };
    customSquareStyles[lastMove.to] = {
      background: 'rgba(110, 168, 254, 0.55)',
    };
  }

  const whiteMat = materialSum(capturedByWhite);
  const blackMat = materialSum(capturedByBlack);
  const diff = whiteMat - blackMat;

  return (
    <div className="board-wrap">
      <div className="board-inner">
        <CapturedPieces
          pieces={capturedByBlack}
          side="white"
          materialAdv={diff < 0 ? -diff : 0}
        />
        <div className="board-square">
          <Chessboard
            position={fen}
            arePiecesDraggable={false}
            customSquareStyles={customSquareStyles}
            customBoardStyle={{ borderRadius: 6 }}
            customDarkSquareStyle={{ backgroundColor: '#4a4f6a' }}
            customLightSquareStyle={{ backgroundColor: '#c9d1e3' }}
          />
        </div>
        <CapturedPieces
          pieces={capturedByWhite}
          side="black"
          materialAdv={diff > 0 ? diff : 0}
        />
      </div>
      {hasGame && (
        <div className="board-clocks">
          <ChessClock
            side="black"
            remainingMs={blackTimeRemainingMs}
            timeLimitMs={timeLimitMs}
            isActive={sideToMove === 'black'}
            isMoving={isMoving}
          />
          <ChessClock
            side="white"
            remainingMs={whiteTimeRemainingMs}
            timeLimitMs={timeLimitMs}
            isActive={sideToMove === 'white'}
            isMoving={isMoving}
          />
        </div>
      )}
    </div>
  );
}
