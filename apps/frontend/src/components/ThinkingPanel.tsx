import type { Side } from '@agentic-chess/shared';

interface Props {
  side: Side;
  modelLabel: string;
  isActive: boolean;
  streamText: string;
  reasoning: string | null;
}

export function ThinkingPanel({
  side,
  modelLabel,
  isActive,
  streamText,
  reasoning,
}: Props) {
  return (
    <div className={`thinking-panel${isActive ? ' active' : ''}`}>
      <header>
        <span className={`swatch ${side}`} />
        {side === 'white' ? 'White' : 'Black'} — {modelLabel}
        {isActive && <span className="spinner" style={{ marginLeft: 'auto' }} />}
      </header>
      <div className="stream">
        {isActive ? streamText || '…' : reasoning ? '' : '(no moves yet)'}
      </div>
      {reasoning && !isActive && <div className="reasoning">{reasoning}</div>}
    </div>
  );
}
