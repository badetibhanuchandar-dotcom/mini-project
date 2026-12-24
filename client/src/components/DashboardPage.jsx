import React, { useEffect, useState } from 'react';
import {
  ExternalLink,
  Sliders,
  GitCommitHorizontal,
  GitPullRequest,
  AlertTriangle,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  FolderPlus,
  Github,
  History,
  BarChart3,
} from 'lucide-react';
import ScorecardsGrid from './ScorecardsGrid';
import CommitQualityChart from './CommitQualityChart';
import ActivityHeatmap from './ActivityHeatmap';
import PeerNetworkPanel from './PeerNetworkPanel';
import AiInsightsFeed from './AiInsightsFeed';
import EvaluationReports from './EvaluationReports';

const DEFAULT_WEIGHTS = {
  codeImpact: 40,
  prReviews: 25,
  documentation: 15,
  communication: 20,
};

const DASHBOARD_SECTIONS = [
  { id: 'section-overview', label: 'Overview' },
  { id: 'section-scorecards', label: 'Scorecards' },
  { id: 'section-charts', label: 'Commits & Heatmap' },
  { id: 'section-network', label: 'Network & AI' },
  { id: 'evaluation-reports-section', label: 'Reports' },
];

export default function DashboardPage({
  project,
  firestoreSync,
  isGithubLinked = false,
  savedReportsCount = 0,
  onOpenAuth,
  onGoToSetup,
  onGoToProfile,
  onGoToReports,
  onUpdateWeights,
  onSaveReport,
}) {
  const analytics = project?.analytics || {};
  const reports = Array.isArray(project?.reports) ? project.reports : [];
  const teamSummary = analytics.teamSummary || {};
  const members = Array.isArray(analytics.members) ? analytics.members : [];
  const commitComparison = Array.isArray(analytics.commitComparison) ? analytics.commitComparison : [];
  const weeklyHeatmap = Array.isArray(analytics.weeklyHeatmap) ? analytics.weeklyHeatmap : [];
  const anomalies = Array.isArray(analytics.anomalies) ? analytics.anomalies : [];
  const peerNetwork = analytics.peerNetwork || { nodes: [], edges: [], summary: {} };
  const promptPayload = analytics.promptPayload || null;
  const weights = analytics.weights || DEFAULT_WEIGHTS;

  const [selectedMemberId, setSelectedMemberId] = useState(members[0]?.id || null);
  const [showWeightPanel, setShowWeightPanel] = useState(false);
  const [draftWeights, setDraftWeights] = useState(weights);
  const [recalculating, setRecalculating] = useState(false);
  const [activeSection, setActiveSection] = useState('section-overview');

  useEffect(() => {
    setDraftWeights(weights);
    if (!members.some((m) => m.id === selectedMemberId)) {
      setSelectedMemberId(members[0]?.id || null);
    }
  }, [project?.id, weights, members]);

  useEffect(() => {
    if (!project) return;
    const elements = DASHBOARD_SECTIONS.map((s) => document.getElementById(s.id)).filter(Boolean);
    if (elements.length === 0 || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-20% 0px -60% 0px', threshold: 0.05 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [project?.id]);

  if (!project) {
    return (
      <div className="w-full px-4 py-8 sm:px-6 sm:py-12 lg:px-10">
        <div className="interactive-card-dark mx-auto max-w-4xl rounded-2xl border border-blue-900/60 bg-gradient-to-br from-[#071429] via-[#0d2347] to-[#14376d] p-8 text-center text-white shadow-xl sm:p-12">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-sky-300 ring-1 ring-white/20">
            <BarChart3 className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-xl font-bold tracking-tight text-white sm:text-2xl">
            No Contribution Data Yet
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-blue-100/80">
            No contribution data yet. Connect your GitHub account to start tracking, or link a repository in Project Setup.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {!isGithubLinked && onGoToProfile && (
              <button
                type="button"
                onClick={onGoToProfile}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-white/20 active:scale-95"
              >
                <Github className="h-4 w-4" />
                Connect GitHub Account
              </button>
            )}
            {onGoToSetup && (
              <button
                type="button"
                onClick={onGoToSetup}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-xs font-bold text-[#0a192f] shadow-md transition hover:-translate-y-0.5 hover:bg-blue-50 active:scale-95"
              >
                <FolderPlus className="h-4 w-4 text-blue-700" />
                Link Repository & Analyze
              </button>
            )}
            {savedReportsCount > 0 && onGoToReports && (
              <button
                type="button"
                onClick={onGoToReports}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white transition hover:-translate-y-0.5 hover:bg-white/20 active:scale-95"
              >
                <History className="h-4 w-4 text-sky-300" />
                Open Saved Reports ({savedReportsCount})
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  function scrollToSection(sectionId) {
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function handleSelectScorecard(memberId) {
    setSelectedMemberId(memberId);
    scrollToSection('evaluation-reports-section');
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
    <div className="w-full space-y-6 px-4 py-5 sm:space-y-8 sm:px-6 sm:py-7 lg:px-10">
      {/* Smooth-Scroll Section Bar */}
      <div className="no-print sticky top-[61px] z-20 -mx-1 overflow-x-auto px-1 py-1 sm:top-[65px]">
        <div className="inline-flex min-w-full items-center gap-1 rounded-xl border border-blue-200/80 bg-white/95 p-1 shadow-md shadow-blue-950/5 backdrop-blur-md sm:min-w-0">
          {DASHBOARD_SECTIONS.map((sec) => {
            const isActive = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => scrollToSection(sec.id)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                  isActive
                    ? 'bg-[#0a192f] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-blue-50 hover:text-[#0a192f]'
                }`}
              >
                {sec.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Workspace Header & KPI Strip */}
      <div id="section-overview" className="interactive-card scroll-mt-32 rounded-2xl border border-blue-100 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 md:flex-row md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 border border-indigo-100">
                {project.courseCode}
              </span>
              {project.dataSources?.githubLive ? (
                <span className="rounded-md bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
                  Live GitHub API • {project.dataSources.commitsAnalyzed ?? 0} commits • {project.dataSources.prsAnalyzed ?? 0} PRs
                </span>
              ) : (
                <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 border border-slate-200">
                  {project.dataSources?.mode === 'uploaded-commits' ? 'Uploaded Commit Logs' : 'Log-Derived Analysis'}
                </span>
              )}
              {project.updatedAt && (
                <span className="text-xs text-slate-400">
                  Analyzed {new Date(project.updatedAt).toLocaleString()}
                </span>
              )}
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
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          <div className="interactive-card-dark rounded-xl border border-blue-900/60 bg-gradient-to-br from-[#071429] to-[#0f2954] p-4 text-white shadow-md">
            <div className="flex items-center justify-between text-xs font-medium text-blue-200">
              <span>Team Avg Contribution</span>
              <Sparkles className="h-4 w-4 text-sky-300" />
            </div>
            <div className="mt-1.5 text-2xl font-extrabold text-white">
              {Number.isFinite(teamSummary.teamAvgIndex) ? `${teamSummary.teamAvgIndex}%` : '0%'}
            </div>
            <div className="mt-0.5 text-[11px] text-blue-200/75">
              Across {teamSummary.memberCount ?? members.length} evaluated members
            </div>
          </div>

          <div className="interactive-card rounded-xl border border-blue-100 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Meaningful Commit Rate</span>
              <GitCommitHorizontal className="h-4 w-4 text-blue-700" />
            </div>
            <div className="mt-1.5 text-2xl font-extrabold text-[#0b1f3a]">
              {Number.isFinite(teamSummary.meaningfulCommitRate) ? `${teamSummary.meaningfulCommitRate}%` : '0%'}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              {teamSummary.totalCommits ?? 0} total commits inspected
            </div>
          </div>

          <div className="interactive-card rounded-xl border border-blue-100 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>PRs & Chat Signals</span>
              <GitPullRequest className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-1.5 text-2xl font-extrabold text-[#0b1f3a]">
              {teamSummary.totalPullRequests ?? 0} PRs
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              {teamSummary.totalChatMessages ?? 0} team chat logs analyzed
            </div>
          </div>

          <div className="interactive-card rounded-xl border border-blue-100 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>At-Risk Flags</span>
              <AlertTriangle
                className={`h-4 w-4 ${
                  (teamSummary.atRiskCount ?? 0) > 0 ? 'text-rose-600' : 'text-emerald-600'
                }`}
              />
            </div>
            <div
              className={`mt-1.5 text-2xl font-extrabold ${
                (teamSummary.atRiskCount ?? 0) > 0 ? 'text-rose-600' : 'text-[#0b1f3a]'
              }`}
            >
              {teamSummary.atRiskCount ?? 0}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              {anomalies.length} behavioral anomalies surfaced
            </div>
          </div>
        </div>
      </div>

      {/* Individual Contribution Scorecards */}
      <div id="section-scorecards" className="scroll-mt-32">
        <ScorecardsGrid
          members={members}
          selectedMemberId={selectedMemberId}
          onSelectMember={handleSelectScorecard}
        />
      </div>

      {/* Row 2: Stacked Bar Chart + Timeline Activity Heatmap */}
      <div id="section-charts" className="scroll-mt-32 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-6">
          <CommitQualityChart data={commitComparison} />
        </div>
        <div className="min-w-0 lg:col-span-6">
          <ActivityHeatmap heatmap={weeklyHeatmap} />
        </div>
      </div>

      {/* Row 3: Peer-Interaction Network + AI Insights & Anomaly Feed */}
      <div id="section-network" className="scroll-mt-32 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-6">
          <PeerNetworkPanel network={peerNetwork} />
        </div>
        <div className="min-w-0 lg:col-span-6">
          <AiInsightsFeed anomalies={anomalies} promptPayload={promptPayload} />
        </div>
      </div>

      {/* Row 4: Editable Peer-Evaluation Reports */}
      <div className="scroll-mt-32">
        <EvaluationReports
          projectName={project.projectName}
          reports={reports}
          selectedMemberId={selectedMemberId}
          onSelectMember={setSelectedMemberId}
          onSaveReport={onSaveReport}
        />
      </div>
    </div>
  );
}
