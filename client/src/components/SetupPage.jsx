import React, { useState } from 'react';
import {
  GitBranch,
  Upload,
  Plus,
  Trash2,
  Sparkles,
  FileText,
  MessageSquare,
  Users,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  GitCommitHorizontal,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { api } from '../api/client';

const EMPTY_MEMBER = () => ({
  id: `m-${Math.random().toString(36).slice(2, 7)}`,
  name: '',
  handle: '',
  email: '',
});

export default function SetupPage({
  userProfile,
  isGithubLinked = false,
  onOpenProfile,
  onProjectAnalyzed,
}) {
  const [projectName, setProjectName] = useState(userProfile?.groupName || '');
  const [courseCode, setCourseCode] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [githubToken, setGithubToken] = useState('');
  const [showAdvancedRepo, setShowAdvancedRepo] = useState(false);
  const [deadline, setDeadline] = useState('');
  const [members, setMembers] = useState([]);
  const [chatLogsText, setChatLogsText] = useState('');
  const [docRevisionsText, setDocRevisionsText] = useState('');
  const [commitsText, setCommitsText] = useState('');
  const [showCommitsBox, setShowCommitsBox] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');

  function handleFileUpload(e, setter, label) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setter(String(reader.result || ''));
      setUploadSuccess(`Loaded ${file.name} into ${label}.`);
      setError('');
    };
    reader.readAsText(file);
  }

  function updateMember(index, field, value) {
    setMembers((prev) =>
      prev.map((m, i) => (i === index ? { ...m, [field]: value } : m))
    );
  }

  function removeMember(index) {
    setMembers((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    const validMembers = members.filter((m) => m.name.trim() || m.handle.trim());
    const hasLogs = Boolean(
      chatLogsText.trim() || docRevisionsText.trim() || commitsText.trim()
    );

    if (!repoUrl.trim() && !hasLogs) {
      setError('Enter a GitHub Repository URL or upload chat, commit, or document logs to analyze.');
      return;
    }

    setSubmitting(true);
    try {
      const { project } = await api.analyzeProject({
        projectName: projectName.trim() || undefined,
        courseCode: courseCode.trim() || 'Group Engineering Project',
        repoUrl: repoUrl.trim(),
        githubToken: githubToken.trim() || undefined,
        deadline: deadline ? new Date(deadline).toISOString() : undefined,
        members: validMembers,
        chatLogsText,
        docRevisionsText,
        commitsText,
      });
      onProjectAnalyzed(project);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full px-4 py-5 sm:px-6 sm:py-7 lg:px-10">
      {/* Dark Blue Hero Header */}
      <div className="interactive-card-dark mb-6 rounded-2xl border border-blue-900/60 bg-gradient-to-br from-[#071429] via-[#0d2347] to-[#14376d] p-5 text-white shadow-xl shadow-blue-950/15 sm:mb-7 sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-blue-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-sky-400/10 blur-3xl" />
        <div className="relative max-w-4xl">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/15 px-3 py-1 text-xs font-semibold text-blue-200">
            <Sparkles className="h-3.5 w-3.5 text-sky-300" />
            Project Setup & Live Repository Analysis
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Connect Your GitHub Repository & Team Logs
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-blue-100/80">
            Enter a GitHub repository URL (with an optional access token for private repositories) and upload your team’s chat or document logs to compute real contribution metrics and save reports to Cloud Firestore.
          </p>
        </div>
      </div>

      {/* Feedback Alerts */}
      {error && (
        <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}
      {uploadSuccess && (
        <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{uploadSuccess}</span>
        </div>
      )}

      {/* Workspace Setup Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-12">
          {/* Left Column: Repo + Team Roster */}
          <div className="min-w-0 space-y-5 sm:space-y-6 lg:col-span-6">
            {/* Project & Repo Card */}
            <section className="interactive-card rounded-xl border border-blue-100 bg-white p-4 shadow-sm sm:p-6">
              <div className="mb-4 flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0d2347] text-white shadow-sm">
                  <GitBranch className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[#0b1f3a]">
                    1. GitHub Repository & Workspace
                  </h2>
                  <p className="text-xs text-slate-500">
                    {repoUrl.trim()
                      ? 'Repository URL ready to fetch commits and pull requests'
                      : 'No repositories linked yet. Paste a repository URL below to start tracking.'}
                  </p>
                </div>
              </div>

              {!isGithubLinked && onOpenProfile && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
                  <span>GitHub account not connected yet. Link it in Profile to attribute your commits automatically.</span>
                  <button
                    type="button"
                    onClick={onOpenProfile}
                    className="shrink-0 font-semibold text-indigo-700 underline underline-offset-2 hover:text-indigo-900"
                  >
                    Connect GitHub
                  </button>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    GitHub Repository URL (or <code className="font-mono text-indigo-600">owner/repo</code>)
                  </label>
                  <input
                    type="text"
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                    placeholder="https://github.com/owner/repository"
                    className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Project Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={projectName}
                      onChange={(e) => setProjectName(e.target.value)}
                      placeholder="Auto-filled from repository"
                      className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Course / Team Cohort
                    </label>
                    <input
                      type="text"
                      value={courseCode}
                      onChange={(e) => setCourseCode(e.target.value)}
                      placeholder="e.g., Software Engineering"
                      className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setShowAdvancedRepo((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                  >
                    {showAdvancedRepo ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                    Optional: Private Repo Token & Custom Submission Deadline
                  </button>

                  {showAdvancedRepo && (
                    <div className="mt-3 space-y-3 rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5">
                      <div>
                        <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                          <KeyRound className="h-3.5 w-3.5 text-slate-400" />
                          GitHub Personal Access Token (Optional)
                        </label>
                        <input
                          type="password"
                          value={githubToken}
                          onChange={(e) => setGithubToken(e.target.value)}
                          placeholder="Personal access token for private repos"
                          className="w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Submission Deadline (leave blank to anchor to repo’s latest commit)
                        </label>
                        <input
                          type="datetime-local"
                          value={deadline}
                          onChange={(e) => setDeadline(e.target.value)}
                          className="w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Team Roster Card */}
            <section className="interactive-card rounded-xl border border-blue-100 bg-white p-4 shadow-sm sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0d2347] text-white shadow-sm">
                    <Users className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-[#0b1f3a]">
                      2. Team Members <span className="text-xs font-normal text-slate-500">(Optional)</span>
                    </h2>
                    <p className="text-xs text-slate-500">
                      Auto-discovered from GitHub & logs, or add members manually
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {userProfile?.fullName && (
                    <button
                      type="button"
                      onClick={() => {
                        const myHandle =
                          userProfile.github?.username || userProfile.githubUsername || '';
                        setMembers((prev) => [
                          ...prev,
                          {
                            id: `m-${Math.random().toString(36).slice(2, 7)}`,
                            name: userProfile.fullName,
                            handle: myHandle,
                            email: userProfile.email || '',
                          },
                        ]);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                    >
                      + Add My Profile
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setMembers((prev) => [...prev, EMPTY_MEMBER()])}
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Member
                  </button>
                </div>
              </div>

              {members.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-4 py-5 text-center text-xs text-slate-600">
                  <p className="font-medium text-slate-700">
                    No team members added yet.
                  </p>
                  <p className="mt-1 text-slate-500">
                    Connect a GitHub repository to auto-discover contributors, or click <strong>Add Member</strong> to add teammates manually.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {members.map((member, index) => (
                    <div
                      key={member.id}
                      className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200/80 bg-slate-50/60 p-3 sm:grid-cols-12 sm:items-center"
                    >
                      <div className="sm:col-span-5">
                        <input
                          type="text"
                          value={member.name}
                          onChange={(e) => updateMember(index, 'name', e.target.value)}
                          placeholder={`Member Name #${index + 1}`}
                          className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <input
                          type="text"
                          value={member.handle}
                          onChange={(e) => updateMember(index, 'handle', e.target.value)}
                          placeholder="github-handle"
                          className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <input
                          type="email"
                          value={member.email}
                          onChange={(e) => updateMember(index, 'email', e.target.value)}
                          placeholder="Email"
                          className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div className="flex justify-end sm:col-span-1">
                        <button
                          type="button"
                          onClick={() => removeMember(index)}
                          title="Remove member"
                          className="rounded-md p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Chat Logs + Doc Revisions + Optional Offline Commits */}
          <div className="min-w-0 space-y-5 sm:space-y-6 lg:col-span-6">
            {/* Chat Logs Card */}
            <section className="interactive-card rounded-xl border border-blue-100 bg-white p-4 shadow-sm sm:p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0d2347] text-white shadow-sm">
                    <MessageSquare className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-[#0b1f3a]">
                      3. Team Chat Logs <span className="text-xs font-normal text-slate-500">(Optional CSV / JSON)</span>
                    </h2>
                    <p className="text-xs text-slate-500">
                      Upload Slack, Discord, or Teams exports for blocker & communication analysis
                    </p>
                  </div>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100">
                  <Upload className="h-3.5 w-3.5 text-indigo-600" />
                  Upload File
                  <input
                    type="file"
                    accept=".csv,.json,.txt"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, setChatLogsText, 'Team Chat Logs')}
                  />
                </label>
              </div>

              <textarea
                rows={5}
                value={chatLogsText}
                onChange={(e) => setChatLogsText(e.target.value)}
                placeholder="Paste CSV (timestamp,sender,reply_to,message) or JSON chat export..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 p-3 font-mono text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </section>

            {/* Doc Revisions Card */}
            <section className="interactive-card rounded-xl border border-blue-100 bg-white p-4 shadow-sm sm:p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0d2347] text-white shadow-sm">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-[#0b1f3a]">
                      4. Document Revision Summaries <span className="text-xs font-normal text-slate-500">(Optional)</span>
                    </h2>
                    <p className="text-xs text-slate-500">
                      Upload Google Docs, Notion, or Markdown revision summaries
                    </p>
                  </div>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100">
                  <Upload className="h-3.5 w-3.5 text-indigo-600" />
                  Upload File
                  <input
                    type="file"
                    accept=".csv,.json,.txt,.md"
                    className="hidden"
                    onChange={(e) =>
                      handleFileUpload(e, setDocRevisionsText, 'Document Revisions')
                    }
                  />
                </label>
              </div>

              <textarea
                rows={4}
                value={docRevisionsText}
                onChange={(e) => setDocRevisionsText(e.target.value)}
                placeholder="Paste CSV (member,document,revisions,words_added,week,summary) or JSON..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 p-3 font-mono text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </section>

            {/* Optional Custom Commits Override */}
            <section className="interactive-card rounded-xl border border-blue-100 bg-white p-4 shadow-sm">
              <button
                type="button"
                onClick={() => setShowCommitsBox((v) => !v)}
                className="flex w-full items-center justify-between text-left"
              >
                <div className="flex items-center gap-2">
                  <GitCommitHorizontal className="h-4 w-4 text-indigo-600" />
                  <span className="text-xs font-semibold text-slate-800">
                    Optional: Upload Offline Commit Logs (CSV/JSON) instead of GitHub API
                  </span>
                </div>
                {showCommitsBox ? (
                  <ChevronUp className="h-4 w-4 text-slate-400" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                )}
              </button>

              {showCommitsBox && (
                <div className="mt-3 space-y-2">
                  <div className="flex justify-end">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                      <Upload className="h-3.5 w-3.5 text-indigo-600" />
                      Upload Commits CSV/JSON
                      <input
                        type="file"
                        accept=".csv,.json,.txt"
                        className="hidden"
                        onChange={(e) => handleFileUpload(e, setCommitsText, 'Commit Logs')}
                      />
                    </label>
                  </div>
                  <textarea
                    rows={4}
                    value={commitsText}
                    onChange={(e) => setCommitsText(e.target.value)}
                    placeholder="Paste CSV (timestamp,author,message,additions,deletions,files_changed) or JSON..."
                    className="w-full rounded-lg border border-slate-200 bg-slate-50/50 p-2.5 font-mono text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>
              )}
            </section>
          </div>
        </div>

        {/* Submit Bar */}
        <div className="interactive-card-dark flex flex-col items-center justify-between gap-4 rounded-xl border border-blue-900/50 bg-[#0a192f] px-6 py-4 text-white shadow-lg shadow-blue-950/15 sm:flex-row">
          <div className="text-xs text-blue-100/80">
            All metrics, charts, and reports are computed solely from real GitHub repository data or your uploaded logs.
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-[#0a192f] shadow-md transition hover:-translate-y-0.5 hover:bg-blue-50 active:scale-95 disabled:opacity-60 sm:w-auto"
          >
            <Sparkles className="h-4 w-4 text-blue-700" />
            {submitting ? 'Fetching & Analyzing Project...' : 'Analyze Project Contributions'}
          </button>
        </div>
      </form>
    </div>
  );
}
