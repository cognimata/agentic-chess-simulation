import { useEffect, useRef, useState } from 'react';
import type { Side } from '@agentic-chess/shared';

interface Props {
  side: Side;
  remainingMs: number;
  timeLimitMs: number;
  isActive: boolean;
  isMoving: boolean;
}

function formatTime(ms: number): string {
  const totalSecs = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function ChessClock({ side, remainingMs, timeLimitMs, isActive, isMoving }: Props) {
  const [displayMs, setDisplayMs] = useState(remainingMs);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setDisplayMs(remainingMs);
  }, [remainingMs]);

  useEffect(() => {
    if (isActive && isMoving) {
      const start = Date.now();
      const startMs = remainingMs;
      intervalRef.current = setInterval(() => {
        setDisplayMs(Math.max(0, startMs - (Date.now() - start)));
      }, 100);
    } else {
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }
    return () => {
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isActive, isMoving, remainingMs]);

  const pct = timeLimitMs > 0 ? Math.max(0, displayMs / timeLimitMs) : 0;
  const isCritical = displayMs <= 10_000;
  const isLow = !isCritical && displayMs <= 30_000;

  const cls = [
    'clock-strip',
    isActive ? 'active' : '',
    isCritical ? 'critical' : isLow ? 'low' : '',
  ].filter(Boolean).join(' ');

  return (
    <div className={cls}>
      <div className="clock-main">
        <span className="clock-icon">⏱</span>
        <span className="clock-time">{formatTime(displayMs)}</span>
      </div>
      <div className="clock-bar-track">
        <div className="clock-bar" style={{ width: `${pct * 100}%` }} />
      </div>
    </div>
  );
}
