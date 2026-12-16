import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { GitCommitHorizontal } from 'lucide-react';

function CustomTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-lg">
      <div className="font-bold text-slate-900">{item.fullName}</div>
      <div className="mb-2 font-mono text-[11px] text-slate-500">{item.handle}</div>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-700">
            <span className="h-2.5 w-2.5 rounded-sm bg-indigo-600" />
            Meaningful Logic Commits
          </span>
          <strong className="text-slate-900">
            {item.meaningfulCommits} ({item.meaningfulLines} lines)
          </strong>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-700">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
            Trivial / Formatting / Boilerplate
          </span>
          <strong className="text-slate-900">
            {item.trivialCommits} ({item.trivialPct}%)
          </strong>
        </div>
      </div>
    </div>
  );
}

export default function CommitQualityChart({ data }) {
  return (
    <div className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <GitCommitHorizontal className="h-4 w-4 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900">
              Logic Commits vs. Trivial / Boilerplate
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Separates core feature/bugfix diffs from lint, whitespace, and formatting churn
          </p>
        </div>
      </div>

      <div className="h-72 w-full flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="name"
              tick={{ fill: '#475569', fontSize: 12, fontWeight: 500 }}
              axisLine={{ stroke: '#cbd5e1' }}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: '#64748b', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
            <Legend
              wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
              iconType="circle"
            />
            <Bar
              dataKey="meaningfulCommits"
              name="Meaningful Logic Commits"
              stackId="commits"
              fill="#4f46e5"
              radius={[0, 0, 4, 4]}
            />
            <Bar
              dataKey="trivialCommits"
              name="Trivial / Formatting / Boilerplate"
              stackId="commits"
              fill="#fbbf24"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
