import React from 'react';
import {
  Code2,
  GitPullRequest,
  FileText,
  MessageSquare,
  AlertTriangle,
  Award,
  FileCheck2,
} from 'lucide-react';

const BADGE_STYLES = {
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  orange: 'bg-orange-50 text-orange-700 border-orange-200',
  rose: 'bg-rose-50 text-rose-700 border-rose-200',
  sky: 'bg-sky-50 text-sky-700 border-sky-200',
};

function getInitials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

function getScoreBarColor(score) {
  if (score >= 75) return 'bg-indigo-600';
  if (score >= 50) return 'bg-indigo-400';
  if (score >= 30) return 'bg-amber-400';
  return 'bg-rose-400';
}

export default function ScorecardsGrid({ members, selectedMemberId, onSelectMember }) {
  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Individual Contribution Scorecards
          </h2>
          <p className="text-xs text-slate-500">
            Weighted Contribution Index (0–100%) across code impact, PR reviews, documentation, and communication
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
          <Award className="h-3.5 w-3.5 text-indigo-600" />
          Sorted by Weighted Index • Click a card to edit report
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {members.map((m) => {
          const badgeCls = BADGE_STYLES[m.roleBadge.tone] || BADGE_STYLES.sky;
          const isSelected = selectedMemberId === m.id;
          const isAtRisk = m.roleBadge.label === 'At-Risk / Low Activity';

          return (
            <div
              key={m.id}
              onClick={() => onSelectMember(m.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectMember(m.id);
                }
              }}
              className={`group cursor-pointer rounded-xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
                isSelected
                  ? 'border-indigo-500 ring-2 ring-indigo-500/20'
                  : isAtRisk
                  ? 'border-rose-200'
                  : 'border-slate-200'
              }`}
            >
              {/* Card Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                      isAtRisk
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-indigo-100 text-indigo-700'
                    }`}
                  >
                    {getInitials(m.name)}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-indigo-700">
                      {m.name}
                    </h3>
                    <p className="font-mono text-xs text-slate-500">@{m.handle}</p>
                  </div>
                </div>

                {/* Weighted Index Circle/Pill */}
                <div className="text-right">
                  <div
                    className={`text-2xl font-extrabold tracking-tight ${
                      m.weightedIndex >= 75
                        ? 'text-indigo-600'
                        : m.weightedIndex >= 48
                        ? 'text-slate-800'
                        : 'text-rose-600'
                    }`}
                  >
                    {m.weightedIndex}%
                  </div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Weighted Index
                  </div>
                </div>
              </div>

              {/* Role Badge */}
              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeCls}`}
                >
                  {m.roleBadge.label}
                </span>
                <span className="text-[11px] text-slate-500">
                  {m.weeksActive}/8 wks active
                </span>
              </div>

              {/* Metric Breakdowns */}
              <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-4">
                {[
                  {
                    label: 'Code Impact',
                    value: m.breakdown.codeImpact,
                    sub: `${m.commitStats.meaningfulCommits} logic / ${m.commitStats.trivialCommits} trivial`,
                    Icon: Code2,
                  },
                  {
                    label: 'PR Reviews',
                    value: m.breakdown.prReviews,
                    sub: `${m.prStats.reviewsGiven} reviews • ${m.prStats.prsAuthored} PRs`,
                    Icon: GitPullRequest,
                  },
                  {
                    label: 'Documentation',
                    value: m.breakdown.documentation,
                    sub: `${m.docStats.totalRevisions} revisions`,
                    Icon: FileText,
                  },
                  {
                    label: 'Communication',
                    value: m.breakdown.communication,
                    sub: `${m.chatStats.blockersResolved} blockers resolved`,
                    Icon: MessageSquare,
                  },
                ].map(({ label, value, sub, Icon }) => (
                  <div key={label}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 font-medium text-slate-700">
                        <Icon className="h-3.5 w-3.5 text-slate-400" />
                        {label}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        <span className="mr-1.5">{sub}</span>
                        <strong className="font-semibold text-slate-800">{value}%</strong>
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${getScoreBarColor(
                          value
                        )}`}
                        style={{ width: `${value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Risk / Quality Footer Flag */}
              {(m.preDeadlinePct >= 50 || m.commitStats.trivialRatio >= 0.6) && (
                <div className="mt-3.5 flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50/80 px-2.5 py-1.5 text-[11px] font-medium text-amber-800">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <span>
                    {m.preDeadlinePct >= 50
                      ? `${m.preDeadlinePct}% of commits pushed right before deadline`
                      : `${Math.round(m.commitStats.trivialRatio * 100)}% formatting/boilerplate commits`}
                  </span>
                </div>
              )}

              <div className="mt-3 flex items-center justify-end text-[11px] font-medium text-indigo-600 opacity-80 group-hover:opacity-100">
                <FileCheck2 className="mr-1 h-3.5 w-3.5" />
                View / Edit Evaluation Report →
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
