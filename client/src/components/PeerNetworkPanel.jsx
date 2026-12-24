import React, { useState } from 'react';
import { Network, ArrowLeftRight, AlertCircle } from 'lucide-react';

export default function PeerNetworkPanel({ network }) {
  const [hoveredNodeId, setHoveredNodeId] = useState(null);
  const { nodes = [], edges = [], summary = {} } = network || {};

  // Arrange nodes neatly around a circle in a 360x260 SVG canvas
  const width = 360;
  const height = 250;
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(width, height) * 0.34;

  const positionedNodes = nodes.map((node, idx) => {
    const angle = (idx / Math.max(1, nodes.length)) * Math.PI * 2 - Math.PI / 2;
    return {
      ...node,
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
    };
  });

  const nodeById = Object.fromEntries(positionedNodes.map((n) => [n.id, n]));
  const maxEdgeWeight = Math.max(...edges.map((e) => e.weight), 1);

  return (
    <div className="interactive-card rounded-xl border border-blue-100 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Network className="h-4 w-4 text-blue-700" />
            <h3 className="text-base font-bold text-[#0b1f3a]">
              Peer-Interaction Network Summary
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Collaboration strength combining PR code reviews and chat replies/mentions
          </p>
        </div>
        <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 border border-indigo-100">
          Network Density: {summary.density ?? 0}%
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-center">
        {/* Interactive SVG Graph */}
        <div className="flex items-center justify-center rounded-xl border border-slate-100 bg-slate-50/70 p-2 lg:col-span-6">
          {positionedNodes.length === 0 ? (
            <div className="flex h-60 w-full items-center justify-center px-4 text-center text-xs text-slate-500">
              No team members added yet.
            </div>
          ) : (
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="aspect-[360/250] h-auto w-full max-w-[380px]"
              aria-label="Peer interaction network graph"
            >
            {/* Edges */}
            {edges.map((edge) => {
              const s = nodeById[edge.source];
              const t = nodeById[edge.target];
              if (!s || !t) return null;
              const isHighlighted =
                !hoveredNodeId ||
                edge.source === hoveredNodeId ||
                edge.target === hoveredNodeId;
              const strokeWidth = 1.5 + (edge.weight / maxEdgeWeight) * 4.5;
              return (
                <line
                  key={edge.id}
                  x1={s.x}
                  y1={s.y}
                  x2={t.x}
                  y2={t.y}
                  stroke={isHighlighted ? '#4f46e5' : '#cbd5e1'}
                  strokeOpacity={isHighlighted ? 0.65 : 0.25}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                />
              );
            })}

            {/* Nodes */}
            {positionedNodes.map((node) => {
              const isAtRisk = node.roleBadge?.label === 'At-Risk / Low Activity';
              const isHighlighted = !hoveredNodeId || hoveredNodeId === node.id;
              const nodeRadius = 17 + Math.min(8, Math.round(node.interactionWeight / 4));

              return (
                <g
                  key={node.id}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredNodeId(node.id)}
                  onMouseLeave={() => setHoveredNodeId(null)}
                  opacity={isHighlighted ? 1 : 0.45}
                >
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={nodeRadius}
                    fill={isAtRisk ? '#fff1f2' : '#eef2ff'}
                    stroke={isAtRisk ? '#e11d48' : '#4f46e5'}
                    strokeWidth={hoveredNodeId === node.id ? 3 : 2}
                  />
                  <text
                    x={node.x}
                    y={node.y + 4}
                    textAnchor="middle"
                    className="fill-slate-900 text-[10px] font-bold select-none"
                  >
                    {node.shortName}
                  </text>
                  <text
                    x={node.x}
                    y={node.y + nodeRadius + 12}
                    textAnchor="middle"
                    className="fill-slate-500 text-[9px] font-medium select-none"
                  >
                    {node.interactionWeight} pts
                  </text>
                </g>
              );
            })}
            </svg>
          )}
        </div>

        {/* Metrics & Top Interaction Pairs */}
        <div className="space-y-4 lg:col-span-6">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-slate-200/80 bg-slate-50 p-3">
              <div className="text-[11px] font-medium text-slate-500">
                Total Peer Interactions
              </div>
              <div className="mt-0.5 text-xl font-bold text-slate-900">
                {summary.totalInteractions ?? 0}
              </div>
              <div className="text-[11px] text-slate-500">
                {summary.activePairs ?? 0}/{summary.maxPossiblePairs ?? 0} active pairs
              </div>
            </div>
            <div className="rounded-lg border border-slate-200/80 bg-slate-50 p-3">
              <div className="text-[11px] font-medium text-slate-500">
                Strongest Collaboration
              </div>
              <div className="mt-0.5 truncate text-sm font-bold text-indigo-700">
                {summary.topPair ? summary.topPair.pair : 'N/A'}
              </div>
              <div className="text-[11px] text-slate-500">
                {summary.topPair
                  ? `${summary.topPair.prReviews} PR reviews • ${summary.topPair.chatInteractions} chats`
                  : 'No peer edges'}
              </div>
            </div>
          </div>

          {/* Top Edges List */}
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <ArrowLeftRight className="h-3.5 w-3.5 text-indigo-600" />
              Top Interaction Pathways
            </div>
            <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
              {edges.slice(0, 5).map((e) => (
                <div
                  key={e.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-1.5 text-xs"
                >
                  <span className="font-medium text-slate-800">
                    {e.sourceName.split(' ')[0]} ↔ {e.targetName.split(' ')[0]}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {e.prReviews} PRs • {e.chatInteractions} chat replies
                  </span>
                </div>
              ))}
              {edges.length === 0 && (
                <div className="text-xs text-slate-400">
                  No direct PR review or chat reply links detected yet.
                </div>
              )}
            </div>
          </div>

          {summary.isolatedMembers?.length > 0 && (
            <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>
                <strong>Low Collaboration Alert:</strong>{' '}
                {summary.isolatedMembers.join(', ')} had minimal peer review/chat interaction.
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
