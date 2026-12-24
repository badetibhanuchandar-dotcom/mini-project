import React, { useState } from 'react';
import {
  Sparkles,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Info,
  Code,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

const SEVERITY_CONFIG = {
  critical: {
    container: 'border-rose-200 bg-rose-50/70',
    badge: 'bg-rose-100 text-rose-800',
    iconColor: 'text-rose-600',
    Icon: AlertOctagon,
  },
  warning: {
    container: 'border-amber-200 bg-amber-50/70',
    badge: 'bg-amber-100 text-amber-800',
    iconColor: 'text-amber-600',
    Icon: AlertTriangle,
  },
  positive: {
    container: 'border-emerald-200 bg-emerald-50/70',
    badge: 'bg-emerald-100 text-emerald-800',
    iconColor: 'text-emerald-600',
    Icon: CheckCircle2,
  },
  info: {
    container: 'border-indigo-200 bg-indigo-50/60',
    badge: 'bg-indigo-100 text-indigo-800',
    iconColor: 'text-indigo-600',
    Icon: Info,
  },
};

export default function AiInsightsFeed({ anomalies = [], promptPayload }) {
  const [showPrompt, setShowPrompt] = useState(false);
  const safeAnomalies = Array.isArray(anomalies) ? anomalies : [];

  return (
    <div className="interactive-card flex h-full flex-col rounded-xl border border-blue-100 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-blue-700" />
            <h3 className="text-base font-bold text-[#0b1f3a]">
              AI Insights & Anomaly Feed
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Behavioral signals flagged by structured LLM evaluation telemetry
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowPrompt((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
        >
          <Code className="h-3.5 w-3.5 text-indigo-600" />
          LLM Prompt Schema
          {showPrompt ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {showPrompt && promptPayload && (
        <div className="mb-4 rounded-xl border border-slate-200 bg-slate-900 p-4 text-xs text-slate-100">
          <div className="mb-2 flex items-center justify-between border-b border-slate-700 pb-2">
            <span className="font-semibold text-indigo-300">
              {promptPayload.modelTarget}
            </span>
            <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-300">
              JSON Telemetry + System Rubric
            </span>
          </div>
          <div className="mb-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              System Prompt
            </div>
            <p className="mt-1 leading-relaxed text-slate-300">
              {promptPayload.systemPrompt}
            </p>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Structured Telemetry Input
            </div>
            <pre className="mt-1 max-h-48 overflow-auto rounded-lg bg-slate-950 p-2.5 font-mono text-[11px] text-emerald-300">
              {JSON.stringify(promptPayload.telemetryPayload, null, 2)}
            </pre>
          </div>
        </div>
      )}

      <div className="space-y-3 overflow-y-auto pr-0.5">
        {safeAnomalies.map((item) => {
          const cfg = SEVERITY_CONFIG[item.severity] || SEVERITY_CONFIG.info;
          const Icon = cfg.Icon;
          return (
            <div
              key={item.id}
              className={`rounded-xl border p-3.5 transition ${cfg.container}`}
            >
              <div className="flex items-start gap-3">
                <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${cfg.iconColor}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                      {item.category}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${cfg.badge}`}
                    >
                      {item.metricTag}
                    </span>
                  </div>
                  <h4 className="mt-1 text-sm font-semibold text-slate-900">
                    {item.title}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {item.detail}
                  </p>
                </div>
              </div>
            </div>
          );
        })}

        {safeAnomalies.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
            No anomalies surfaced yet. Insights appear once repository commits, PR reviews, or chat logs are analyzed.
          </div>
        )}
      </div>
    </div>
  );
}
