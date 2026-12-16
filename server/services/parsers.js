/**
 * Parsers, user auto-discovery, dynamic timeline bucketing, and normalizers
 * for GitHub URLs, CSV/JSON chat logs, doc revisions, and commit logs.
 */

const BLOCKER_RESOLUTION_REGEX = /\b(resolved|fixed|unblocked|blocker|root cause|hotfix|patched|cycle detection|workaround|solved)\b/i;
const BLOCKER_QUESTION_REGEX = /\b(blocked|failing|error|throwing|broken|stuck|help|infinite loop|500|cors|issue)\b/i;
const TRIVIAL_COMMIT_REGEX = /^(style|chore|wip|lint|format|prettier|whitespace)|prettier|formatting|typo|commented out|package-lock|whitespace|trailing comma|semicolon|reorder imports|bump version/i;

export function parseGitHubUrl(rawUrl = '') {
  const trimmed = String(rawUrl || '').trim();
  const match = trimmed.match(
    /(?:https?:\/\/github\.com\/)?([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git|\/(?:tree|blob|commits|pulls).*)?\/?$/i
  );
  if (match) {
    return {
      owner: match[1],
      repo: match[2],
      normalizedUrl: `https://github.com/${match[1]}/${match[2]}`,
      isValid: true,
    };
  }
  return {
    owner: 'custom-org',
    repo: trimmed || 'group-project',
    normalizedUrl: trimmed || '',
    isValid: false,
  };
}

function splitCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseRawRows(rawInput, fallbackKeys = []) {
  if (Array.isArray(rawInput)) return rawInput;
  if (typeof rawInput !== 'string' || !rawInput.trim()) return [];

  const text = rawInput.trim();
  if (text.startsWith('[') || text.startsWith('{')) {
    try {
      const parsed = JSON.parse(text);
      return Array.isArray(parsed) ? parsed : parsed.messages || parsed.logs || parsed.revisions || parsed.commits || [];
    } catch {
      // fall through to CSV / line parser
    }
  }

  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length === 0) return [];

  const headerCols = splitCsvLine(lines[0]).map((c) => c.toLowerCase());
  const hasHeader = fallbackKeys.some((k) => headerCols.includes(k));
  if (hasHeader) {
    const rows = [];
    for (let i = 1; i < lines.length; i += 1) {
      const cols = splitCsvLine(lines[i]);
      const row = {};
      headerCols.forEach((col, idx) => {
        row[col] = cols[idx] ?? '';
      });
      rows.push(row);
    }
    return rows;
  }

  return lines;
}

function matchMember(identifier, members) {
  const needle = String(identifier || '').trim().toLowerCase().replace(/^@/, '');
  if (!needle) return null;
  return (
    members.find(
      (m) =>
        m.handle.toLowerCase() === needle ||
        m.name.toLowerCase() === needle ||
        m.name.toLowerCase().split(' ')[0] === needle ||
        m.id.toLowerCase() === needle
    ) || null
  );
}

function extractHandlesFromRawChat(chatInput) {
  const rows = parseRawRows(chatInput, ['sender', 'author', 'message', 'text']);
  const found = [];
  rows.forEach((row) => {
    if (typeof row === 'string') {
      const tsMatch = row.match(/^\[([^\]]+)\]\s*(.+)$/);
      const rest = tsMatch ? tsMatch[2] : row;
      const colonIdx = rest.indexOf(':');
      if (colonIdx > 0) {
        found.push(rest.slice(0, colonIdx).trim());
      }
    } else if (row && typeof row === 'object') {
      const s = row.sender || row.author || row.user || row.member;
      if (s) found.push(String(s).trim());
    }
  });
  return found;
}

function extractHandlesFromRawDocs(docInput) {
  const rows = parseRawRows(docInput, ['member', 'author', 'document', 'revisions']);
  const found = [];
  rows.forEach((row) => {
    if (typeof row === 'string') {
      const colonIdx = row.indexOf(':');
      if (colonIdx > 0) found.push(row.slice(0, colonIdx).trim());
    } else if (row && typeof row === 'object') {
      const s = row.member || row.author || row.handle || row.name;
      if (s) found.push(String(s).trim());
    }
  });
  return found;
}

/**
 * Resolves the active team members list.
 * Supports explicit user-provided members OR fully automatic discovery from
 * live GitHub contributors, chat logs, and document revision summaries.
 */
