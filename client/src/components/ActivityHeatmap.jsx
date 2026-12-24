import React, { useState } from 'react';
import { CalendarClock, Flame } from 'lucide-react';

const INTENSITY_CLASSES = [
  'bg-slate-100 text-slate-400 border-slate-200/70',
  'bg-indigo-100 text-indigo-800 border-indigo-200',
  'bg-indigo-300 text-indigo-950 border-indigo-300',
  'bg-indigo-500 text-white border-indigo-600',
  'bg-indigo-700 text-white border-indigo-800',
];

export default function ActivityHeatmap({ heatmap = [] }) {
  const [hoveredCell, setHoveredCell] = useState(null);
  const safeHeatmap = Array.isArray(heatmap) ? heatmap : [];
  const hasActivity = safeHeatmap.some((row) =>
    Array.isArray(row.weeks) && row.weeks.some((cell) => Number(cell.totalEvents || 0) > 0)
  );

  return (
    <div className="interactive-card flex h-full flex-col rounded-xl border border-blue-100 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-blue-700" />
            <h3 className="text-base font-bold text-[#0b1f3a]">
              Weekly Activity Heatmap & Commit Dumping
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Tracks consistency across Weeks 1–8; red-ringed cells indicate pre-deadline commit dumping
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
          <span>Low</span>
          {INTENSITY_CLASSES.map((cls, i) => (
            <span
              key={i}
              className={`h-3 w-3 rounded border ${cls.split(' ')[0]} ${cls.split(' ')[2]}`}
            />
          ))}
          <span>High</span>
        </div>
      </div>

      {!hasActivity ? (
        <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-16 text-center">
          <div>
            <p className="text-sm font-semibold text-slate-700">
              No contribution data yet.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Connect your GitHub account or upload team logs to generate the weekly activity heatmap.
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full border-separate border-spacing-1.5 text-xs">
              <thead>
                <tr>
                  <th className="py-1 text-left font-semibold text-slate-500">Member</th>
                  {Array.from({ length: 8 }, (_, i) => (
                    <th
                      key={i}
                      className={`py-1 text-center font-semibold ${
                        i === 7 ? 'text-rose-600' : 'text-slate-500'
                      }`}
                    >
                      W{i + 1}
                      {i === 7 && (
                        <span className="block text-[9px] font-bold uppercase tracking-wider text-rose-500">
                          Deadline
                        </span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {safeHeatmap.map((row) => (
                  <tr key={row.memberId}>
                    <td className="whitespace-nowrap pr-2 font-medium text-slate-800">
                      <div className="flex items-center gap-1.5">
                        <span>{(row.name || 'Member').split(' ')[0]}</span>
                        {Number(row.preDeadlinePct || 0) >= 50 && (
                          <span
                            title={`${row.preDeadlinePct}% pre-deadline spike`}
                            className="inline-flex items-center rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700"
                          >
                            {row.preDeadlinePct}% late
                          </span>
                        )}
                      </div>
                    </td>

                    {(row.weeks || []).map((cell) => {
                      const cls = cell.isCommitDump
                        ? 'bg-rose-600 text-white border-rose-700 ring-2 ring-rose-300'
                        : INTENSITY_CLASSES[cell.intensity] || INTENSITY_CLASSES[0];

                      return (
                        <td key={cell.week} className="text-center">
                          <button
                            type="button"
                            onMouseEnter={() =>
                              setHoveredCell({ memberName: row.name || 'Member', ...cell })
                            }
                            onMouseLeave={() => setHoveredCell(null)}
                            className={`relative flex h-9 w-full min-w-[34px] items-center justify-center rounded-lg border text-[11px] font-semibold transition hover:scale-105 ${cls}`}
                          >
                            {cell.isCommitDump && (
                              <Flame className="mr-0.5 h-3 w-3 shrink-0" />
                            )}
                            <span>{cell.totalEvents > 0 ? cell.totalEvents : '·'}</span>
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Live Cell Detail Bar */}
          <div className="mt-auto pt-3">
            <div className="rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-2 text-xs text-slate-600">
              {hoveredCell ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">
                    {hoveredCell.memberName} — {hoveredCell.week}
                  </span>
                  <span>
                    {hoveredCell.logicCommits ?? 0} logic commits • {hoveredCell.trivialCommits ?? 0}{' '}
                    trivial • {hoveredCell.reviews ?? 0} PR reviews • {hoveredCell.docs ?? 0} docs •{' '}
                    {hoveredCell.chats ?? 0} chat msgs
                    {hoveredCell.isCommitDump && (
                      <strong className="ml-2 text-rose-600">
                        (Pre-deadline Commit Dump)
                      </strong>
                    )}
                  </span>
                </div>
              ) : (
                <span>
                  Hover any weekly cell to inspect commits, PR reviews, doc edits, and chat signals.
                </span>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
