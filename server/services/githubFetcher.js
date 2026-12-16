/**
 * Live GitHub REST API Fetcher
 * Fetches real repository metadata, commits (+ stats for recent commits),
 * pull requests, PR reviews, and contributors for any public (or token-authenticated) repo.
 */

const GITHUB_API = 'https://api.github.com';
const BOT_REGEX = /\[bot\]$|^dependabot|^renovate|^github-actions|^codecov|^snyk-bot/i;

function buildHeaders(token) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'ContribAI-Group-Analyzer',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token && String(token).trim()) {
    headers.Authorization = `Bearer ${String(token).trim()}`;
  }
  return headers;
}

async function fetchJson(url, headers, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers, signal: controller.signal });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = data?.message || `GitHub API HTTP ${res.status}`;
      return { ok: false, status: res.status, error: msg, data: null };
    }
    return { ok: true, status: res.status, data };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: err.name === 'AbortError' ? 'GitHub API request timed out' : err.message,
      data: null,
    };
  } finally {
    clearTimeout(timer);
  }
}

export function isTrivialCommitStats(message = '', files = [], additions = 0, deletions = 0) {
  const msg = String(message || '');
  const trivialMsg =
    /^(style|chore|lint|format|prettier|whitespace|docs?:?\s*typo)|prettier|formatting|whitespace|trailing comma|semicolon|reorder imports|bump version|merge pull request|merge branch|update readme\.md$/i;
  if (trivialMsg.test(msg.trim())) return true;

  if (Array.isArray(files) && files.length > 0) {
    const allTrivialFiles = files.every((f) => {
      const name = (f.filename || f || '').toLowerCase();
      return (
        name.endsWith('package-lock.json') ||
        name.endsWith('yarn.lock') ||
        name.endsWith('pnpm-lock.yaml') ||
        name.endsWith('.prettierrc') ||
        name.endsWith('.eslintrc') ||
        name.endsWith('.editorconfig') ||
        name.endsWith('.gitignore')
      );
    });
    if (allTrivialFiles) return true;
  }

  if (additions > 0 && additions <= 6 && deletions <= 6 && !/fix|feat|bug|api|auth/i.test(msg)) {
    return true;
  }
  return false;
}

