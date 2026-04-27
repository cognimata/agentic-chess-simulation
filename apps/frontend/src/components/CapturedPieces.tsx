import type { Side } from '@agentic-chess/shared';

const PIECE_SYMBOLS: Record<string, Record<Side, string>> = {
  p: { white: '♙', black: '♟' },
  n: { white: '♘', black: '♞' },
  b: { white: '♗', black: '♝' },
  r: { white: '♖', black: '♜' },
  q: { white: '♕', black: '♛' },
};

const PIECE_ORDER = ['q', 'r', 'b', 'n', 'p'];

interface Props {
  pieces: string[];
  side: Side;
  materialAdv: number;
}

export function CapturedPieces({ pieces, side, materialAdv }: Props) {
  const sorted = [...pieces].sort(
    (a, b) => PIECE_ORDER.indexOf(a) - PIECE_ORDER.indexOf(b),
  );

  return (
    <div className="captured-pieces">
      {sorted.map((p, i) => (
        <span key={i} className="captured-piece">
          {PIECE_SYMBOLS[p]?.[side] ?? ''}
        </span>
      ))}
      {materialAdv > 0 && <span className="material-diff">+{materialAdv}</span>}
    </div>
  );
}
