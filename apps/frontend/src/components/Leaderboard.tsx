import { useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  createColumnHelper,
  type SortingState,
} from '@tanstack/react-table';
import type { LeaderboardEntry } from '@agentic-chess/shared';

const col = createColumnHelper<LeaderboardEntry>();

const columns = [
  col.accessor('model', { header: 'Model' }),
  col.accessor('wins', { header: 'W' }),
  col.accessor('losses', { header: 'L' }),
  col.accessor('draws', { header: 'D' }),
  col.accessor('total', { header: 'Games' }),
  col.accessor('winRate', {
    header: 'Win %',
    cell: (info) => `${info.getValue()}%`,
  }),
];

export function Leaderboard({ data }: { data: LeaderboardEntry[] }) {
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'winRate', desc: true },
  ]);

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  if (data.length === 0) {
    return <p className="empty-state">No matches played yet.</p>;
  }

  return (
    <table className="stats-table">
      <thead>
        {table.getHeaderGroups().map((hg) => (
          <tr key={hg.id}>
            {hg.headers.map((h) => (
              <th
                key={h.id}
                onClick={h.column.getToggleSortingHandler()}
                className={h.column.getCanSort() ? 'sortable' : ''}
              >
                {flexRender(h.column.columnDef.header, h.getContext())}
                {h.column.getIsSorted() === 'asc'
                  ? ' ▲'
                  : h.column.getIsSorted() === 'desc'
                    ? ' ▼'
                    : ''}
              </th>
            ))}
          </tr>
        ))}
      </thead>
      <tbody>
        {table.getRowModel().rows.map((row) => (
          <tr key={row.id}>
            {row.getVisibleCells().map((cell) => (
              <td key={cell.id}>
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