export function resolveTeamMembers({
  providedMembers = [],
  githubContributors = [],
  chatLogsText = '',
  docRevisionsText = '',
  rawCommits = [],
}) {
  const cleanedProvided = (providedMembers || [])
    .filter((m) => m && (String(m.name || '').trim() || String(m.handle || '').trim()))
    .map((m, idx) => {
      const name = String(m.name || m.handle).trim();
      const handle = String(m.handle || m.name)
        .trim()
        .replace(/^@/, '')
        .toLowerCase()
        .replace(/\s+/g, '-');
      return {
        id: m.id || `m-${idx + 1}`,
        name,
        handle,
        email: m.email || '',
      };
    });

  if (cleanedProvided.length > 0) {
    return cleanedProvided;
  }

  // Auto-discover arbitrary users from GitHub + Chat + Docs + Commits
  const discoveredMap = new Map();
  const addDiscovered = (rawHandle, displayName = '', email = '') => {
    const clean = String(rawHandle || '').trim().replace(/^@/, '');
    if (!clean) return;
    const key = clean.toLowerCase().replace(/\s+/g, '-');
    if (!discoveredMap.has(key)) {
      discoveredMap.set(key, {
        id: `auto-${discoveredMap.size + 1}`,
        name: displayName || clean,
        handle: key,
        email: email || '',
      });
    }
  };

  githubContributors.slice(0, 10).forEach((c) => {
    addDiscovered(c.handle, c.name || c.handle, c.email || '');
  });

  if (Array.isArray(rawCommits)) {
    rawCommits.forEach((c) => {
      if (discoveredMap.size < 12) {
        addDiscovered(c.author || c.handle, c.authorName || c.author, c.authorEmail || '');
      }
    });
  }

  extractHandlesFromRawChat(chatLogsText).forEach((h) => {
    if (discoveredMap.size < 12) addDiscovered(h, h);
  });

  extractHandlesFromRawDocs(docRevisionsText).forEach((h) => {
    if (discoveredMap.size < 12) addDiscovered(h, h);
  });

  return [...discoveredMap.values()];
}

export function computeTimelineWindow(timestamps = [], explicitDeadlineIso = null) {
  const validMs = timestamps
    .map((t) => Date.parse(t))
    .filter((ms) => !Number.isNaN(ms))
    .sort((a, b) => a - b);

  const nowMs = Date.now();
  const minMs = validMs.length > 0 ? validMs[0] : nowMs - 56 * 86400000;
  const latestDataMs = validMs.length > 0 ? validMs[validMs.length - 1] : nowMs;

  let deadlineMs = latestDataMs;
  if (explicitDeadlineIso) {
    const parsed = Date.parse(explicitDeadlineIso);
    if (!Number.isNaN(parsed)) {
      const gapDays = Math.abs(parsed - latestDataMs) / 86400000;
      deadlineMs = validMs.length > 0 && gapDays > 30 ? latestDataMs : parsed;
    }
  }

  const endMs = Math.max(deadlineMs, latestDataMs);
  const spanMs = Math.max(endMs - minMs, 7 * 86400000);
  const startMs = endMs - spanMs;

  return { startMs, endMs, deadlineMs, spanMs };
}

function computeWeekBucket(timestampStr, timeline) {
  const ts = Date.parse(timestampStr);
  if (Number.isNaN(ts)) return 4;
  const ratio = (ts - timeline.startMs) / timeline.spanMs;
  const week = Math.floor(ratio * 8) + 1;
  return Math.max(1, Math.min(8, week));
}

export function parseChatLogs(rawInput, members, timeline) {
  const rawRows = parseRawRows(rawInput, ['sender', 'author', 'message', 'text']);
  const normalizedRows = [];

  rawRows.forEach((row, idx) => {
    if (typeof row === 'string') {
      const tsMatch = row.match(/^\[([^\]]+)\]\s*(.+)$/);
      const timestamp = tsMatch
        ? tsMatch[1]
        : new Date(timeline.startMs + idx * 86400000).toISOString();
      const rest = tsMatch ? tsMatch[2] : row;
      const colonIdx = rest.indexOf(':');
      if (colonIdx > 0) {
        normalizedRows.push({
          timestamp,
          sender: rest.slice(0, colonIdx).trim(),
          message: rest.slice(colonIdx + 1).trim(),
        });
      }
    } else if (row && typeof row === 'object') {
      normalizedRows.push(row);
    }
  });

  return normalizedRows
    .map((row, idx) => {
      const senderRaw = row.sender || row.author || row.user || row.member || '';
      const member = matchMember(senderRaw, members);
      if (!member) return null;

      const replyRaw = row.reply_to || row.replyTo || row.target || '';
      const replyTarget = matchMember(replyRaw, members);
      const message = String(row.message || row.text || row.content || '').trim();
      const timestamp =
        row.timestamp || row.date || new Date(timeline.startMs + idx * 86400000).toISOString();
      const week = row.week ? Number(row.week) : computeWeekBucket(timestamp, timeline);

      const mentionHandles = [];
      const mentionMatches = message.matchAll(/@([A-Za-z0-9_.-]+)/g);
      for (const m of mentionMatches) {
        const mentioned = matchMember(m[1], members);
        if (mentioned && mentioned.id !== member.id) {
          mentionHandles.push(mentioned.id);
        }
      }

      const isBlockerResolution = BLOCKER_RESOLUTION_REGEX.test(message);
      const isBlockerRaised = !isBlockerResolution && BLOCKER_QUESTION_REGEX.test(message);

      return {
        id: `msg-${idx + 1}`,
        timestamp,
        week,
        senderId: member.id,
        senderHandle: member.handle,
        senderName: member.name,
        replyToId: replyTarget ? replyTarget.id : null,
        mentions: mentionHandles,
        message,
        wordCount: message.split(/\s+/).filter(Boolean).length,
        isBlockerResolution,
        isBlockerRaised,
      };
    })
    .filter(Boolean);
}

