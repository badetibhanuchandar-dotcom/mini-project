/**
 * AI Report & Structured LLM Prompt Engine
 * Builds a transparent LLM prompt structure from sanitized GitHub + Chat + Doc
 * telemetry and generates objective, editable peer-evaluation reports per student.
 */

function getGradeBand(index) {
  if (index >= 85) return 'A (Exemplary Contribution)';
  if (index >= 75) return 'A- (Strong & Reliable)';
  if (index >= 62) return 'B+ (Solid Team Member)';
  if (index >= 48) return 'B- / C+ (Unbalanced / Boilerplate Heavy)';
  return 'D / At-Risk (Instructor Intervention)';
}

export function buildStructuredPrompt({ projectName, courseCode, repoUrl, weights, memberMetrics, anomalies }) {
  const telemetryPayload = {
    project: projectName,
    course: courseCode,
    repository: repoUrl,
    scoringWeights: weights,
    members: memberMetrics.map((m) => ({
      name: m.name,
      handle: `@${m.handle}`,
      weightedIndex: m.weightedIndex,
      role: m.roleBadge.label,
      pillars: m.breakdown,
      meaningfulCommits: m.commitStats.meaningfulCommits,
      trivialCommits: m.commitStats.trivialCommits,
      prReviewsGiven: m.prStats.reviewsGiven,
      docRevisions: m.docStats.totalRevisions,
      blockersResolved: m.chatStats.blockersResolved,
      weeksActive: `${m.weeksActive}/8`,
      preDeadlineCommitPct: `${m.preDeadlinePct}%`,
    })),
    detectedAnomalies: anomalies.map((a) => ({
      severity: a.severity,
      category: a.category,
      summary: a.title,
    })),
  };

  return {
    modelTarget: 'Structured Rubric Evaluation Engine (LLM-Ready Prompt Schema)',
    systemPrompt:
      'You are an objective university software engineering teaching assistant and engineering manager. Evaluate each student strictly from quantitative repository telemetry, code-review depth, documentation ownership, and verified communication signals. Never penalize quiet contributors if logic/docs impact is high, and distinguish substantive architecture commits from formatting/whitespace churn or last-minute commit dumping.',
    userPrompt: `Analyze the following multi-modal group project telemetry for "${projectName}" and generate fair, actionable, evidence-cited peer evaluations:\n\n${JSON.stringify(
      telemetryPayload,
      null,
      2
    )}`,
    telemetryPayload,
  };
}

export function generateEvaluationReports({ memberMetrics, anomalies }) {
  return memberMetrics.map((m) => {
    const memberAnomalies = anomalies.filter((a) => a.memberId === m.id);
    const strengths = [];
    const improvements = [];

    if (m.commitStats.meaningfulCommits >= 6) {
      strengths.push(
        `Delivered ${m.commitStats.meaningfulCommits} meaningful logic commits (${m.commitStats.meaningfulLines} substantive lines) across core modules.`
      );
    }
    if (m.prStats.reviewsGiven >= 3) {
      strengths.push(
        `Actively safeguarded code quality with ${m.prStats.reviewsGiven} peer PR reviews.`
      );
    }
    if (m.chatStats.blockersResolved >= 1) {
      strengths.push(
        `Unblocked teammates by resolving ${m.chatStats.blockersResolved} technical blocker(s) in project chat.`
      );
    }
    if (m.docStats.totalRevisions >= 5) {
      strengths.push(
        `Contributed ${m.docStats.totalRevisions} documentation revisions (${m.docStats.totalWordsAdded.toLocaleString()} words added).`
      );
    }
    if (strengths.length === 0) {
      strengths.push(
        m.commitStats.totalCommits === 0 && m.weeksActive === 0
          ? 'No repository commits or weekly activity recorded yet.'
          : `Submitted ${m.commitStats.totalCommits} repository commits and participated in ${m.weeksActive} active project week(s).`
      );
    }

    if (m.preDeadlinePct >= 50) {
      improvements.push(
        `Avoid clustering work right before submission (${m.preDeadlinePct}% of commits occurred within 24h of the deadline); adopt weekly incremental PRs.`
      );
    }
    if (m.commitStats.trivialRatio >= 0.55) {
      improvements.push(
        `Increase focus on core feature logic rather than formatting/lint passes (${Math.round(
          m.commitStats.trivialRatio * 100
        )}% trivial commits).`
      );
    }
    if (m.prStats.reviewsGiven <= 1) {
      improvements.push(
        `Participate more consistently in peer PR reviews (only ${m.prStats.reviewsGiven} review(s) recorded).`
      );
    }
    if (m.docStats.totalRevisions <= 2) {
      improvements.push(
        `Contribute more actively to shared architecture docs, READMEs, or test documentation.`
      );
    }
    if (improvements.length === 0) {
      improvements.push(
        `Continue balancing architectural leadership with delegation so peers stay equally involved in critical-path modules.`
      );
    }

    const gradeBand = getGradeBand(m.weightedIndex);
    const anomalyClause =
      memberAnomalies.length > 0
        ? ` Key signal: ${memberAnomalies[0].title}.`
        : '';

    const executiveSummary = `${m.name} (@${m.handle}) achieved a Weighted Contribution Index of ${m.weightedIndex}% and earned the "${m.roleBadge.label}" profile. Across the 8-week cycle, they were active in ${m.weeksActive}/8 weeks with ${m.commitStats.meaningfulCommits} logic commits, ${m.prStats.reviewsGiven} PR reviews, and ${m.docStats.totalRevisions} doc revisions.${anomalyClause}`;

    return {
      memberId: m.id,
      name: m.name,
      handle: m.handle,
      roleBadge: m.roleBadge.label,
      weightedIndex: m.weightedIndex,
      suggestedGradeBand: gradeBand,
      executiveSummary,
      strengths,
      areasForImprovement: improvements,
      instructorNotes: '',
      isEdited: false,
      updatedAt: new Date().toISOString(),
    };
  });
}
