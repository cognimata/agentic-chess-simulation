interface Props {
  hasGame: boolean;
  isAutoplay: boolean;
  isMoving: boolean;
  isOver: boolean;
  delayMs: number;
  onAutoplayToggle: () => void;
  onStep: () => void;
  onReset: () => void;
  setDelayMs: (ms: number) => void;
}

export function GameControls({
  hasGame,
  isAutoplay,
  isMoving,
  isOver,
  delayMs,
  onAutoplayToggle,
  onStep,
  onReset,
  setDelayMs,
}: Props) {
  return (
    <div className="controls">
      <button
        onClick={onAutoplayToggle}
        disabled={!hasGame || isOver || (!isAutoplay && isMoving)}
      >
        {isAutoplay ? 'Pause' : 'Autoplay'}
      </button>
      <button
        className="secondary"
        onClick={onStep}
        disabled={!hasGame || isOver || isAutoplay || isMoving}
      >
        Step
      </button>
      <button className="secondary" onClick={onReset} disabled={!hasGame}>
        Reset
      </button>
      <div className="delay">
        Delay between moves: {(delayMs / 1000).toFixed(1)}s
        <input
          type="range"
          min={500}
          max={10000}
          step={500}
          value={delayMs}
          onChange={(e) => setDelayMs(parseInt(e.target.value, 10))}
        />
      </div>
    </div>
  );
}
