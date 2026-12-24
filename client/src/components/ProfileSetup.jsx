import React, { useEffect, useState } from 'react';
import {
  UserCheck,
  Github,
  Link2,
  Unlink,
  Save,
  AlertCircle,
  CheckCircle2,
  Shield,
  ArrowRight,
  Loader2,
  IdCard,
  Users,
  Briefcase,
} from 'lucide-react';
import {
  linkGitHubAccount,
  unlinkGitHubAccount,
  isGitHubProviderLinked,
  formatAuthError,
} from '../services/auth';
import {
  TEAM_ROLES,
  saveUserProfile,
  saveGithubConnectionToProfile,
} from '../services/profile';

export default function ProfileSetup({
  user,
  profile,
  mode = 'settings', // 'onboarding' | 'settings'
  onProfileSaved,
  onSkipToDashboard,
}) {
  const [fullName, setFullName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [requireRollNumber, setRequireRollNumber] = useState(false);
  const [roleInTeam, setRoleInTeam] = useState('Frontend');
  const [groupName, setGroupName] = useState('');
  const [githubUsername, setGithubUsername] = useState('');
  const [includeRepoScope, setIncludeRepoScope] = useState(true);

  const [githubMeta, setGithubMeta] = useState(null);
  const [isGithubLinked, setIsGithubLinked] = useState(false);
  const [linkingGithub, setLinkingGithub] = useState(false);
  const [unlinkingGithub, setUnlinkingGithub] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    setFullName(profile?.fullName || user?.displayName || '');
    setRollNumber(profile?.rollNumber || '');
    setRequireRollNumber(Boolean(profile?.requireRollNumber));
    setRoleInTeam(profile?.roleInTeam || 'Frontend');
    setGroupName(profile?.groupName || '');
    setGithubUsername(
      profile?.githubUsername || profile?.github?.username || ''
    );
    setGithubMeta(profile?.github || null);
    setIsGithubLinked(
      isGitHubProviderLinked(user) || Boolean(profile?.github?.username)
    );
  }, [user, profile]);

  async function handleConnectGitHub() {
    setError('');
    setSuccessMsg('');
    setLinkingGithub(true);
    try {
      const { result, githubInfo } = await linkGitHubAccount(includeRepoScope);
      setIsGithubLinked(true);
      setGithubMeta(githubInfo);
      if (githubInfo.username) {
        setGithubUsername(githubInfo.username);
      }
      const { profile: updatedProfile, error: saveErr } =
        await saveGithubConnectionToProfile(result.user, githubInfo);
      if (saveErr) {
        setError(saveErr);
      } else {
        setSuccessMsg(
          `GitHub account connected as @${githubInfo.username || 'linked-user'}.`
        );
        if (updatedProfile && onProfileSaved && mode === 'settings') {
          onProfileSaved(updatedProfile, { stayOnPage: true });
        }
      }
    } catch (err) {
      if (err?.code === 'auth/provider-already-linked') {
        setIsGithubLinked(true);
      }
      setError(formatAuthError(err));
    } finally {
      setLinkingGithub(false);
    }
  }

  async function handleDisconnectGitHub() {
    setError('');
    setSuccessMsg('');
    setUnlinkingGithub(true);
    try {
      if (isGitHubProviderLinked(user)) {
        await unlinkGitHubAccount();
      }
      setIsGithubLinked(false);
      setGithubMeta(null);
      setConfirmDisconnect(false);
      const { profile: updatedProfile, error: saveErr } =
        await saveGithubConnectionToProfile(user, null);
      if (saveErr) {
        setError(saveErr);
      } else {
        setSuccessMsg('GitHub account disconnected from your profile.');
        if (updatedProfile && onProfileSaved && mode === 'settings') {
          onProfileSaved(updatedProfile, { stayOnPage: true });
        }
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setUnlinkingGithub(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!fullName.trim()) {
      setError('Full Name is required.');
      return;
    }
    if (requireRollNumber && !rollNumber.trim()) {
      setError('Roll Number / Student ID is marked as required.');
      return;
    }
    if (!groupName.trim()) {
      setError('Please enter your Group / Project Name or Invite Code.');
      return;
    }

    setSaving(true);
    try {
      const { saved, profile: savedProfile, error: saveErr } = await saveUserProfile(
        user,
        {
          fullName,
          rollNumber,
          requireRollNumber,
          roleInTeam,
          groupName,
          githubUsername,
          github: githubMeta,
        }
      );

      if (!saved) {
        setError(saveErr || 'Could not save profile.');
        return;
      }

      setSuccessMsg('Profile details saved to Cloud Firestore.');
      if (onProfileSaved) {
        onProfileSaved(savedProfile, { stayOnPage: mode === 'settings' });
      }
    } finally {
      setSaving(false);
    }
  }

  const connectedUsername = githubMeta?.username || githubUsername;

  return (
    <div className="w-full px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      {/* Header Banner */}
      <div className="interactive-card-dark mb-6 rounded-2xl border border-blue-900/60 bg-gradient-to-br from-[#071429] via-[#0d2347] to-[#14376d] p-6 text-white shadow-xl sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-200">
              <UserCheck className="h-3.5 w-3.5" />
              {mode === 'onboarding' ? 'Step 1 of 1 • Complete Your Profile' : 'Profile & Integrations'}
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight">
              {mode === 'onboarding'
                ? 'Welcome to ContribAI — Set Up Your Team Profile'
                : 'Profile Settings & GitHub Connection'}
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Signed in as <span className="font-semibold text-white">{user?.email || user?.displayName}</span>. Your profile and linked GitHub username help map your commits and PRs accurately.
            </p>
          </div>

          {mode === 'onboarding' && onSkipToDashboard && profile?.fullName && (
            <button
              type="button"
              onClick={onSkipToDashboard}
              className="shrink-0 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              Continue to Workspace →
            </button>
          )}
        </div>
      </div>

      {/* Feedback Alerts */}
      {error && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}
      {successMsg && (
        <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: GitHub Connection Card */}
        <section className="lg:col-span-5">
          <div className="interactive-card rounded-xl border border-blue-100 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
                  <Github className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    GitHub Account
                  </h2>
                  <p className="text-xs text-slate-500">
                    Link via Firebase Auth OAuth
                  </p>
                </div>
              </div>

              {/* Status Badge */}
              {isGithubLinked && connectedUsername ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" />
                  Connected as @{connectedUsername}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                  Not Connected
                </span>
              )}
            </div>

            {isGithubLinked && connectedUsername ? (
              <div className="mt-5 space-y-4">
                <div className="flex items-center gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-3.5">
                  {githubMeta?.avatarUrl ? (
                    <img
                      src={githubMeta.avatarUrl}
                      alt={connectedUsername}
                      className="h-11 w-11 rounded-full border border-emerald-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                      <Github className="h-5 w-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-slate-900">
                      @{connectedUsername}
                    </div>
                    {githubMeta?.uid && (
                      <div className="font-mono text-[11px] text-slate-500">
                        GitHub UID: {githubMeta.uid}
                      </div>
                    )}
                    <div className="text-[11px] text-emerald-700">
                      Verified for commit & PR attribution
                    </div>
                  </div>
                </div>

                {!confirmDisconnect ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDisconnect(true)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                  >
                    <Unlink className="h-3.5 w-3.5" />
                    Disconnect GitHub
                  </button>
                ) : (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs">
                    <p className="font-semibold text-rose-900">
                      Disconnect @{connectedUsername}?
                    </p>
                    <p className="mt-1 text-rose-700">
                      This will unlink GitHub from your Firebase user account. You can still enter a GitHub handle manually.
                    </p>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        disabled={unlinkingGithub}
                        onClick={handleDisconnectGitHub}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                      >
                        {unlinkingGithub ? 'Disconnecting...' : 'Confirm Disconnect'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDisconnect(false)}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                <p className="text-xs leading-relaxed text-slate-600">
                  Link your GitHub account without creating a duplicate login so your commits, pull requests, and reviews auto-sync with your team profile.
                </p>

                <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={includeRepoScope}
                    onChange={(e) => setIncludeRepoScope(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>
                    Request <code className="font-mono text-indigo-600">repo</code> &{' '}
                    <code className="font-mono text-indigo-600">read:user</code> scopes for repository commit & PR stats
                  </span>
                </label>

                <button
                  type="button"
                  onClick={handleConnectGitHub}
                  disabled={linkingGithub}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-600 disabled:opacity-60"
                >
                  {linkingGithub ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Connecting GitHub...
                    </>
                  ) : (
                    <>
                      <Link2 className="h-4 w-4" />
                      Connect GitHub Account
                    </>
                  )}
                </button>
              </div>
            )}

            <div className="mt-4 flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-[11px] text-slate-500">
              <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span>
                Uses Firebase Auth <code className="font-mono">linkWithPopup</code>. No client secrets are stored in frontend code.
              </span>
            </div>
          </div>
        </section>

        {/* Right: User Profile Form */}
        <section className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="interactive-card rounded-xl border border-blue-100 bg-white p-6 shadow-sm"
          >
            <h2 className="mb-4 text-base font-bold text-slate-900">
              Student / Team Member Details
            </h2>

            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <IdCard className="h-3.5 w-3.5 text-slate-400" />
                    Roll Number / Student ID{' '}
                    {requireRollNumber ? (
                      <span className="text-rose-500">*</span>
                    ) : (
                      <span className="font-normal text-slate-400">(Optional)</span>
                    )}
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-slate-500">
                    <input
                      type="checkbox"
                      checked={requireRollNumber}
                      onChange={(e) => setRequireRollNumber(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    Make required
                  </label>
                </div>
                <input
                  type="text"
                  required={requireRollNumber}
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  placeholder="e.g., 22CS1045"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                    Role in Team <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={roleInTeam}
                    onChange={(e) => setRoleInTeam(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    {TEAM_ROLES.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Users className="h-3.5 w-3.5 text-slate-400" />
                    Group / Project Name or Code <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    placeholder="e.g., CS401-Team-Alpha"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Github className="h-3.5 w-3.5 text-slate-400" />
                  GitHub Username
                </label>
                <input
                  type="text"
                  value={githubUsername}
                  onChange={(e) => setGithubUsername(e.target.value)}
                  placeholder="Auto-filled when GitHub is connected, or enter handle"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving to Firestore...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    {mode === 'onboarding' ? 'Save Profile & Enter Workspace' : 'Save Profile Changes'}
                    {mode === 'onboarding' && <ArrowRight className="h-4 w-4" />}
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
