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
  Database,
  ArrowRight,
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

export default function SetupPage({ onProjectAnalyzed, onLoadSample, loadingSample }) {
  const [projectName, setProjectName] = useState('');
  const [courseCode, setCourseCode] = useState('Software Engineering');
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
  const [prefilling, setPrefilling] = useState(false);
  const [error, setError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');

  async function handlePrefillForm() {
    setPrefilling(true);
    setError('');
    try {
      const sample = await api.getSampleInput();
      setProjectName(sample.projectName);
      setCourseCode(sample.courseCode);
      setRepoUrl(sample.repoUrl);
      setDeadline(sample.deadline.slice(0, 16));
      setMembers(sample.members);
      setChatLogsText(sample.chatLogsText);
      setDocRevisionsText(sample.docRevisionsText);
      setUploadSuccess('Sample raw inputs loaded into the form for editing.');
    } catch (err) {
      setError(err.message);
    } finally {
      setPrefilling(false);
    }
  }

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
      setError('Enter any GitHub Repository URL or paste chat/commit/document logs to analyze.');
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
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Hero Banner */}
      <div className="mb-8 overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-br from-white via-indigo-50/40 to-slate-50 p-6 shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" />
              Live Repository & Arbitrary Team Analyzer
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Analyze Any GitHub Repository, Team Roster, or Chat Export
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
              Paste any public GitHub URL (or private repo with a token) to automatically discover real contributors, inspect commit diff quality, map PR code reviews, and combine team chat & doc revision logs into objective evaluations.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row lg:flex-col lg:items-stretch">
            <button
              type="button"
              onClick={onLoadSample}
              disabled={loadingSample}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-xs font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50 disabled:opacity-60"
            >
              <Database className="h-3.5 w-3.5" />
              {loadingSample ? 'Loading Demo...' : 'Load Sample Project Data (Demo)'}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handlePrefillForm}
              disabled={prefilling}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
            >
              {prefilling ? 'Filling...' : 'Prefill Sample Inputs in Form'}
            </button>
          </div>
        </div>

        {/* 3 Value Pillars */}
        <div className="mt-6 grid grid-cols-1 gap-3 border-t border-slate-200/70 pt-5 sm:grid-cols-3">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
            <p className="text-xs text-slate-600">
              <span className="font-semibold text-slate-800">Zero Predefined Users Required:</span> Leave team members blank to auto-discover contributors directly from GitHub commits, PRs, or chat senders.
            </p>
          </div>
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
            <p className="text-xs text-slate-600">
              <span className="font-semibold text-slate-800">Real Commit Diff Inspection:</span> Evaluates commit stats & changed files to separate logic commits from formatting or lockfile churn.
            </p>
          </div>
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
            <p className="text-xs text-slate-600">
              <span className="font-semibold text-slate-800">Editable Peer Reports:</span> Generates evidence-cited grading narratives ready for instructor review & export.
            </p>
          </div>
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
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Repo + Optional Team Roster */}
          <div className="space-y-6 lg:col-span-6">
            {/* Project & Repo Card */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <GitBranch className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    1. GitHub Repository & Workspace
                  </h2>
                  <p className="text-xs text-slate-500">
                    Fetches live commits, diff stats, PRs, and code reviews from GitHub
                  </p>
                </div>
              </div>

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
                      placeholder="Auto-filled from repo name"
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
                      placeholder="Software Engineering"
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
                          placeholder="ghp_... (only needed for private repos or higher rate limits)"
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

            {/* Optional Team Roster Card */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <Users className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      2. Team Members <span className="text-xs font-normal text-slate-500">(Optional)</span>
                    </h2>
                    <p className="text-xs text-slate-500">
                      Leave empty to auto-discover real contributors from GitHub & chat logs
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMembers((prev) => [...prev, EMPTY_MEMBER()])}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Member
                </button>
              </div>

              {members.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-4 py-5 text-center text-xs text-slate-600">
                  <p className="font-medium text-slate-700">
                    Auto-Discovery Mode Active
                  </p>
                  <p className="mt-1 text-slate-500">
                    Real contributors will be automatically detected from the GitHub repository, chat logs, and document revisions—or click <strong>Add Member</strong> to map specific student names and handles manually.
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
                          placeholder={`Name #${index + 1}`}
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

          {/* Right Column: Chat Logs + Doc Revisions + Optional Raw Commits */}
          <div className="space-y-6 lg:col-span-6">
            {/* Chat Logs Card */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <MessageSquare className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      3. Team Chat Logs <span className="text-xs font-normal text-slate-500">(CSV / JSON / Text)</span>
                    </h2>
                    <p className="text-xs text-slate-500">
                      Optional Slack, Discord, or Teams logs for blocker-resolution & communication scoring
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
                placeholder={`timestamp,sender,reply_to,message\n2026-10-09T11:48:00Z,alice,bob,Resolved blocker: fixed CORS middleware`}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 p-3 font-mono text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </section>

            {/* Doc Revisions Card */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      4. Document Revision Summaries <span className="text-xs font-normal text-slate-500">(Optional)</span>
                    </h2>
                    <p className="text-xs text-slate-500">
                      Google Docs, Notion, or Markdown revision history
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
                placeholder={`member,document,revisions,words_added,week,summary\nalice,docs/architecture.md,12,1100,2,Authored API contract & DB schema`}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 p-3 font-mono text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </section>

            {/* Optional Custom Commits Override */}
            <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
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
                    placeholder={`timestamp,author,message,additions,deletions,files_changed\n2026-10-12T14:20:00Z,alice,feat: auth middleware,140,12,3`}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50/50 p-2.5 font-mono text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>
              )}
            </section>
          </div>
        </div>

        {/* Submit Bar */}
        <div className="flex flex-col items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-6 py-4 shadow-sm sm:flex-row">
          <div className="text-xs text-slate-500">
            Works live with any public GitHub repository (or private repo + token), or from uploaded CSV/JSON team logs—with zero hardcoded users.
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60 sm:w-auto"
          >
            <Sparkles className="h-4 w-4" />
            {submitting ? 'Fetching & Analyzing Project...' : 'Analyze Project Contributions'}
          </button>
        </div>
      </form>
    </div>
  );
}
