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
  setView,
  projects = [],
  activeProject,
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
    <header className="no-print sticky top-0 z-30 border-b border-blue-900/70 bg-[#0a192f]/95 text-white shadow-md shadow-blue-950/20 backdrop-blur-md">
      <div className="mx-auto flex w-full items-center justify-between gap-2 px-4 py-2.5 sm:px-6 sm:py-3 lg:px-10">
        {/* Brand */}
        <button
          type="button"
          onClick={() => {
            setView(onboardingRequired ? 'profile' : 'setup');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="group flex min-w-0 items-center gap-2.5 text-left"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/30 ring-1 ring-blue-400/30 transition duration-200 group-hover:scale-105 group-hover:bg-blue-500 sm:h-10 sm:w-10">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="truncate text-sm font-bold tracking-tight text-white sm:text-base">
                ContribAI
              </span>
              <span className="hidden rounded-full border border-blue-400/30 bg-blue-500/20 px-2 py-0.5 text-[10px] font-semibold text-blue-200 sm:inline-block sm:text-[11px]">
                Academic Edition
              </span>
            </div>
            <p className="hidden truncate text-xs text-blue-200/75 sm:block">
              AI-Based Group Contribution Analyzer
            </p>
          </div>
        </button>

        {/* Right Controls: Workspace Switcher + Auth */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {!onboardingRequired && projects.length > 0 && (
            <div className="relative hidden md:block">
              <select
                aria-label="Switch Firestore group workspace"
                value={activeProject?.id || ''}
                onChange={(e) => {
                  if (e.target.value) onSelectProject(e.target.value);
                }}
                className="max-w-[240px] appearance-none truncate rounded-lg border border-blue-800 bg-[#102546] py-2 pl-3 pr-8 text-xs font-medium text-blue-100 transition hover:border-blue-600 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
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
              <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 text-blue-300" />
            </div>
          )}

          {/* Auth Controls */}
          {user ? (
            <div className="flex items-center gap-1.5 rounded-xl border border-blue-800/80 bg-[#102546] py-1 pl-1.5 pr-1.5 sm:gap-2 sm:pr-2">
              <button
                type="button"
                onClick={() => {
                  setView('profile');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                title="Open Profile & GitHub Settings"
                className="flex items-center gap-2 text-left transition hover:opacity-90"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={userProfile?.fullName || user.displayName || user.email}
                    className="h-7 w-7 rounded-lg object-cover ring-1 ring-blue-400/30"
                  />
                ) : (
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-[11px] font-bold text-white">
                    {getUserInitials(user, userProfile)}
                  </div>
                )}
                <div className="hidden max-w-[175px] leading-tight sm:block">
                  <div className="flex items-center gap-1.5 truncate text-xs font-semibold text-white">
                    <span className="truncate">
                      {userProfile?.fullName || user.displayName || 'Signed In'}
                    </span>
                    {linkedGithub && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-emerald-400/20 px-1.5 py-0.2 text-[9px] font-bold text-emerald-300 ring-1 ring-emerald-400/30">
                        <Github className="h-2.5 w-2.5" />
                        @{linkedGithub}
                      </span>
                    )}
                  </div>
                  <div className="truncate text-[10px] text-blue-200/75">{user.email}</div>
                </div>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1 rounded-lg border border-blue-700/70 bg-white/10 px-2 py-1 text-[11px] font-semibold text-white transition hover:border-rose-400/50 hover:bg-rose-500/20 hover:text-rose-200 sm:px-2.5"
              >
                <LogOut className="h-3 w-3" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-[#0a192f] shadow-sm transition hover:bg-blue-50"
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

export function BottomNavBar({
  view,
  setView,
  savedReportsCount = 0,
  onboardingRequired = false,
}) {
  if (onboardingRequired) return null;

  const navItems = [
    { id: 'setup', label: 'Project Setup', shortLabel: 'Setup', Icon: FolderPlus },
    { id: 'dashboard', label: 'Dashboard', shortLabel: 'Dashboard', Icon: LayoutDashboard },
    {
      id: 'reports',
      label: 'Saved Reports',
      shortLabel: 'Reports',
      Icon: History,
      badge: savedReportsCount,
    },
    { id: 'profile', label: 'Profile', shortLabel: 'Profile', Icon: UserCog },
  ];

  function handleNavigate(id) {
    setView(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <nav
      aria-label="Primary bottom navigation"
      className="no-print fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 sm:bottom-4"
    >
      <div className="flex w-full max-w-md items-center justify-between gap-1 rounded-2xl border border-blue-800/80 bg-[#0a192f]/95 p-1.5 shadow-2xl shadow-blue-950/35 ring-1 ring-white/10 backdrop-blur-xl sm:w-auto sm:max-w-none sm:gap-1.5">
        {navItems.map(({ id, label, shortLabel, Icon, badge }) => {
          const isActive = view === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleNavigate(id)}
              className={`group relative flex flex-1 items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition-all duration-200 active:scale-95 sm:flex-initial sm:px-4 sm:py-2.5 ${
                isActive
                  ? 'bg-white text-[#0a192f] shadow-md shadow-white/15'
                  : 'text-blue-100/80 hover:-translate-y-0.5 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                  isActive ? 'scale-105 text-blue-700' : 'group-hover:scale-110'
                }`}
              />
              <span className="hidden truncate sm:inline">{label}</span>
              <span className="truncate text-[11px] sm:hidden">{shortLabel}</span>
              {typeof badge === 'number' && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none transition-colors ${
                    isActive
                      ? 'bg-[#0a192f] text-white'
                      : 'bg-blue-800/90 text-blue-100 group-hover:bg-blue-700'
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
