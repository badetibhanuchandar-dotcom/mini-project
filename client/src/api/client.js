import { analyzeProjectPayload } from '../engine/projectAnalyzer';

const API_ORIGIN = import.meta.env.VITE_API_URL
  ? String(import.meta.env.VITE_API_URL).replace(/\/+$/, '')
  : '';
const BASE_URL = `${API_ORIGIN}/api/projects`;
const USE_REMOTE_API = Boolean(API_ORIGIN) || import.meta.env.DEV;

const localProjectCache = new Map();

function generateLocalId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `proj-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `proj-${Math.random().toString(36).slice(2, 10)}`;
}

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

async function analyzeLocally(payload) {
  const {
    projectName,
    courseCode,
    repoUrl,
    githubToken,
    deadline,
    members,
    chatLogsText,
    docRevisionsText,
    commitsText,
    weights,
  } = payload || {};

  const hasRepo = Boolean(repoUrl && String(repoUrl).trim());
  const hasLogs = Boolean(
    (chatLogsText && chatLogsText.trim()) ||
      (docRevisionsText && docRevisionsText.trim()) ||
      (commitsText && commitsText.trim())
  );
  const hasMembers =
    Array.isArray(members) && members.some((m) => m.name?.trim() || m.handle?.trim());

  if (!hasRepo && !hasLogs) {
    throw new Error(
      'Provide a GitHub Repository URL or upload/paste chat, commit, or document logs.'
    );
  }

  const analyzed = await analyzeProjectPayload({
    projectName,
    courseCode,
    repoUrl,
    githubToken,
    deadline,
    members: hasMembers ? members : [],
    chatLogsText,
    docRevisionsText,
    commitsText,
    weights,
  });

  const now = new Date().toISOString();
  const project = {
    id: generateLocalId(),
    createdAt: now,
    updatedAt: now,
    ...analyzed,
  };
  localProjectCache.set(project.id, project);
  return { project };
}

async function updateWeightsLocally(id, weights, fallbackProject = null) {
  const project = localProjectCache.get(id) || fallbackProject;
  if (!project) {
    throw new Error('Project workspace not found.');
  }

  const analyzed = await analyzeProjectPayload(
    {
      ...project.rawInput,
      skipGitHubFetch: true,
      weights,
    },
    project.reports
  );

  const updated = {
    ...project,
    ...analyzed,
    updatedAt: new Date().toISOString(),
  };
  localProjectCache.set(updated.id, updated);
  return { project: updated };
}

function updateReportLocally(id, memberId, reportPatch, fallbackProject = null) {
  const project = localProjectCache.get(id) || fallbackProject;
  if (!project) {
    throw new Error('Project workspace not found.');
  }

  const reports = Array.isArray(project.reports) ? project.reports : [];
  const idx = reports.findIndex((r) => r.memberId === memberId);
  if (idx === -1) {
    throw new Error('Student report not found.');
  }

  const {
    suggestedGradeBand,
    executiveSummary,
    strengths,
    areasForImprovement,
    instructorNotes,
  } = reportPatch || {};
  const current = reports[idx];

  const updatedReport = {
    ...current,
    suggestedGradeBand: suggestedGradeBand ?? current.suggestedGradeBand,
    executiveSummary: executiveSummary ?? current.executiveSummary,
    strengths: Array.isArray(strengths) ? strengths : current.strengths,
    areasForImprovement: Array.isArray(areasForImprovement)
      ? areasForImprovement
      : current.areasForImprovement,
    instructorNotes: instructorNotes ?? current.instructorNotes,
    isEdited: true,
    updatedAt: new Date().toISOString(),
  };

  const nextReports = [...reports];
  nextReports[idx] = updatedReport;

  const updatedProject = {
    ...project,
    reports: nextReports,
    updatedAt: new Date().toISOString(),
  };
  localProjectCache.set(updatedProject.id, updatedProject);
  return { report: updatedReport, project: updatedProject };
}

export const api = {
  listProjects: async () => {
    if (!USE_REMOTE_API) {
      return { projects: [] };
    }
    try {
      return await request('');
    } catch {
      return { projects: [] };
    }
  },
  analyzeProject: async (payload) => {
    if (!USE_REMOTE_API) {
      return analyzeLocally(payload);
    }
    try {
      return await request('/analyze', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch (err) {
      if (/404|Failed to fetch|NetworkError/i.test(err?.message || '')) {
        return analyzeLocally(payload);
      }
      throw err;
    }
  },
  getProject: async (id) => {
    if (!USE_REMOTE_API) {
      const project = localProjectCache.get(id);
      if (!project) throw new Error('Project workspace not found.');
      return { project };
    }
    return request(`/${id}`);
  },
  updateWeights: async (id, weights, currentProject = null) => {
    if (!USE_REMOTE_API) {
      return updateWeightsLocally(id, weights, currentProject);
    }
    try {
      return await request(`/${id}/weights`, {
        method: 'PATCH',
        body: JSON.stringify({ weights }),
      });
    } catch (err) {
      if (/404|Failed to fetch|NetworkError/i.test(err?.message || '')) {
        return updateWeightsLocally(id, weights, currentProject);
      }
      throw err;
    }
  },
  updateReport: async (id, memberId, reportPatch, currentProject = null) => {
    if (!USE_REMOTE_API) {
      return updateReportLocally(id, memberId, reportPatch, currentProject);
    }
    try {
      return await request(`/${id}/reports/${memberId}`, {
        method: 'PATCH',
        body: JSON.stringify(reportPatch),
      });
    } catch (err) {
      if (/404|Failed to fetch|NetworkError/i.test(err?.message || '')) {
        return updateReportLocally(id, memberId, reportPatch, currentProject);
      }
      throw err;
    }
  },
  deleteProject: async (id) => {
    localProjectCache.delete(id);
    if (!USE_REMOTE_API) {
      return { deleted: true };
    }
    return request(`/${id}`, { method: 'DELETE' });
  },
};