export function parseDocRevisions(rawInput, members) {
  const rawRows = parseRawRows(rawInput, ['member', 'author', 'document', 'revisions']);
  const normalizedRows = [];

  rawRows.forEach((row, idx) => {
    if (typeof row === 'string') {
      const colonIdx = row.indexOf(':');
      if (colonIdx > 0) {
        const sender = row.slice(0, colonIdx).trim();
        const summary = row.slice(colonIdx + 1).trim();
        const revMatch = summary.match(/(\d+)\s*rev/i);
        const wordMatch = summary.match(/(\d+)\s*word/i);
        normalizedRows.push({
          member: sender,
          document: `doc-section-${idx + 1}.md`,
          revisions: revMatch ? Number(revMatch[1]) : 4,
          words_added: wordMatch ? Number(wordMatch[1]) : Math.max(120, summary.length * 6),
          week: (idx % 8) + 1,
          summary,
        });
      }
    } else if (row && typeof row === 'object') {
      normalizedRows.push(row);
    }
  });

  return normalizedRows
    .map((row, idx) => {
      const member = matchMember(row.member || row.author || row.handle || row.name, members);
      if (!member) return null;
      return {
        id: `doc-${idx + 1}`,
        memberId: member.id,
        memberHandle: member.handle,
        document: row.document || row.file || `docs/section-${idx + 1}.md`,
        revisions: Math.max(1, Number(row.revisions || row.edits || 1)),
        wordsAdded: Math.max(10, Number(row.words_added || row.wordsAdded || row.words || 150)),
        week: Math.max(1, Math.min(8, Number(row.week || ((idx % 8) + 1)))),
        summary: row.summary || row.note || 'Updated project documentation',
      };
    })
    .filter(Boolean);
}

