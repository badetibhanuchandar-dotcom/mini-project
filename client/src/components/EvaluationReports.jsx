import React, { useEffect, useState } from 'react';
import {
  FileEdit,
  Save,
  Download,
  Printer,
  CheckCircle2,
  Plus,
  X,
} from 'lucide-react';

const GRADE_OPTIONS = [
  'A (Exemplary Contribution)',
  'A- (Strong & Reliable)',
  'B+ (Solid Team Member)',
  'B- / C+ (Unbalanced / Boilerplate Heavy)',
  'D / At-Risk (Instructor Intervention)',
];

export default function EvaluationReports({
  projectName,
  reports = [],
  selectedMemberId,
  onSelectMember,
  onSaveReport,
}) {
  const activeReport =
    reports.find((r) => r.memberId === selectedMemberId) || reports[0] || null;

  const [draft, setDraft] = useState(activeReport);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState('');

  useEffect(() => {
    if (activeReport) {
      setDraft({
        ...activeReport,
        strengths: [...(activeReport.strengths || [])],
        areasForImprovement: [...(activeReport.areasForImprovement || [])],
      });
      setSavedBanner('');
    }
  }, [activeReport?.memberId, activeReport?.updatedAt]);

  if (!draft) {
    return (
      <section
        id="evaluation-reports-section"
        className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-sm"
      >
        <FileEdit className="mx-auto h-6 w-6 text-slate-400" />
        <h2 className="mt-2 text-base font-bold text-slate-900">
          Objective Peer-Evaluation Reports
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          No evaluation reports generated yet. Analyze a repository with team members to draft reports.
        </p>
      </section>
    );
  }

  function updateListItem(field, index, value) {
    setDraft((prev) => ({
      ...prev,
      [field]: prev[field].map((item, i) => (i === index ? value : item)),
    }));
  }

  function addListItem(field) {
    setDraft((prev) => ({
      ...prev,
      [field]: [...prev[field], ''],
    }));
  }

  function removeListItem(field, index) {
    setDraft((prev) => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index),
    }));
  }

  async function handleSave() {
    setSaving(true);
    setSavedBanner('');
    try {
      await onSaveReport(draft.memberId, {
        suggestedGradeBand: draft.suggestedGradeBand,
        executiveSummary: draft.executiveSummary,
        strengths: draft.strengths.filter((s) => s.trim()),
        areasForImprovement: draft.areasForImprovement.filter((s) => s.trim()),
        instructorNotes: draft.instructorNotes,
      });
      setSavedBanner(`Saved evaluation report for ${draft.name}.`);
    } finally {
      setSaving(false);
    }
  }

  function handleExportMarkdown() {
    const lines = [
      `# Peer Evaluation Report — ${projectName}`,
      `Generated: ${new Date().toLocaleDateString()}`,
      '',
      ...reports.flatMap((r) => [
        `## ${r.name} (@${r.handle}) — ${r.weightedIndex}% (${r.roleBadge})`,
        `**Suggested Grade Band:** ${r.suggestedGradeBand}`,
        '',
        r.executiveSummary,
        '',
        '### Key Strengths',
        ...(r.strengths || []).map((s) => `- ${s}`),
        '',
        '### Areas for Improvement',
        ...(r.areasForImprovement || []).map((a) => `- ${a}`),
        ...(r.instructorNotes ? ['', `**Instructor Notes:** ${r.instructorNotes}`] : []),
        '',
        '---',
        '',
      ]),
    ];

    const safeProjectName = projectName || 'project';
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeProjectName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-evaluations.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section
      id="evaluation-reports-section"
      className="interactive-card rounded-xl border border-blue-100 bg-white p-6 shadow-sm"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <FileEdit className="h-5 w-5 text-blue-700" />
            <h2 className="text-lg font-bold text-[#0b1f3a]">
              Objective Peer-Evaluation Reports (Editable)
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Review AI-drafted grading narratives, refine evidence points, and export for university LMS or sprint retrospectives
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportMarkdown}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <Download className="h-3.5 w-3.5 text-indigo-600" />
            Export All (.md)
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <Printer className="h-3.5 w-3.5 text-slate-600" />
            Print / PDF
          </button>
        </div>
      </div>

      {/* Member Tabs */}
      <div className="no-print mb-5 flex flex-wrap gap-2">
        {reports.map((r) => {
          const active = r.memberId === draft.memberId;
          return (
            <button
              key={r.memberId}
              type="button"
              onClick={() => onSelectMember(r.memberId)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                active
                  ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span>{r.name}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  active ? 'bg-indigo-500 text-white' : 'bg-white text-slate-700'
                }`}
              >
                {r.weightedIndex}%
              </span>
              {r.isEdited && (
                <span
                  className={`text-[10px] ${
                    active ? 'text-indigo-100' : 'text-emerald-600'
                  }`}
                >
                  (Edited)
                </span>
              )}
            </button>
          );
        })}
      </div>

      {savedBanner && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span>{savedBanner}</span>
        </div>
      )}

      {/* Editable Report Form */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Student & Role Classification
              </label>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800">
                {draft.name} (@{draft.handle}) • {draft.roleBadge}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Suggested Grade / Performance Band
              </label>
              <select
                value={draft.suggestedGradeBand}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, suggestedGradeBand: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {GRADE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              AI-Generated Executive Evaluation Summary
            </label>
            <textarea
              rows={4}
              value={draft.executiveSummary}
              onChange={(e) =>
                setDraft((p) => ({ ...p, executiveSummary: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-200 bg-slate-50/40 p-3 text-xs leading-relaxed text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Instructor Notes / Calibration Comments
            </label>
            <textarea
              rows={3}
              value={draft.instructorNotes}
              onChange={(e) =>
                setDraft((p) => ({ ...p, instructorNotes: e.target.value }))
              }
              placeholder="Add oral defense observations, midterm check-in context, or grade adjustment rationale..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50/40 p-3 text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        {/* Strengths & Areas for Improvement */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-900">
                Verified Strengths
              </span>
              <button
                type="button"
                onClick={() => addListItem('strengths')}
                className="no-print inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-900"
              >
                <Plus className="h-3 w-3" /> Add
              </button>
            </div>
            <div className="space-y-2">
              {draft.strengths.map((item, idx) => (
                <div key={idx} className="flex items-start gap-1.5">
                  <input
                    type="text"
                    value={item}
                    onChange={(e) => updateListItem('strengths', idx, e.target.value)}
                    className="w-full rounded-md border border-emerald-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => removeListItem('strengths', idx)}
                    className="no-print mt-1 text-slate-400 hover:text-rose-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold text-amber-900">
                Areas for Improvement / Coaching
              </span>
              <button
                type="button"
                onClick={() => addListItem('areasForImprovement')}
                className="no-print inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 hover:text-amber-950"
              >
                <Plus className="h-3 w-3" /> Add
              </button>
            </div>
            <div className="space-y-2">
              {draft.areasForImprovement.map((item, idx) => (
                <div key={idx} className="flex items-start gap-1.5">
                  <input
                    type="text"
                    value={item}
                    onChange={(e) =>
                      updateListItem('areasForImprovement', idx, e.target.value)
                    }
                    className="w-full rounded-md border border-amber-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => removeListItem('areasForImprovement', idx)}
                    className="no-print mt-1 text-slate-400 hover:text-rose-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="no-print flex justify-end pt-1">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Evaluation Edits'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
