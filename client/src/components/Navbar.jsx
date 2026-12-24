import React from 'react';
import {
  LayoutDashboard,
  FolderPlus,
  ChevronDown,
  GraduationCap,
  History,
  LogIn,
  LogOut,
  UserCog,
  Github,
} from 'lucide-react';

function getUserInitials(user, profile) {
  const label = profile?.fullName || user?.displayName || user?.email || 'U';
  return label
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export default function Navbar({
  view,
  setView,
  projects,
  activeProject,
  savedReportsCount = 0,
  user,
  userProfile,
  onboardingRequired = false,
  onOpenAuth,
  onSignOut,
  onSelectProject,
}) {
  const linkedGithub =
    userProfile?.github?.username || userProfile?.githubUsername || '';

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand */}
        <button
          type="button"
          onClick={() => setView(onboardingRequired ? 'profile' : 'setup')}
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
          {!onboardingRequired && projects.length > 0 && (
            <div className="relative">
              <select
                aria-label="Switch Firestore group workspace"
                value={activeProject?.id || ''}
                onChange={(e) => {
                  if (e.target.value) onSelectProject(e.target.value);
                }}
                className="appearance-none rounded-lg border border-slate-200 bg-slate-50 py-2 pl-3 pr-8 text-xs font-medium text-slate-700 transition hover:border-slate-300 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="" disabled>
                  Select Firestore workspace...
                </option>
                {projects.map((p) => (
                  <option key={p.docId || p.projectId} value={p.projectId}>
                    {p.projectName} ({p.memberScores?.length || p.teamSummary?.memberCount || 0} members)
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            </div>
          )}

          {!onboardingRequired && (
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
                onClick={() => setView('dashboard')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  view === 'dashboard'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                Dashboard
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
              <button
                type="button"
                onClick={() => setView('profile')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  view === 'profile'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserCog className="h-3.5 w-3.5" />
                Profile
              </button>
            </div>
          )}

          {/* Auth Controls */}
          {user ? (
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-1 pl-1.5 pr-2">
              <button
                type="button"
                onClick={() => setView('profile')}
                title="Open Profile & GitHub Settings"
                className="flex items-center gap-2 text-left"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={userProfile?.fullName || user.displayName || user.email}
                    className="h-7 w-7 rounded-lg object-cover"
                  />
                ) : (
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-[11px] font-bold text-white">
                    {getUserInitials(user, userProfile)}
                  </div>
                )}
                <div className="hidden max-w-[160px] leading-tight sm:block">
                  <div className="flex items-center gap-1.5 truncate text-xs font-semibold text-slate-800">
                    <span className="truncate">
                      {userProfile?.fullName || user.displayName || 'Signed In'}
                    </span>
                    {linkedGithub && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-emerald-100 px-1 py-0.2 text-[9px] font-bold text-emerald-800">
                        <Github className="h-2.5 w-2.5" />
                        @{linkedGithub}
                      </span>
                    )}
                  </div>
                  <div className="truncate text-[10px] text-slate-500">{user.email}</div>
                </div>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut className="h-3 w-3" />
                Sign Out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-600"
            >
              <LogIn className="h-3.5 w-3.5" />
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
