const BASE_URL = '/api/projects';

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

export const api = {
  listProjects: () => request(''),
  getSampleInput: () => request('/sample-input'),
  loadSampleProject: () => request('/sample', { method: 'POST' }),
  analyzeProject: (payload) =>
    request('/analyze', { method: 'POST', body: JSON.stringify(payload) }),
  getProject: (id) => request(`/${id}`),
  updateWeights: (id, weights) =>
    request(`/${id}/weights`, { method: 'PATCH', body: JSON.stringify({ weights }) }),
  updateReport: (id, memberId, reportPatch) =>
    request(`/${id}/reports/${memberId}`, {
      method: 'PATCH',
      body: JSON.stringify(reportPatch),
    }),
  deleteProject: (id) => request(`/${id}`, { method: 'DELETE' }),
};
