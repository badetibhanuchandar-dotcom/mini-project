/**
 * AI Scoring Engine
 * Computes normalized pillar metrics (0-100), Weighted Contribution Index,
 * meaningful logic vs trivial formatting commit splits, weekly activity heatmap,
 * and objective role classification badges.
 */

export const DEFAULT_WEIGHTS = {
  codeImpact: 40,
  prReviews: 25,
  documentation: 15,
  communication: 20,
};

function clampScore(val) {
  return Math.max(0, Math.min(100, Math.round(val)));
}

function normalizeAgainstTeam(rawValues) {
  const maxVal = Math.max(...rawValues, 1);
  // Use a blend of top-performer scaling and realistic academic saturation cap
  return rawValues.map((v) => clampScore((v / maxVal) * 95));
}

export function normalizeWeights(weights = DEFAULT_WEIGHTS) {
  const raw = {
    codeImpact: Math.max(0, Number(weights.codeImpact ?? DEFAULT_WEIGHTS.codeImpact)),
    prReviews: Math.max(0, Number(weights.prReviews ?? DEFAULT_WEIGHTS.prReviews)),
    documentation: Math.max(0, Number(weights.documentation ?? DEFAULT_WEIGHTS.documentation)),
    communication: Math.max(0, Number(weights.communication ?? DEFAULT_WEIGHTS.communication)),
  };
  const sum = raw.codeImpact + raw.prReviews + raw.documentation + raw.communication;
  if (sum <= 0) return { ...DEFAULT_WEIGHTS };
  return {
    codeImpact: Math.round((raw.codeImpact / sum) * 100),
    prReviews: Math.round((raw.prReviews / sum) * 100),
    documentation: Math.round((raw.documentation / sum) * 100),
    communication: Math.round((raw.communication / sum) * 100),
  };
}

function classifyRole(memberMetric, isTopDoc, isTopCode, isTopCoord) {
  const { weightedIndex, breakdown, commitStats, weeksActive, preDeadlinePct } = memberMetric;

  if (weightedIndex < 25 || (preDeadlinePct >= 65 && weeksActive <= 3)) {
    return {
      label: 'At-Risk / Low Activity',
      tone: 'rose',
      rationale: 'Low sustained weekly velocity or late pre-deadline commit clustering',
    };
  }
  if (isTopCode && breakdown.codeImpact >= 75) {
    return {
      label: 'Core Architect',
      tone: 'indigo',
      rationale: 'Highest meaningful logic impact and core technical problem solving',
    };
  }
  if (isTopCoord && (breakdown.prReviews >= 70 || breakdown.communication >= 65)) {
    return {
      label: 'Coordinator',
      tone: 'emerald',
      rationale: 'Drives PR reviews, cross-team alignment, and milestone pacing',
    };
  }
  if (isTopDoc && breakdown.documentation >= 70) {
    return {
      label: 'Documentation Lead',
      tone: 'amber',
      rationale: 'Owns technical specifications, onboarding docs, and API references',
    };
  }
  if (commitStats.trivialRatio >= 0.6 && breakdown.codeImpact < 65) {
    return {
      label: 'Surface / Boilerplate Heavy',
      tone: 'orange',
      rationale: 'High commit frequency dominated by formatting/chore diffs over core logic',
    };
  }
  if (weightedIndex < 35) {
    return {
      label: 'At-Risk / Low Activity',
      tone: 'rose',
      rationale: 'Low overall weighted contribution across project pillars',
    };
  }
  return {
    label: 'Steady Contributor',
    tone: 'sky',
    rationale: 'Consistent multi-week engineering participation across modules',
  };
}

