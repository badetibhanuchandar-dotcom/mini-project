import React from 'react';
import {
  Sparkles,
  LayoutDashboard,
  FolderPlus,
  Database,
  ChevronDown,
  GraduationCap,
  History,
} from 'lucide-react';

export default function Navbar({
  view,
  setView,
  projects,
  activeProject,
  savedReportsCount = 0,
  onSelectProject,
  onLoadSample,
  loadingSample,
}) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand */}
        <button
          type="button"
          onClick={() => setView('setup')}
          className="flex items-center gap-3 text-left group"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm transition group-hover:bg-indigo-700">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-slate-900">
                ContribAI
              </span>
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 border border-indigo-100">
                Academic Edition
              </span>
            </div>
            <p className="text-xs text-slate-500">
              AI-Based Group Contribution Analyzer
            </p>
          </div>
        </button>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {projects.length > 0 && (
            <div className="relative">
              <select
                aria-label="Switch project workspace"
                value={activeProject?.id || ''}
                onChange={(e) => {
                  if (e.target.value) onSelectProject(e.target.value);
                }}
                className="appearance-none rounded-lg border border-slate-200 bg-slate-50 py-2 pl-3 pr-8 text-xs font-medium text-slate-700 transition hover:border-slate-300 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="" disabled>
                  Select workspace...
                </option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.projectName} ({p.memberCount} members)
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            </div>
          )}

          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5">
            <button
              type="button"
              onClick={() => setView('setup')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                view === 'setup'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FolderPlus className="h-3.5 w-3.5" />
              Project Setup
            </button>
            <button
              type="button"
              disabled={!activeProject}
              onClick={() => setView('dashboard')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                view === 'dashboard'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-45'
              }`}
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              Analytics Dashboard
            </button>
            <button
              type="button"
              onClick={() => setView('reports')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                view === 'reports'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <History className="h-3.5 w-3.5" />
              Saved Reports
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  view === 'reports'
                    ? 'bg-indigo-100 text-indigo-700'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {savedReportsCount}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={onLoadSample}
            disabled={loadingSample}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-60"
          >
            {loadingSample ? (
              <Sparkles className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Database className="h-3.5 w-3.5" />
            )}
            Load Sample Data
          </button>
        </div>
      </div>
    </header>
  );
}
