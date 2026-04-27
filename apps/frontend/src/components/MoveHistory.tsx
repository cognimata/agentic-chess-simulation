interface Props {
  history: string[];
}

export function MoveHistory({ history }: Props) {
  const rows: { num: number; white: string; black: string }[] = [];
  for (let i = 0; i < history.length; i += 2) {
    rows.push({
      num: i / 2 + 1,
      white: history[i] ?? '',
      black: history[i + 1] ?? '',
    });
  }
  return (
    <div className="history-panel">
      <header>Move history ({history.length} plies)</header>
      <div className="history-grid">
        {rows.map((row) => (
          <div key={row.num} style={{ display: 'contents' }}>
            <div className="ply-num">{row.num}.</div>
            <div>{row.white}</div>
            <div>{row.black}</div>
          </div>
        ))}
        {rows.length === 0 && (
          <div style={{ gridColumn: '1 / -1', color: 'var(--muted)' }}>
            No moves yet.
          </div>
        )}
      </div>
    </div>
  );
}
