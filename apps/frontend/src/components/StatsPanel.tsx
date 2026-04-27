import { useState } from 'react';
import type { LeaderboardEntry, MatchRecord } from '@agentic-chess/shared';
import { Leaderboard } from './Leaderboard';
import { MatchHistory } from './MatchHistory';

type Tab = 'leaderboard' | 'matches';

interface Props {
  leaderboard: LeaderboardEntry[];
  matches: MatchRecord[];
}

export function StatsPanel({ leaderboard, matches }: Props) {
  const [tab, setTab] = useState<Tab>('leaderboard');

  return (
    <div className="stats-panel">
      <div className="stats-tabs">
        <button
          className={`tab-btn${tab === 'leaderboard' ? ' active' : ''}`}
          onClick={() => setTab('leaderboard')}
        >
          Leaderboard
        </button>
        <button
          className={`tab-btn${tab === 'matches' ? ' active' : ''}`}
          onClick={() => setTab('matches')}
        >
          Recent Matches
        </button>
      </div>
      <div className="stats-content">
        {tab === 'leaderboard' ? (
          <Leaderboard data={leaderboard} />
        ) : (
          <MatchHistory data={matches} />
        )}
      </div>
    </div>
  );
}
