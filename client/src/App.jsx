import React, { useEffect, useState } from 'react';
import { api } from './api/client';
import Navbar from './components/Navbar';
import SetupPage from './components/SetupPage';
import DashboardPage from './components/DashboardPage';

export default function App() {
  const [view, setView] = useState('setup');
  const [projects, setProjects] = useState([]);
  const [activeProject, setActiveProject] = useState(null);
  const [loadingSample, setLoadingSample] = useState(false);
  const [globalError, setGlobalError] = useState('');

  async function refreshProjectList() {
    try {
      const { projects: list } = await api.listProjects();
      setProjects(list || []);
    } catch {
      // Backend might still be starting on initial render
    }
  }

  useEffect(() => {
    refreshProjectList();
  }, []);

  async function handleLoadSample() {
    setLoadingSample(true);
    setGlobalError('');
    try {
      const { project } = await api.loadSampleProject();
      setActiveProject(project);
      setView('dashboard');
      await refreshProjectList();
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
  }

  async function handleUpdateWeights(id, weights) {
    const { project } = await api.updateWeights(id, weights);
    setActiveProject(project);
    await refreshProjectList();
  }

  async function handleSaveReport(memberId, reportPatch) {
    if (!activeProject) return;
    const { project } = await api.updateReport(activeProject.id, memberId, reportPatch);
    setActiveProject(project);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar
        view={view}
        setView={setView}
        projects={projects}
        activeProject={activeProject}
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
        {view === 'setup' || !activeProject ? (
          <SetupPage
            onProjectAnalyzed={handleProjectAnalyzed}
            onLoadSample={handleLoadSample}
            loadingSample={loadingSample}
          />
        ) : (
          <DashboardPage
            project={activeProject}
            onUpdateWeights={handleUpdateWeights}
            onSaveReport={handleSaveReport}
          />
        )}
      </main>
    </div>
  );
}