export function computeProjectScores({
  members = [],
  commits = [],
  pullRequests = [],
  chatMessages = [],
  docRevisions = [],
  weights = DEFAULT_WEIGHTS,
}) {
  const normalizedWeights = normalizeWeights(weights);
  if (!Array.isArray(members) || members.length === 0) {
    return {
      weights: normalizedWeights,
      teamSummary: {
        memberCount: 0,
        teamAvgIndex: 0,
        totalCommits: commits.length,
        meaningfulCommitRate: 0,
        totalPullRequests: pullRequests.length,
        totalChatMessages: chatMessages.length,
        atRiskCount: 0,
      },
      members: [],
      commitComparison: [],
      weeklyHeatmap: [],
    };
  }
  const weightSum =
    normalizedWeights.codeImpact +
    normalizedWeights.prReviews +
    normalizedWeights.documentation +
    normalizedWeights.communication;

  // Gather raw pillar metrics per member
  const rawPerMember = members.map((member) => {
    const mCommits = commits.filter((c) => c.memberId === member.id);
    const meaningfulCommits = mCommits.filter((c) => !c.isTrivial);
    const trivialCommits = mCommits.filter((c) => c.isTrivial);

    const meaningfulLines = meaningfulCommits.reduce((s, c) => s + c.additions + Math.round(c.deletions * 0.4), 0);
    const trivialLines = trivialCommits.reduce((s, c) => s + c.additions + c.deletions, 0);

    // Pre-deadline commit dump detection (within 24h of deadline)
    const preDeadlineCommits = mCommits.filter((c) => c.hoursBeforeDeadline <= 24 && c.hoursBeforeDeadline >= -12);
    const preDeadlinePct = mCommits.length > 0 ? Math.round((preDeadlineCommits.length / mCommits.length) * 100) : 0;

    // Code Impact raw formula: rewards logic commits and meaningful lines, lightly credits trivial cleanup
    const rawCodeImpact = meaningfulCommits.length * 14 + Math.sqrt(meaningfulLines) * 2.5 + trivialCommits.length * 2.5;

    // PR Reviews raw formula: reviews given + PR comment depth + authored PRs reviewed by team
    const reviewsGiven = pullRequests.filter((pr) => pr.reviewerIds.includes(member.id) && pr.authorId !== member.id);
    const prsAuthored = pullRequests.filter((pr) => pr.authorId === member.id);
    const rawPrReviews =
      reviewsGiven.length * 18 +
      reviewsGiven.reduce((s, pr) => s + pr.commentsCount * 2.5, 0) +
      prsAuthored.length * 7;

    // Documentation raw formula
    const mDocs = docRevisions.filter((d) => d.memberId === member.id);
    const totalRevisions = mDocs.reduce((s, d) => s + d.revisions, 0);
    const totalWordsAdded = mDocs.reduce((s, d) => s + d.wordsAdded, 0);
    const rawDocumentation = totalRevisions * 8 + Math.sqrt(totalWordsAdded) * 2.6;

    // Communication raw formula: messages, blocker resolutions, replies to peers
    const mChats = chatMessages.filter((c) => c.senderId === member.id);
    const blockersResolved = mChats.filter((c) => c.isBlockerResolution).length;
    const repliesGiven = mChats.filter((c) => c.replyToId && c.replyToId !== member.id).length;
    const activeWeeksSet = new Set([
      ...mCommits.map((c) => c.week),
      ...mChats.map((c) => c.week),
      ...mDocs.map((d) => d.week),
    ]);
    const rawCommunication =
      mChats.length * 9 + blockersResolved * 14 + repliesGiven * 8 + activeWeeksSet.size * 6;

    // Weekly breakdown (W1..W8)
    const weeks = Array.from({ length: 8 }, (_, i) => {
      const w = i + 1;
      const wCommits = mCommits.filter((c) => c.week === w);
      const wChats = mChats.filter((c) => c.week === w);
      const wDocs = mDocs.filter((d) => d.week === w);
      const wReviews = reviewsGiven.filter((pr) => pr.week === w);
      const wPreDeadline = wCommits.filter((c) => c.hoursBeforeDeadline <= 24).length;
      const totalEvents = wCommits.length * 2 + wChats.length + wDocs.length * 2 + wReviews.length * 2;
      return {
        week: `W${w}`,
        weekNum: w,
        commits: wCommits.length,
        logicCommits: wCommits.filter((c) => !c.isTrivial).length,
        trivialCommits: wCommits.filter((c) => c.isTrivial).length,
        chats: wChats.length,
        docs: wDocs.length,
        reviews: wReviews.length,
        totalEvents,
        isCommitDump: wPreDeadline >= 3 && mCommits.length > 0 && wPreDeadline / mCommits.length >= 0.5,
      };
    });

    return {
      member,
      rawCodeImpact,
      rawPrReviews,
      rawDocumentation,
      rawCommunication,
      commitStats: {
        totalCommits: mCommits.length,
        meaningfulCommits: meaningfulCommits.length,
        trivialCommits: trivialCommits.length,
        meaningfulLines,
        trivialLines,
        trivialRatio: mCommits.length > 0 ? Number((trivialCommits.length / mCommits.length).toFixed(2)) : 0,
      },
      prStats: {
        prsAuthored: prsAuthored.length,
        reviewsGiven: reviewsGiven.length,
      },
      docStats: {
        documentsTouched: mDocs.length,
        totalRevisions,
        totalWordsAdded,
      },
      chatStats: {
        totalMessages: mChats.length,
        blockersResolved,
        repliesGiven,
      },
      weeksActive: activeWeeksSet.size,
      preDeadlinePct,
      weeks,
    };
  });

  const codeNorm = normalizeAgainstTeam(rawPerMember.map((r) => r.rawCodeImpact));
  const prNorm = normalizeAgainstTeam(rawPerMember.map((r) => r.rawPrReviews));
  const docNorm = normalizeAgainstTeam(rawPerMember.map((r) => r.rawDocumentation));
  const commNorm = normalizeAgainstTeam(rawPerMember.map((r) => r.rawCommunication));

  const maxCodeIdx = codeNorm.indexOf(Math.max(...codeNorm));
  const maxDocIdx = docNorm.indexOf(Math.max(...docNorm));
  const coordScores = prNorm.map((p, idx) =>
    idx === maxCodeIdx ? -1 : p * 0.6 + commNorm[idx] * 0.4
  );
  const maxCoordIdx = coordScores.indexOf(Math.max(...coordScores));

  const memberMetrics = rawPerMember.map((r, idx) => {
    const breakdown = {
      codeImpact: codeNorm[idx],
      prReviews: prNorm[idx],
      documentation: docNorm[idx],
      communication: commNorm[idx],
    };

    const weightedIndex = weightSum > 0
      ? clampScore(
          (breakdown.codeImpact * normalizedWeights.codeImpact +
            breakdown.prReviews * normalizedWeights.prReviews +
            breakdown.documentation * normalizedWeights.documentation +
            breakdown.communication * normalizedWeights.communication) /
            weightSum
        )
      : 0;

    const draftMetric = {
      id: r.member.id,
      name: r.member.name,
      handle: r.member.handle,
      email: r.member.email || '',
      weightedIndex,
      breakdown,
      commitStats: r.commitStats,
      prStats: r.prStats,
      docStats: r.docStats,
      chatStats: r.chatStats,
      weeksActive: r.weeksActive,
      preDeadlinePct: r.preDeadlinePct,
      weeks: r.weeks,
    };

    draftMetric.roleBadge = classifyRole(
      draftMetric,
      idx === maxDocIdx,
      idx === maxCodeIdx,
      idx === maxCoordIdx && idx !== maxCodeIdx
    );

    return draftMetric;
  });

  // Sort scorecards descending by Weighted Contribution Index
  const sortedMembers = [...memberMetrics].sort((a, b) => b.weightedIndex - a.weightedIndex);

  // Stacked Bar Chart Data
  const commitComparison = sortedMembers.map((m) => ({
    memberId: m.id,
    name: m.name.split(' ')[0],
    fullName: m.name,
    handle: `@${m.handle}`,
    meaningfulCommits: m.commitStats.meaningfulCommits,
    trivialCommits: m.commitStats.trivialCommits,
    meaningfulLines: m.commitStats.meaningfulLines,
    trivialLines: m.commitStats.trivialLines,
    trivialPct: Math.round(m.commitStats.trivialRatio * 100),
  }));

  // Heatmap intensity normalization (0..4)
  const maxWeekEvents = Math.max(
    ...sortedMembers.flatMap((m) => m.weeks.map((w) => w.totalEvents)),
    1
  );

  const weeklyHeatmap = sortedMembers.map((m) => ({
    memberId: m.id,
    name: m.name,
    handle: m.handle,
    preDeadlinePct: m.preDeadlinePct,
    weeks: m.weeks.map((w) => ({
      ...w,
      intensity:
        w.totalEvents === 0
          ? 0
          : Math.min(4, Math.ceil((w.totalEvents / maxWeekEvents) * 4)),
    })),
  }));

  const teamAvgIndex = Math.round(
    sortedMembers.reduce((s, m) => s + m.weightedIndex, 0) / Math.max(1, sortedMembers.length)
  );

  return {
    weights: normalizedWeights,
    teamSummary: {
      memberCount: sortedMembers.length,
      teamAvgIndex,
      totalCommits: commits.length,
      meaningfulCommitRate:
        commits.length > 0
          ? Math.round((commits.filter((c) => !c.isTrivial).length / commits.length) * 100)
          : 0,
      totalPullRequests: pullRequests.length,
      totalChatMessages: chatMessages.length,
      atRiskCount: sortedMembers.filter((m) => m.roleBadge.label === 'At-Risk / Low Activity').length,
    },
    members: sortedMembers,
    commitComparison,
    weeklyHeatmap,
  };
}
