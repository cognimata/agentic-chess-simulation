import type {
  GameState,
  LeaderboardEntry,
  MatchRecord,
  ModelInfo,
  SseEvent,
} from '@agentic-chess/shared';

export async function fetchModels(): Promise<ModelInfo[]> {
  const res = await fetch('/api/models');
  if (!res.ok) throw new Error(`failed to fetch models: ${res.status}`);
  return res.json();
}

export async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  const res = await fetch('/api/leaderboard');
  if (!res.ok) throw new Error(`failed to fetch leaderboard: ${res.status}`);
  return res.json();
}

export async function fetchMatches(): Promise<MatchRecord[]> {
  const res = await fetch('/api/matches');
  if (!res.ok) throw new Error(`failed to fetch matches: ${res.status}`);
  return res.json();
}

export async function createGame(
  whiteModel: string,
  blackModel: string,
  timeLimitSeconds: number,
): Promise<GameState> {
  const res = await fetch('/api/games', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ whiteModel, blackModel, timeLimitSeconds }),
  });
  if (!res.ok) throw new Error(`failed to create game: ${res.status}`);
  return res.json();
}

export interface MoveStreamHandlers {
  onEvent: (event: SseEvent) => void;
  signal?: AbortSignal;
}

export async function streamMove(
  gameId: string,
  handlers: MoveStreamHandlers,
): Promise<void> {
  const res = await fetch(`/api/games/${gameId}/move`, {
    method: 'POST',
    signal: handlers.signal,
  });
  if (!res.ok || !res.body) {
    throw new Error(`move stream failed: ${res.status}`);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx;
    while ((idx = buffer.indexOf('\n\n')) !== -1) {
      const frame = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      const dataLine = frame
        .split('\n')
        .find((line) => line.startsWith('data: '));
      if (!dataLine) continue;
      const json = dataLine.slice('data: '.length);
      try {
        const event = JSON.parse(json) as SseEvent;
        handlers.onEvent(event);
      } catch {
        // ignore malformed frame
      }
    }
  }
}