export function parseRawCommitsText(rawInput) {
  const rows = parseRawRows(rawInput, ['author', 'handle', 'message', 'timestamp']);
  return rows
    .filter((r) => r && typeof r === 'object' && (r.author || r.handle || r.member))
    .map((r, idx) => ({
      id: r.id || `up-c-${idx + 1}`,
      author: r.author || r.handle || r.member,
      timestamp: r.timestamp || r.date || new Date().toISOString(),
      message: r.message || r.title || 'Commit update',
      filesChanged: Number(r.filesChanged || r.files_changed || 2),
      additions: Number(r.additions || r.added || 35),
      deletions: Number(r.deletions || r.deleted || 8),
      isTrivial: typeof r.isTrivial === 'boolean' ? r.isTrivial : undefined,
      week: r.week ? Number(r.week) : undefined,
    }));
}

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function buildOrNormalizeRepoActivity({
  repoInfo,
  members,
  chatMessages,
  docRevisions,
  rawCommits = null,
  rawPullRequests = null,
  timeline,
}) {
  if (Array.isArray(rawCommits) && rawCommits.length > 0) {
    const normalizedCommits = rawCommits
      .map((c, idx) => {
        const m = matchMember(c.author || c.handle || c.member, members);
        if (!m) return null;
        const tsMs = Date.parse(c.timestamp);
        const hoursBeforeDeadline = !Number.isNaN(tsMs)
          ? (timeline.deadlineMs - tsMs) / 3600000
          : 200;
        const msg = String(c.message || '');
        const isTrivial =
          typeof c.isTrivial === 'boolean'
            ? c.isTrivial
            : TRIVIAL_COMMIT_REGEX.test(msg) ||
              (Number(c.additions || 0) <= 10 && Number(c.deletions || 0) <= 10);
        return {
          id: c.id || `c-${idx + 1}`,
          memberId: m.id,
          author: m.handle,
          week: c.week || computeWeekBucket(c.timestamp, timeline),
          timestamp: c.timestamp,
          hoursBeforeDeadline,
          message: msg,
          filesChanged: Number(c.filesChanged || 1),
          additions: Number(c.additions || 20),
          deletions: Number(c.deletions || 5),
          isTrivial,
        };
      })
      .filter(Boolean);

    const normalizedPRs = (rawPullRequests || [])
      .map((pr, idx) => {
        const authorMember = matchMember(pr.author, members);
        if (!authorMember) return null;
        const reviewerIds = (pr.reviewers || [])
          .map((r) => matchMember(r, members)?.id)
          .filter(Boolean);
        return {
          id: pr.id || `pr-${idx + 1}`,
          authorId: authorMember.id,
          title: pr.title || `Pull Request #${idx + 1}`,
          reviewerIds,
          commentsCount: Number(pr.commentsCount || 2),
          week: pr.week ? Number(pr.week) : computeWeekBucket(pr.timestamp, timeline),
        };
      })
      .filter(Boolean);

    return { commits: normalizedCommits, pullRequests: normalizedPRs, source: 'live-or-provided' };
  }

  // Fallback synthesis only when neither live GitHub commits nor uploaded commits exist
  const commits = [];
  const pullRequests = [];

  members.forEach((member, mIdx) => {
    const seed = hashSeed(`${repoInfo.normalizedUrl}:${member.handle}:${member.name}`);
    const memberChats = chatMessages.filter((c) => c.senderId === member.id);
    const memberDocs = docRevisions.filter((d) => d.memberId === member.id);
    const blockersResolved = memberChats.filter((c) => c.isBlockerResolution).length;
    const activitySignal =
      memberChats.length * 2 +
      blockersResolved * 5 +
      memberDocs.reduce((s, d) => s + d.revisions, 0);

    const logicCount = Math.max(2, Math.min(12, 3 + Math.round(activitySignal / 3) + (seed % 4)));
    const trivialCount = 2 + (seed % 4);

    for (let i = 0; i < logicCount; i += 1) {
      const week = ((i * 2 + (seed % 3)) % 8) + 1;
      const hoursBeforeDeadline = (8 - week) * 168 + 36 + i * 7;
      const ts = new Date(timeline.deadlineMs - hoursBeforeDeadline * 3600000).toISOString();
      commits.push({
        id: `log-c-${member.id}-l-${i}`,
        memberId: member.id,
        author: member.handle,
        week,
        timestamp: ts,
        hoursBeforeDeadline,
        message: `feat(${repoInfo.repo}): module contribution #${i + 1}`,
        filesChanged: 2 + ((seed + i) % 3),
        additions: 70 + ((seed + i * 29) % 160),
        deletions: 10 + ((seed + i * 11) % 40),
        isTrivial: false,
      });
    }

    for (let j = 0; j < trivialCount; j += 1) {
      const week = ((j * 3 + 1 + (seed % 2)) % 8) + 1;
      const hoursBeforeDeadline = (8 - week) * 168 + 18 + j * 5;
      const ts = new Date(timeline.deadlineMs - hoursBeforeDeadline * 3600000).toISOString();
      commits.push({
        id: `log-c-${member.id}-t-${j}`,
        memberId: member.id,
        author: member.handle,
        week,
        timestamp: ts,
        hoursBeforeDeadline,
        message: 'style: formatting and lint cleanup',
        filesChanged: 1 + ((seed + j) % 4),
        additions: 10 + (j % 18),
        deletions: 8 + (j % 16),
        isTrivial: true,
      });
    }

    const prTotal = Math.max(1, Math.round(logicCount / 3));
    for (let p = 0; p < prTotal; p += 1) {
      const otherMembers = members.filter((o) => o.id !== member.id);
      const reviewers = otherMembers.length > 0 ? [otherMembers[(mIdx + p) % otherMembers.length].id] : [];
      pullRequests.push({
        id: `log-pr-${member.id}-${p}`,
        authorId: member.id,
        title: `${member.name.split(' ')[0]} PR #${p + 1}`,
        reviewerIds: reviewers,
        commentsCount: 2 + ((seed + p) % 3),
        week: ((p * 2 + 1) % 8) + 1,
      });
    }
  });

  return { commits, pullRequests, source: 'log-derived' };
}
