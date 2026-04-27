import type { MatchRecord } from '@agentic-chess/shared';

function formatDate(ts: number): string {
  return new Date(ts).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function resultLabel(m: MatchRecord): string {
  if (m.winner === 'white') return `${m.whiteModel} wins`;
  if (m.winner === 'black') return `${m.blackModel} wins`;
  return 'Draw';
}

export function MatchHistory({ data }: { data: MatchRecord[] }) {
  if (data.length === 0) {
    return <p className="empty-state">No matches played yet.</p>;
  }

  return (
    <table className="stats-table">
      <thead>
        <tr>
          <th>Date</th>
          <th>White</th>
          <th>Black</th>
          <th>Result</th>
        </tr>
      </thead>
      <tbody>
        {data.map((m) => (
          <tr key={m.id}>
            <td className="muted">{formatDate(m.endedAt)}</td>
            <td>{m.whiteModel}</td>
            <td>{m.blackModel}</td>
            <td className={m.winner ? 'result-win' : 'result-draw'}>
              {resultLabel(m)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
