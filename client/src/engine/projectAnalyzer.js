import {
  parseGitHubUrl,
  resolveTeamMembers,
  computeTimelineWindow,
  parseChatLogs,
  parseDocRevisions,
  parseRawCommitsText,
  buildOrNormalizeRepoActivity,
} from './parsers.js';
import { fetchGitHubRepoData } from './githubFetcher.js';
import { computeProjectScores, DEFAULT_WEIGHTS } from './scoringEngine.js';
import { detectAnomalies } from './anomalyDetector.js';
import { buildPeerNetwork } from './networkAnalyzer.js';
import { buildStructuredPrompt, generateEvaluationReports } from './aiReportEngine.js';

export async function analyzeProjectPayload(input, existingReports = null) {
  const repoInfo = parseGitHubUrl(input.repoUrl);
  const uploadedCommits = input.commits
    ? input.commits
    : parseRawCommitsText(input.commitsText || '');

  let githubResult = null;
  let githubWarning = '';
  let dataSourceMode = 'logs-only';

  if (repoInfo.isValid && uploadedCommits.length === 0 && !input.skipGitHubFetch) {
    githubResult = await fetchGitHubRepoData(
      repoInfo.owner,
      repoInfo.repo,
      input.githubToken || ''
    );
    if (githubResult.ok) {
      dataSourceMode = 'github-live';
    } else {
      githubWarning = githubResult.error || 'Could not reach GitHub API.';
    }
  } else if (uploadedCommits.length > 0) {
    dataSourceMode = 'uploaded-commits';
  }

  const rawCommits = githubResult?.ok ? githubResult.commits : uploadedCommits;
  const rawPullRequests = githubResult?.ok
    ? githubResult.pullRequests
    : input.pullRequests || null;

  const members = resolveTeamMembers({
    providedMembers: input.members || [],
    githubContributors: githubResult?.ok ? githubResult.contributors : [],
    chatLogsText: input.chatLogsText || input.chatLogs || '',
    docRevisionsText: input.docRevisionsText || input.docRevisions || '',
    rawCommits,
  });

  if (members.length === 0) {
    throw new Error(
      githubWarning
        ? `No team members could be resolved (${githubWarning}). Add team members or paste chat/doc logs.`
        : 'No contributors or team members found. Add team members, paste chat logs, or check the repository URL.'
    );
  }

  const allTimestamps = [
    ...(rawCommits || []).map((c) => c.timestamp),
    ...(rawPullRequests || []).map((pr) => pr.timestamp),
  ].filter(Boolean);

  const timeline = computeTimelineWindow(allTimestamps, input.deadline || null);
  const chatMessages = parseChatLogs(input.chatLogsText || input.chatLogs || '', members, timeline);
  const docRevisions = parseDocRevisions(input.docRevisionsText || input.docRevisions || '', members);

  const repoActivity = buildOrNormalizeRepoActivity({
    members,
    rawCommits: rawCommits && rawCommits.length > 0 ? rawCommits : null,
    rawPullRequests,
    timeline,
  });

  const weights = input.weights || DEFAULT_WEIGHTS;
  const scoring = computeProjectScores({
    members,
    commits: repoActivity.commits,
    pullRequests: repoActivity.pullRequests,
    chatMessages,
    docRevisions,
    weights,
  });

  const anomalies = detectAnomalies({
    memberMetrics: scoring.members,
    commits: repoActivity.commits,
    pullRequests: repoActivity.pullRequests,
    chatMessages,
  });

  const peerNetwork = buildPeerNetwork({
    memberMetrics: scoring.members,
    pullRequests: repoActivity.pullRequests,
    chatMessages,
  });

  const fallbackRepoName =
    repoInfo.owner && repoInfo.repo
      ? `${repoInfo.owner}/${repoInfo.repo}`
      : repoInfo.repo || 'Untitled Project';

  const resolvedProjectName =
    input.projectName ||
    githubResult?.repoMeta?.fullName ||
    fallbackRepoName;

  const promptPayload = buildStructuredPrompt({
    projectName: resolvedProjectName,
    courseCode: input.courseCode || 'Software Engineering',
    repoUrl: repoInfo.normalizedUrl,
    weights: scoring.weights,
    memberMetrics: scoring.members,
    anomalies,
  });

  const freshReports = generateEvaluationReports({
    memberMetrics: scoring.members,
    anomalies,
  });

  const reports = freshReports.map((fresh) => {
    const prev = existingReports?.find((r) => r.memberId === fresh.memberId);
    if (prev && prev.isEdited) {
      return {
        ...prev,
        weightedIndex: fresh.weightedIndex,
        roleBadge: fresh.roleBadge,
      };
    }
    return fresh;
  });

  return {
    projectName: resolvedProjectName,
    courseCode: input.courseCode || 'Group Engineering Project',
    repoInfo,
    deadline: new Date(timeline.deadlineMs).toISOString(),
    dataSources: {
      mode: dataSourceMode,
      githubLive: Boolean(githubResult?.ok),
      githubWarning,
      commitsAnalyzed: repoActivity.commits.length,
      prsAnalyzed: repoActivity.pullRequests.length,
      chatMessagesAnalyzed: chatMessages.length,
      docRevisionsAnalyzed: docRevisions.length,
    },
    rawInput: {
      repoUrl: repoInfo.normalizedUrl,
      projectName: resolvedProjectName,
      courseCode: input.courseCode || 'Group Engineering Project',
      deadline: new Date(timeline.deadlineMs).toISOString(),
      members,
      chatLogsText: input.chatLogsText || '',
      docRevisionsText: input.docRevisionsText || '',
      commitsText: input.commitsText || '',
      commits: repoActivity.commits,
      pullRequests: repoActivity.pullRequests,
    },
    analytics: {
      weights: scoring.weights,
      teamSummary: scoring.teamSummary,
      members: scoring.members,
      commitComparison: scoring.commitComparison,
      weeklyHeatmap: scoring.weeklyHeatmap,
      anomalies,
      peerNetwork,
      promptPayload,
    },
    reports,
  };
}