export async function fetchGitHubRepoData(owner, repo, token = '') {
  const headers = buildHeaders(token);
  const base = `${GITHUB_API}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;

  // 1. Repository metadata
  const repoRes = await fetchJson(base, headers);
  if (!repoRes.ok) {
    return {
      ok: false,
      error: repoRes.error,
      status: repoRes.status,
    };
  }

  // 2. Fetch commits (up to 80) and pull requests (up to 30) in parallel
  const [commitsRes, pullsRes, contribRes] = await Promise.all([
    fetchJson(`${base}/commits?per_page=80`, headers),
    fetchJson(`${base}/pulls?state=all&per_page=30`, headers),
    fetchJson(`${base}/contributors?per_page=20`, headers),
  ]);

  if (!commitsRes.ok || !Array.isArray(commitsRes.data)) {
    return {
      ok: false,
      error: commitsRes.error || 'Could not fetch commits from GitHub repository.',
      status: commitsRes.status,
    };
  }

  const rawCommits = commitsRes.data.filter((c) => {
    const login = c.author?.login || c.commit?.author?.name || '';
    return !BOT_REGEX.test(login);
  });

  // 3. Enrich up to 20 recent commits with real diff stats (additions, deletions, files)
  const detailMap = new Map();
  const detailTargets = rawCommits.slice(0, 20);
  const batchSize = 5;
  for (let i = 0; i < detailTargets.length; i += batchSize) {
    const batch = detailTargets.slice(i, i + batchSize);
    const results = await Promise.all(
      batch.map((c) => fetchJson(`${base}/commits/${c.sha}`, headers, 6000))
    );
    results.forEach((r, idx) => {
      if (r.ok && r.data) {
        detailMap.set(batch[idx].sha, r.data);
      }
    });
  }

  const commits = rawCommits.map((c) => {
    const detail = detailMap.get(c.sha);
    const login = c.author?.login || '';
    const displayName = c.commit?.author?.name || login || 'Unknown';
    const email = c.commit?.author?.email || '';
    const handle = (login || displayName.replace(/\s+/g, '-')).toLowerCase();
    const message = (c.commit?.message || '').split('\n')[0];
    const timestamp = c.commit?.author?.date || c.commit?.committer?.date || new Date().toISOString();

    const files = detail?.files || [];
    const additions = detail?.stats?.additions ?? (message.length * 2);
    const deletions = detail?.stats?.deletions ?? Math.round(message.length * 0.4);
    const filesChanged = files.length || 1;
    const isTrivial = isTrivialCommitStats(message, files, additions, deletions);

    return {
      id: c.sha.slice(0, 10),
      author: handle,
      authorName: displayName,
      authorEmail: email,
      timestamp,
      message,
      filesChanged,
      additions,
      deletions,
      isTrivial,
    };
  });

  // 4. Process Pull Requests & fetch real PR reviews for up to 15 PRs
  const rawPulls = Array.isArray(pullsRes.data)
    ? pullsRes.data.filter((pr) => !BOT_REGEX.test(pr.user?.login || ''))
    : [];

  const prReviewsMap = new Map();
  const prTargets = rawPulls.slice(0, 15);
  for (let i = 0; i < prTargets.length; i += batchSize) {
    const batch = prTargets.slice(i, i + batchSize);
    const results = await Promise.all(
      batch.map((pr) => fetchJson(`${base}/pulls/${pr.number}/reviews`, headers, 5000))
    );
    results.forEach((r, idx) => {
      if (r.ok && Array.isArray(r.data)) {
        prReviewsMap.set(batch[idx].number, r.data);
      }
    });
  }

  const pullRequests = rawPulls.map((pr) => {
    const authorHandle = (pr.user?.login || 'unknown').toLowerCase();
    const reviews = prReviewsMap.get(pr.number) || [];
    const reviewerSet = new Set();

    reviews.forEach((rev) => {
      const login = (rev.user?.login || '').toLowerCase();
      if (login && login !== authorHandle && !BOT_REGEX.test(login)) {
        reviewerSet.add(login);
      }
    });

    (pr.requested_reviewers || []).forEach((rr) => {
      const login = (rr.login || '').toLowerCase();
      if (login && login !== authorHandle && !BOT_REGEX.test(login)) {
        reviewerSet.add(login);
      }
    });

    return {
      id: `pr-${pr.number}`,
      number: pr.number,
      author: authorHandle,
      authorName: pr.user?.login || authorHandle,
      title: pr.title || `PR #${pr.number}`,
      reviewers: [...reviewerSet],
      commentsCount: reviews.length + Number(pr.review_comments || 0) + Number(pr.comments || 0),
      timestamp: pr.created_at,
    };
  });

  // 5. Build contributor summary list
  const contribMap = new Map();
  if (Array.isArray(contribRes.data)) {
    contribRes.data.forEach((c) => {
      const login = (c.login || '').toLowerCase();
      if (login && !BOT_REGEX.test(login)) {
        contribMap.set(login, {
          handle: login,
          name: c.login,
          contributions: c.contributions || 0,
        });
      }
    });
  }

  commits.forEach((c) => {
    if (!contribMap.has(c.author)) {
      contribMap.set(c.author, {
        handle: c.author,
        name: c.authorName,
        email: c.authorEmail,
        contributions: 1,
      });
    } else {
      const existing = contribMap.get(c.author);
      if (c.authorName && existing.name === existing.handle) {
        existing.name = c.authorName;
      }
      if (c.authorEmail && !existing.email) {
        existing.email = c.authorEmail;
      }
    }
  });

  return {
    ok: true,
    repoMeta: {
      fullName: repoRes.data.full_name,
      description: repoRes.data.description || '',
      defaultBranch: repoRes.data.default_branch,
      stars: repoRes.data.stargazers_count || 0,
    },
    contributors: [...contribMap.values()],
    commits,
    pullRequests,
  };
}
