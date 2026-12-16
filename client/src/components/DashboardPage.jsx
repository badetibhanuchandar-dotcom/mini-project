import React, { useEffect, useState } from 'react';
import {
  ExternalLink,
  Sliders,
  Users,
  GitCommitHorizontal,
  GitPullRequest,
  AlertTriangle,
  Sparkles,
  RefreshCw,
  CheckCircle2,
} from 'lucide-react';
import ScorecardsGrid from './ScorecardsGrid';
import CommitQualityChart from './CommitQualityChart';
import ActivityHeatmap from './ActivityHeatmap';
import PeerNetworkPanel from './PeerNetworkPanel';
import AiInsightsFeed from './AiInsightsFeed';
import EvaluationReports from './EvaluationReports';

export default function DashboardPage({ project, firestoreSync, onOpenAuth, onUpdateWeights, onSaveReport }) {
  const { analytics, reports } = project;
  const { teamSummary, members, commitComparison, weeklyHeatmap, anomalies, peerNetwork, promptPayload, weights } =
    analytics;

  const [selectedMemberId, setSelectedMemberId] = useState(members[0]?.id || null);
  const [showWeightPanel, setShowWeightPanel] = useState(false);
  const [draftWeights, setDraftWeights] = useState(weights);
  const [recalculating, setRecalculating] = useState(false);

  useEffect(() => {
    setDraftWeights(weights);
    if (!members.some((m) => m.id === selectedMemberId)) {
      setSelectedMemberId(members[0]?.id || null);
    }
  }, [project.id, weights, members]);

  function handleSelectScorecard(memberId) {
    setSelectedMemberId(memberId);
    const el = document.getElementById('evaluation-reports-section');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function handleApplyWeights(e) {
    e.preventDefault();
    setRecalculating(true);
    try {
      await onUpdateWeights(project.id, draftWeights);
      setShowWeightPanel(false);
    } finally {
      setRecalculating(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-7 sm:px-6 lg:px-8">
      {/* Workspace Header & KPI Strip */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 md:flex-row md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 border border-indigo-100">
                {project.courseCode}
              </span>
              {project.dataSources?.githubLive && (
                <span className="rounded-md bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
                  Live GitHub API • {project.dataSources.commitsAnalyzed} commits • {project.dataSources.prsAnalyzed} PRs
                </span>
              )}
              {project.isSample && (
                <span className="rounded-md bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 border border-amber-200">
                  Demo Sample Dataset
                </span>
              )}
              {!project.isSample && !project.dataSources?.githubLive && (
                <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 border border-slate-200">
                  {project.dataSources?.mode === 'uploaded-commits' ? 'Uploaded Commit Logs' : 'Log-Derived Analysis'}
                </span>
              )}
              <span className="text-xs text-slate-400">
                Analyzed {new Date(project.updatedAt).toLocaleString()}
              </span>
              {firestoreSync?.status === 'saved' && (
                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" />
                  Synced to Firestore
                </span>
              )}
              {firestoreSync?.status === 'saving' && (
                <span className="inline-flex items-center gap-1 rounded-md border border-indigo-100 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                  Saving to Firestore...
                </span>
              )}
              {firestoreSync?.status === 'auth-required' && (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-100"
                >
                  Sign in to save to Firestore
                </button>
              )}
              {firestoreSync?.status === 'error' && (
                <span
                  title={firestoreSync.message}
                  className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800"
                >
                  Firestore Notice: {firestoreSync.message}
                </span>
              )}
            </div>
            {project.dataSources?.githubWarning && (
              <p className="mt-1.5 text-xs text-amber-700">
                GitHub Note: {project.dataSources.githubWarning}
              </p>
            )}
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              {project.projectName}
            </h1>
            {project.repoInfo?.normalizedUrl && (
              <a
                href={project.repoInfo.normalizedUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1.5 font-mono text-xs text-indigo-600 hover:underline"
              >
                {project.repoInfo.normalizedUrl}
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          <div className="no-print flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowWeightPanel((v) => !v)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              <Sliders className="h-3.5 w-3.5 text-indigo-600" />
              Rubric Weights ({weights.codeImpact}/{weights.prReviews}/{weights.documentation}/{weights.communication})
            </button>
          </div>
        </div>

        {/* Dynamic Rubric Weights Config Drawer */}
        {showWeightPanel && (
          <form
            onSubmit={handleApplyWeights}
            className="no-print mt-4 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-900">
                  Calibrate Grading Rubric Weights (Auto-normalizes to 100%)
                </h3>
                <p className="text-xs text-slate-600">
                  Adjust pillar importance and recalculate all student scores & role badges live.
                </p>
              </div>
              <button
                type="submit"
                disabled={recalculating}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${recalculating ? 'animate-spin' : ''}`} />
                {recalculating ? 'Recalculating...' : 'Recalculate Scores'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { key: 'codeImpact', label: 'Code Impact' },
                { key: 'prReviews', label: 'PR Reviews' },
                { key: 'documentation', label: 'Documentation' },
                { key: 'communication', label: 'Communication' },
              ].map(({ key, label }) => (
                <label key={key} className="rounded-lg border border-indigo-100 bg-white p-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>{label}</span>
                    <span className="text-indigo-600">{draftWeights[key]}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={draftWeights[key]}
                    onChange={(e) =>
                      setDraftWeights((prev) => ({
                        ...prev,
                        [key]: Number(e.target.value),
                      }))
                    }
                    className="mt-2 w-full accent-indigo-600"
                  />
                </label>
              ))}
            </div>
          </form>
        )}

        {/* Top KPI Strip */}
        <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Team Avg Contribution</span>
              <Sparkles className="h-4 w-4 text-indigo-600" />
            </div>
            <div className="mt-1.5 text-2xl font-extrabold text-slate-900">
              {teamSummary.teamAvgIndex}%
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              Across {teamSummary.memberCount} evaluated students
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Meaningful Commit Rate</span>
              <GitCommitHorizontal className="h-4 w-4 text-indigo-600" />
            </div>
            <div className="mt-1.5 text-2xl font-extrabold text-slate-900">
              {teamSummary.meaningfulCommitRate}%
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              {teamSummary.totalCommits} total commits inspected
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>PRs & Chat Signals</span>
              <GitPullRequest className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-1.5 text-2xl font-extrabold text-slate-900">
              {teamSummary.totalPullRequests} PRs
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              {teamSummary.totalChatMessages} team chat logs analyzed
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>At-Risk Flags</span>
              <AlertTriangle
                className={`h-4 w-4 ${
                  teamSummary.atRiskCount > 0 ? 'text-rose-600' : 'text-emerald-600'
                }`}
              />
            </div>
            <div
              className={`mt-1.5 text-2xl font-extrabold ${
                teamSummary.atRiskCount > 0 ? 'text-rose-600' : 'text-slate-900'
              }`}
            >
              {teamSummary.atRiskCount}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              {anomalies.length} behavioral anomalies surfaced
            </div>
          </div>
        </div>
      </div>

      {/* Individual Contribution Scorecards */}
      <ScorecardsGrid
        members={members}
        selectedMemberId={selectedMemberId}
        onSelectMember={handleSelectScorecard}
      />

      {/* Row 2: Stacked Bar Chart + Timeline Activity Heatmap */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <CommitQualityChart data={commitComparison} />
        </div>
        <div className="lg:col-span-6">
          <ActivityHeatmap heatmap={weeklyHeatmap} />
        </div>
      </div>

      {/* Row 3: Peer-Interaction Network + AI Insights & Anomaly Feed */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <PeerNetworkPanel network={peerNetwork} />
        </div>
        <div className="lg:col-span-6">
          <AiInsightsFeed anomalies={anomalies} promptPayload={promptPayload} />
        </div>
      </div>

      {/* Row 4: Editable Peer-Evaluation Reports */}
      <EvaluationReports
        projectName={project.projectName}
        reports={reports}
        selectedMemberId={selectedMemberId}
        onSelectMember={setSelectedMemberId}
        onSaveReport={onSaveReport}
      />
    </div>
  );
}
