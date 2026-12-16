import React from 'react';
import {
  History,
  ExternalLink,
  Trash2,
  RefreshCw,
  ArrowRight,
  Clock,
  Users,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  LogIn,
  Lock,
} from 'lucide-react';

export default function SavedReportsPanel({
  user,
  savedReports = [],
  loading,
  error,
  activeProjectId,
  onOpenAuth,
  onOpenReport,
  onRefresh,
  onDeleteReport,
}) {
  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold tracking-tight text-slate-900">
            Sign In to View Your Saved Reports
          </h1>
          <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-500">
            Saved Reports in Firestore are scoped to your Firebase account so only you can access and manage your evaluation history across devices.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <LogIn className="h-4 w-4" />
            Sign In or Create Account
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                Saved Reports (Firestore History)
              </h1>
              <p className="text-xs text-slate-500">
                Scoped to <span className="font-semibold text-slate-700">{user.email || user.displayName}</span> in Firestore collection <code className="font-mono text-indigo-600">reports</code>
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 text-indigo-600 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Refreshing...' : 'Refresh from Firestore'}
        </button>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <div className="font-semibold">Firestore Sync Notice</div>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {savedReports.length === 0 && !loading ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-sm">
          <Sparkles className="mx-auto h-8 w-8 text-indigo-400" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            No Saved Reports Yet
          </h2>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
            Run an analysis from a GitHub Repository URL, uploaded logs, or the Sample Project Data button—each completed analysis is automatically saved under your account here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {savedReports.map((item) => {
            const isActive = item.projectId === activeProjectId;
            return (
              <div
                key={item.docId}
                className={`rounded-xl border bg-white p-5 shadow-sm transition hover:shadow-md ${
                  isActive ? 'border-indigo-500 ring-2 ring-indigo-500/15' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md border border-indigo-100 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                        {item.courseCode || 'Group Project'}
                      </span>
                      {item.isSample && (
                        <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                          Demo Sample
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <Clock className="h-3 w-3" />
                        {new Date(item.updatedAt).toLocaleString()}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        Saved to Firestore
                      </span>
                    </div>

                    <h3 className="mt-2 text-base font-bold text-slate-900">
                      {item.projectName}
                    </h3>

                    {item.repoUrl && (
                      <a
                        href={item.repoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-0.5 inline-flex items-center gap-1 font-mono text-xs text-indigo-600 hover:underline"
                      >
                        {item.repoUrl}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}

                    {/* Member Scores Chips */}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(item.memberScores || []).map((m) => (
                        <div
                          key={m.id || m.handle}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs"
                        >
                          <span className="font-semibold text-slate-800">{m.name}</span>
                          <span className="font-mono text-[11px] text-slate-400">
                            @{m.handle}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${
                              m.weightedIndex >= 75
                                ? 'bg-indigo-100 text-indigo-700'
                                : m.weightedIndex >= 45
                                ? 'bg-slate-200 text-slate-800'
                                : 'bg-rose-100 text-rose-700'
                            }`}
                          >
                            {m.weightedIndex}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right Stats & Actions */}
                  <div className="flex shrink-0 flex-wrap items-center gap-3 lg:flex-col lg:items-end">
                    <div className="flex items-center gap-3 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-slate-400" />
                        {item.memberScores?.length || item.teamSummary?.memberCount || 0} members
                      </span>
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-bold text-slate-800">
                        Avg {item.teamSummary?.teamAvgIndex ?? 0}%
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onDeleteReport(item.docId)}
                        title="Delete from Firestore"
                        className="rounded-lg border border-slate-200 p-2 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenReport(item)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                      >
                        Open Report
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
