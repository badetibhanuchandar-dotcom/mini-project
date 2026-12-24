/**
 * Peer-Interaction Network Analyzer
 * Combines directional PR review edges and chat reply/mention edges
 * into an interpretable collaboration graph summary.
 */

export function buildPeerNetwork({ memberMetrics, pullRequests, chatMessages }) {
  const edgeMap = new Map();

  function addInteraction(sourceId, targetId, type) {
    if (!sourceId || !targetId || sourceId === targetId) return;
    const key = [sourceId, targetId].sort().join('::');
    if (!edgeMap.has(key)) {
      edgeMap.set(key, {
        id: key,
        source: [sourceId, targetId].sort()[0],
        target: [sourceId, targetId].sort()[1],
        prReviews: 0,
        chatInteractions: 0,
        weight: 0,
      });
    }
    const edge = edgeMap.get(key);
    if (type === 'pr') {
      edge.prReviews += 1;
      edge.weight += 2;
    } else {
      edge.chatInteractions += 1;
      edge.weight += 1;
    }
  }

  pullRequests.forEach((pr) => {
    (pr.reviewerIds || []).forEach((revId) => {
      addInteraction(revId, pr.authorId, 'pr');
    });
  });

  chatMessages.forEach((msg) => {
    if (msg.replyToId) {
      addInteraction(msg.senderId, msg.replyToId, 'chat');
    }
    (msg.mentions || []).forEach((mentionId) => {
      addInteraction(msg.senderId, mentionId, 'chat');
    });
  });

  const edges = [...edgeMap.values()].sort((a, b) => b.weight - a.weight);

  const memberNameMap = Object.fromEntries(memberMetrics.map((m) => [m.id, m.name]));
  const enrichedEdges = edges.map((e) => ({
    ...e,
    sourceName: memberNameMap[e.source] || e.source,
    targetName: memberNameMap[e.target] || e.target,
  }));

  const nodes = memberMetrics.map((m) => {
    const connectedEdges = enrichedEdges.filter((e) => e.source === m.id || e.target === m.id);
    const totalWeight = connectedEdges.reduce((s, e) => s + e.weight, 0);
    return {
      id: m.id,
      name: m.name,
      shortName: m.name.split(' ')[0],
      handle: m.handle,
      roleBadge: m.roleBadge,
      weightedIndex: m.weightedIndex,
      connections: connectedEdges.length,
      interactionWeight: totalWeight,
    };
  });

  const maxPossibleEdges =
    memberMetrics.length >= 2 ? (memberMetrics.length * (memberMetrics.length - 1)) / 2 : 0;
  const density =
    maxPossibleEdges > 0 ? Math.round((enrichedEdges.length / maxPossibleEdges) * 100) : 0;
  const isolatedMembers = nodes.filter((n) => n.interactionWeight <= 2).map((n) => n.name);
  const topPair = enrichedEdges[0] || null;
  const totalInteractions = enrichedEdges.reduce((s, e) => s + e.prReviews + e.chatInteractions, 0);

  return {
    nodes,
    edges: enrichedEdges,
    summary: {
      density,
      totalInteractions,
      activePairs: enrichedEdges.length,
      maxPossiblePairs: maxPossibleEdges,
      isolatedMembers,
      topPair: topPair
        ? {
            pair: `${topPair.sourceName.split(' ')[0]} ↔ ${topPair.targetName.split(' ')[0]}`,
            prReviews: topPair.prReviews,
            chatInteractions: topPair.chatInteractions,
            weight: topPair.weight,
          }
        : null,
    },
  };
}
