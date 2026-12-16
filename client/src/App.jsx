import React, { useEffect, useState } from 'react';
import { api } from './api/client';
import {
  saveAnalysisReportToFirestore,
  fetchSavedReportsFromFirestore,
  deleteSavedReportFromFirestore,
} from './services/firestoreReports';
import Navbar from './components/Navbar';
import SetupPage from './components/SetupPage';
import DashboardPage from './components/DashboardPage';
import SavedReportsPanel from './components/SavedReportsPanel';

export default function App() {
  const [view, setView] = useState('setup');
  const [projects, setProjects] = useState([]);
  const [activeProject, setActiveProject] = useState(null);
  const [loadingSample, setLoadingSample] = useState(false);
  const [globalError, setGlobalError] = useState('');

  // Firestore Saved Reports state
  const [savedReports, setSavedReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [reportsError, setReportsError] = useState('');
  const [firestoreSync, setFirestoreSync] = useState({ status: 'idle', message: '' });

  async function refreshProjectList() {
    try {
      const { projects: list } = await api.listProjects();
      setProjects(list || []);
    } catch {
      // Backend might still be starting on initial render
    }
  }

  async function refreshSavedReports() {
    setLoadingReports(true);
    try {
      const { reports, error } = await fetchSavedReportsFromFirestore();
      setSavedReports(reports || []);
      setReportsError(error || '');
    } finally {
      setLoadingReports(false);
    }
  }

  async function persistToFirestore(project) {
    setFirestoreSync({ status: 'saving', message: '' });
    const result = await saveAnalysisReportToFirestore(project);
    if (result.saved) {
      setFirestoreSync({ status: 'saved', message: '' });
      await refreshSavedReports();
    } else {
      setFirestoreSync({
        status: 'error',
        message: result.reason || 'Could not sync report to Firestore.',
      });
    }
  }

  useEffect(() => {
    refreshProjectList();
    refreshSavedReports();
  }, []);

  async function handleLoadSample() {
    setLoadingSample(true);
    setGlobalError('');
    try {
      const { project } = await api.loadSampleProject();
      setActiveProject(project);
      setView('dashboard');
      await refreshProjectList();
      await persistToFirestore(project);
    } catch (err) {
      setGlobalError(err.message);
    } finally {
      setLoadingSample(false);
    }
  }

  async function handleSelectProject(id) {
    setGlobalError('');
    try {
      const { project } = await api.getProject(id);
      setActiveProject(project);
      setView('dashboard');
    } catch (err) {
      setGlobalError(err.message);
    }
  }

  async function handleProjectAnalyzed(project) {
    setActiveProject(project);
    setView('dashboard');
    await refreshProjectList();
    await persistToFirestore(project);
  }

  async function handleUpdateWeights(id, weights) {
    const { project } = await api.updateWeights(id, weights);
    setActiveProject(project);
    await refreshProjectList();
    await persistToFirestore(project);
  }

  async function handleSaveReport(memberId, reportPatch) {
    if (!activeProject) return;
    const { project } = await api.updateReport(activeProject.id, memberId, reportPatch);
    setActiveProject(project);
    await persistToFirestore(project);
  }

  async function handleOpenSavedReport(item) {
    setGlobalError('');
    if (item.projectSnapshot) {
      setActiveProject(item.projectSnapshot);
      setView('dashboard');
      return;
    }
    try {
      const { project } = await api.getProject(item.projectId);
      setActiveProject(project);
      setView('dashboard');
    } catch (err) {
      setGlobalError(err.message || 'Could not open saved report.');
    }
  }

  async function handleDeleteSavedReport(docId) {
    const ok = await deleteSavedReportFromFirestore(docId);
    if (ok) {
      setSavedReports((prev) => prev.filter((r) => r.docId !== docId));
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar
        view={view}
        setView={setView}
        projects={projects}
        activeProject={activeProject}
        savedReportsCount={savedReports.length}
        onSelectProject={handleSelectProject}
        onLoadSample={handleLoadSample}
        loadingSample={loadingSample}
      />

      {globalError && (
        <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {globalError}
          </div>
        </div>
      )}

      <main className="pb-16">
        {view === 'reports' ? (
          <SavedReportsPanel
            savedReports={savedReports}
            loading={loadingReports}
            error={reportsError}
            activeProjectId={activeProject?.id}
            onOpenReport={handleOpenSavedReport}
            onRefresh={refreshSavedReports}
            onDeleteReport={handleDeleteSavedReport}
          />
        ) : view === 'setup' || !activeProject ? (
          <SetupPage
            onProjectAnalyzed={handleProjectAnalyzed}
            onLoadSample={handleLoadSample}
            loadingSample={loadingSample}
          />
        ) : (
          <DashboardPage
            project={activeProject}
            firestoreSync={firestoreSync}
            onUpdateWeights={handleUpdateWeights}
            onSaveReport={handleSaveReport}
          />
        )}
      </main>
    </div>
  );
}
