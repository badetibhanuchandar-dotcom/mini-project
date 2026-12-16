import express from 'express';
import { randomUUID } from 'node:crypto';
import { SAMPLE_PROJECT_INPUT } from '../services/sampleData.js';
import { analyzeProjectPayload } from '../services/projectAnalyzer.js';
import { projectStore } from '../store/projectStore.js';

const router = express.Router();

router.get('/', (_req, res) => {
  res.json({ projects: projectStore.listSummaries() });
});

router.get('/sample-input', (_req, res) => {
  res.json({
    projectName: SAMPLE_PROJECT_INPUT.projectName,
    courseCode: SAMPLE_PROJECT_INPUT.courseCode,
    repoUrl: SAMPLE_PROJECT_INPUT.repoUrl,
    deadline: SAMPLE_PROJECT_INPUT.deadline,
    members: SAMPLE_PROJECT_INPUT.members,
    chatLogsText: SAMPLE_PROJECT_INPUT.chatLogsText,
    docRevisionsText: SAMPLE_PROJECT_INPUT.docRevisionsText,
  });
});

router.post('/sample', async (_req, res) => {
  try {
    const sampleId = 'sample-cs401-smartcampus';
    const analyzed = await analyzeProjectPayload({
      ...SAMPLE_PROJECT_INPUT,
      isSampleInput: true,
      skipGitHubFetch: true,
    });
    const now = new Date().toISOString();
    const project = {
      id: sampleId,
      isSample: true,
      createdAt: projectStore.getById(sampleId)?.createdAt || now,
      updatedAt: now,
      ...analyzed,
    };
    projectStore.save(project);
    return res.status(201).json({ project });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/analyze', async (req, res) => {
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
  } = req.body || {};

  const hasRepo = Boolean(repoUrl && String(repoUrl).trim());
  const hasLogs = Boolean(
    (chatLogsText && chatLogsText.trim()) ||
      (docRevisionsText && docRevisionsText.trim()) ||
      (commitsText && commitsText.trim())
  );
  const hasMembers = Array.isArray(members) && members.some((m) => m.name?.trim() || m.handle?.trim());

  if (!hasRepo && !hasLogs) {
    return res.status(400).json({
      error: 'Provide a GitHub Repository URL or upload/paste chat, commit, or document logs.',
    });
  }

  try {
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
      id: `proj-${randomUUID().slice(0, 8)}`,
      isSample: false,
      createdAt: now,
      updatedAt: now,
      ...analyzed,
    };

    projectStore.save(project);
    return res.status(201).json({ project });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.get('/:id', (req, res) => {
  const project = projectStore.getById(req.params.id);
  if (!project) {
    return res.status(404).json({ error: 'Project workspace not found.' });
  }
  return res.json({ project });
});

router.patch('/:id/weights', async (req, res) => {
  const project = projectStore.getById(req.params.id);
  if (!project) {
    return res.status(404).json({ error: 'Project workspace not found.' });
  }

  const { weights } = req.body || {};
  try {
    const analyzed = await analyzeProjectPayload(
      {
        ...project.rawInput,
        skipGitHubFetch: true,
        isSampleInput: project.isSample,
        weights,
      },
      project.reports
    );

    const updated = {
      ...project,
      ...analyzed,
      updatedAt: new Date().toISOString(),
    };

    projectStore.save(updated);
    return res.json({ project: updated });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.patch('/:id/reports/:memberId', (req, res) => {
  const project = projectStore.getById(req.params.id);
  if (!project) {
    return res.status(404).json({ error: 'Project workspace not found.' });
  }

  const idx = project.reports.findIndex((r) => r.memberId === req.params.memberId);
  if (idx === -1) {
    return res.status(404).json({ error: 'Student report not found.' });
  }

  const { suggestedGradeBand, executiveSummary, strengths, areasForImprovement, instructorNotes } =
    req.body || {};
  const current = project.reports[idx];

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

  const nextReports = [...project.reports];
  nextReports[idx] = updatedReport;

  const updatedProject = {
    ...project,
    reports: nextReports,
    updatedAt: new Date().toISOString(),
  };

  projectStore.save(updatedProject);
  return res.json({ report: updatedReport, project: updatedProject });
});

router.delete('/:id', (req, res) => {
  const ok = projectStore.delete(req.params.id);
  if (!ok) {
    return res.status(404).json({ error: 'Project workspace not found.' });
  }
  return res.json({ deleted: true });
});

export default router;
