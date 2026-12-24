/**
 * Anomaly & Behavioral Insight Detector
 * Identifies last-minute commit dumping, critical blocker resolution,
 * boilerplate inflation, PR review bottlenecks, and multi-week ghosting.
 */

export function detectAnomalies({ memberMetrics, commits, pullRequests, chatMessages }) {
  const insights = [];

  memberMetrics.forEach((m) => {
    const mCommits = commits.filter((c) => c.memberId === m.id);
    const mChats = chatMessages.filter((c) => c.senderId === m.id);

    // 1. Critical Blocker Resolutions
    const resolvedMsgs = mChats.filter((c) => c.isBlockerResolution);
    if (resolvedMsgs.length >= 2) {
      insights.push({
        id: `insight-blocker-${m.id}`,
        severity: 'positive',
        category: 'Technical Leadership',
        memberId: m.id,
        memberName: m.name,
        title: `${m.name} resolved ${resolvedMsgs.length} critical blockers in chat`,
        detail: `Proactively unblocked teammates across Weeks ${[...new Set(resolvedMsgs.map((r) => r.week))].join(', ')} with root-cause fixes.`,
        metricTag: `${resolvedMsgs.length} blockers unblocked`,
      });
    }

    // 2. Last-minute commit dumping
    const dumpCommits = mCommits.filter((c) => c.hoursBeforeDeadline <= 6 && c.hoursBeforeDeadline >= -12);
    const dayDumpCommits = mCommits.filter((c) => c.hoursBeforeDeadline <= 24 && c.hoursBeforeDeadline >= -12);

    if (mCommits.length >= 3 && dumpCommits.length / mCommits.length >= 0.5) {
      const pct = Math.round((dumpCommits.length / mCommits.length) * 100);
      const minHours = Math.max(1, Math.round(Math.max(...dumpCommits.map((c) => c.hoursBeforeDeadline))));
      insights.push({
        id: `insight-dump-${m.id}`,
        severity: 'critical',
        category: 'Commit Dumping Anomaly',
        memberId: m.id,
        memberName: m.name,
        title: `${m.name} made ${pct}% of their commits ~${minHours} hours before the deadline`,
        detail: `${dumpCommits.length} of ${mCommits.length} total commits were pushed right before submission after minimal activity in Weeks 1–7 (${m.weeksActive}/8 active weeks).`,
        metricTag: `${pct}% pre-deadline spike`,
      });
    } else if (mCommits.length >= 3 && dayDumpCommits.length / mCommits.length >= 0.55) {
      const pct = Math.round((dayDumpCommits.length / mCommits.length) * 100);
      insights.push({
        id: `insight-dump-24h-${m.id}`,
        severity: 'warning',
        category: 'Late Activity Surge',
        memberId: m.id,
        memberName: m.name,
        title: `${m.name} clustered ${pct}% of commits in the final 24 hours`,
        detail: `High late-stage commit burst suggests delayed integration risk for peers.`,
        metricTag: `${pct}% in final 24h`,
      });
    }

    // 3. Boilerplate / Trivial formatting inflation
    if (m.commitStats.totalCommits >= 5 && m.commitStats.trivialRatio >= 0.6) {
      const pct = Math.round(m.commitStats.trivialRatio * 100);
      insights.push({
        id: `insight-trivial-${m.id}`,
        severity: 'warning',
        category: 'Commit Quality Signal',
        memberId: m.id,
        memberName: m.name,
        title: `${m.name}: ${pct}% of commits are formatting, lint, or boilerplate changes`,
        detail: `Only ${m.commitStats.meaningfulCommits} of ${m.commitStats.totalCommits} commits contain substantive feature or bugfix logic (${m.commitStats.meaningfulLines} logic lines).`,
        metricTag: `${m.commitStats.meaningfulCommits}/${m.commitStats.totalCommits} logic commits`,
      });
    }

    // 4. Multi-week inactivity gap
    const zeroWeeks = m.weeks.filter((w) => w.totalEvents === 0).length;
    if (zeroWeeks >= 4) {
      insights.push({
        id: `insight-gap-${m.id}`,
        severity: 'critical',
        category: 'Engagement Gap',
        memberId: m.id,
        memberName: m.name,
        title: `${m.name} had zero recorded repository or chat activity in ${zeroWeeks} of 8 weeks`,
        detail: `Extended inactivity windows reduce team predictability and peer review coverage.`,
        metricTag: `${8 - zeroWeeks}/8 active weeks`,
      });
    }

    // 5. Documentation Leadership
    if (m.docStats.totalRevisions >= 15 && m.breakdown.documentation >= 75) {
      insights.push({
        id: `insight-docs-${m.id}`,
        severity: 'positive',
        category: 'Documentation Stewardship',
        memberId: m.id,
        memberName: m.name,
        title: `${m.name} led project documentation (${m.docStats.totalRevisions} revisions, ${m.docStats.totalWordsAdded.toLocaleString()} words)`,
        detail: `Maintained architecture specs, setup guides, and API documentation across ${m.docStats.documentsTouched} core files.`,
        metricTag: `${m.docStats.totalRevisions} doc revisions`,
      });
    }
  });

  // 6. Team-wide PR review concentration check
  const totalReviews = memberMetrics.reduce((s, m) => s + m.prStats.reviewsGiven, 0);
  if (totalReviews > 0) {
    const topTwo = [...memberMetrics]
      .sort((a, b) => b.prStats.reviewsGiven - a.prStats.reviewsGiven)
      .slice(0, 2);
    const topTwoShare = Math.round(
      ((topTwo[0].prStats.reviewsGiven + (topTwo[1]?.prStats.reviewsGiven || 0)) / totalReviews) * 100
    );
    if (topTwoShare >= 65 && memberMetrics.length >= 4) {
      insights.push({
        id: 'insight-pr-concentration',
        severity: 'info',
        category: 'Review Distribution',
        memberId: topTwo[0].id,
        memberName: `${topTwo[0].name} & ${topTwo[1]?.name || ''}`,
        title: `${topTwoShare}% of all PR code reviews were performed by just 2 members`,
        detail: `${topTwo[0].name} (${topTwo[0].prStats.reviewsGiven} reviews) and ${topTwo[1]?.name} (${topTwo[1]?.prStats.reviewsGiven} reviews) carried quality gatekeeping across ${pullRequests.length} pull requests.`,
        metricTag: `${topTwoShare}% review share`,
      });
    }
  }

  // Sort: critical first, then warning, positive, info
  const order = { critical: 0, warning: 1, positive: 2, info: 3 };
  return insights.sort((a, b) => (order[a.severity] ?? 9) - (order[b.severity] ?? 9));
}
