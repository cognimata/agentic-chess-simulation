import { useEffect, useMemo, useRef, useState } from 'react';
import type { LeaderboardEntry, MatchRecord, ModelInfo } from '@agentic-chess/shared';
import { fetchLeaderboard, fetchMatches, fetchModels } from './api/client';
import { Board } from './components/Board';
import { GameControls } from './components/GameControls';
import { ModelSelector } from './components/ModelSelector';
import { MoveHistory } from './components/MoveHistory';
import { StatsPanel } from './components/StatsPanel';
import { ThinkingPanel } from './components/ThinkingPanel';
import { TimeDurationSelector } from './components/TimeDurationSelector';
import { useGameLoop } from './hooks/useGameLoop';

export function App() {
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [whiteModel, setWhiteModel] = useState<string>('');
  const [blackModel, setBlackModel] = useState<string>('');
  const [selectedDurationSeconds, setSelectedDurationSeconds] = useState(180);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [matchHistory, setMatchHistory] = useState<MatchRecord[]>([]);

  const loop = useGameLoop();
  const prevIsOver = useRef(false);

  const refreshStats = () => {
    fetchLeaderboard().then(setLeaderboard).catch(() => {});
    fetchMatches().then(setMatchHistory).catch(() => {});
  };

  useEffect(() => {
    fetchModels()
      .then((list) => {
        setModels(list);
        if (list[0]) setWhiteModel((curr) => curr || list[0]!.id);
        if (list[0]) setBlackModel((curr) => curr || list[0]!.id);
      })
      .catch((err: unknown) => {
        setLoadError(err instanceof Error ? err.message : String(err));
      });
    refreshStats();
  }, []);

  useEffect(() => {
    if (loop.isOver && !prevIsOver.current) {
      refreshStats();
    }
    prevIsOver.current = loop.isOver;
  }, [loop.isOver]);

  const labelFor = useMemo(() => {
    const map = new Map(models.map((m) => [m.id, m.label]));
    return (id: string) => map.get(id) ?? id;
  }, [models]);

  const onStart = async () => {
    if (!whiteModel || !blackModel) return;
    try {
      await loop.startGame(whiteModel, blackModel, selectedDurationSeconds);
      loop.setIsAutoplay(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setLoadError(message);
    }
  };

  const hasGame = loop.game !== null;
  const canStart = !hasGame && !!whiteModel && !!blackModel;

  return (
    <div className="app">
      <div className="top-bar">
        <h1>Agentic Chess</h1>
        <div className="selectors">
          <ModelSelector
            side="white"
            value={whiteModel}
            models={models}
            disabled={hasGame}
            onChange={setWhiteModel}
          />
          <ModelSelector
            side="black"
            value={blackModel}
            models={models}
            disabled={hasGame}
            onChange={setBlackModel}
          />
          <TimeDurationSelector
            value={selectedDurationSeconds}
            onChange={setSelectedDurationSeconds}
            disabled={hasGame}
          />
        </div>
        <div className="spacer" />
        {!hasGame ? (
          <button onClick={onStart} disabled={!canStart}>
            Start
          </button>
        ) : (
          <button className="secondary" onClick={loop.reset}>
            New game
          </button>
        )}
      </div>

      <div className="main-grid">
        <div className="left-col">
          <Board
            fen={loop.fen}
            lastMove={loop.lastMove}
            capturedByWhite={loop.capturedByWhite}
            capturedByBlack={loop.capturedByBlack}
            timeLimitMs={loop.timeLimitMs}
            whiteTimeRemainingMs={loop.whiteTimeRemainingMs}
            blackTimeRemainingMs={loop.blackTimeRemainingMs}
            sideToMove={loop.game?.sideToMove ?? null}
            isMoving={loop.isMoving}
            hasGame={hasGame}
          />
          <GameControls
            hasGame={hasGame}
            isAutoplay={loop.isAutoplay}
            isMoving={loop.isMoving}
            isOver={loop.isOver}
            delayMs={loop.delayMs}
            setDelayMs={loop.setDelayMs}
            onAutoplayToggle={() => loop.setIsAutoplay(!loop.isAutoplay)}
            onStep={loop.stepOnce}
            onReset={loop.reset}
          />
        </div>

        <div className="right-col">
          <ThinkingPanel
            side="white"
            modelLabel={labelFor(whiteModel)}
            isActive={loop.thinking.side === 'white'}
            streamText={loop.thinking.side === 'white' ? loop.thinking.raw : ''}
            reasoning={loop.reasonings.white}
          />
          <ThinkingPanel
            side="black"
            modelLabel={labelFor(blackModel)}
            isActive={loop.thinking.side === 'black'}
            streamText={loop.thinking.side === 'black' ? loop.thinking.raw : ''}
            reasoning={loop.reasonings.black}
          />
          <MoveHistory history={loop.history} />
        </div>

        <StatsPanel leaderboard={leaderboard} matches={matchHistory} />
      </div>

      {loop.banner && (
        <div className={`banner ${loop.banner.kind}`}>{loop.banner.text}</div>
      )}
      {loadError && !loop.banner && (
        <div className="banner error">Backend error: {loadError}</div>
      )}
    </div>
  );
}
