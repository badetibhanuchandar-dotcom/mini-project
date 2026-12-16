import React, { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from './firebase';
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
import AuthModal from './components/AuthModal';

export default function App() {
  const [view, setView] = useState('setup');
  const [projects, setProjects] = useState([]);
  const [activeProject, setActiveProject] = useState(null);
  const [loadingSample, setLoadingSample] = useState(false);
  const [globalError, setGlobalError] = useState('');

  // Firebase Auth state
  const [user, setUser] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const activeProjectRef = useRef(null);

  // Firestore Saved Reports state
  const [savedReports, setSavedReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [reportsError, setReportsError] = useState('');
  const [firestoreSync, setFirestoreSync] = useState({ status: 'idle', message: '' });

  useEffect(() => {
    activeProjectRef.current = activeProject;
  }, [activeProject]);

  async function refreshProjectList() {
    try {
      const { projects: list } = await api.listProjects();
      setProjects(list || []);
    } catch {
      // Backend might still be starting on initial render
    }
  }

  async function refreshSavedReports(targetUser = user) {
    if (!targetUser) {
      setSavedReports([]);
      setReportsError('');
      return;
    }
    setLoadingReports(true);
    try {
      const { reports, error } = await fetchSavedReportsFromFirestore(targetUser);
      setSavedReports(reports || []);
      setReportsError(error || '');
    } finally {
      setLoadingReports(false);
    }
  }

  async function persistToFirestore(project, targetUser = user) {
    if (!project) return;
    if (!targetUser) {
      setFirestoreSync({
        status: 'auth-required',
        message: 'Sign in to save this report to Firestore.',
      });
      return;
    }
    setFirestoreSync({ status: 'saving', message: '' });
    const result = await saveAnalysisReportToFirestore(project, targetUser);
    if (result.saved) {
      setFirestoreSync({ status: 'saved', message: '' });
      await refreshSavedReports(targetUser);
    } else {
      setFirestoreSync({
        status: 'error',
        message: result.reason || 'Could not sync report to Firestore.',
      });
    }
  }

  useEffect(() => {
    refreshProjectList();

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser || null);
      if (nextUser) {
        await refreshSavedReports(nextUser);
        if (activeProjectRef.current) {
          await persistToFirestore(activeProjectRef.current, nextUser);
        }
      } else {
        setSavedReports([]);
        setReportsError('');
        if (activeProjectRef.current) {
          setFirestoreSync({
            status: 'auth-required',
            message: 'Sign in to save this report to Firestore.',
          });
        } else {
          setFirestoreSync({ status: 'idle', message: '' });
        }
      }
    });

    return () => unsubscribe();
  }, []);

  async function handleSignOut() {
    setGlobalError('');
    try {
      await signOut(auth);
      setSavedReports([]);
      setFirestoreSync({ status: 'auth-required', message: '' });
    } catch (err) {
      setGlobalError(err.message || 'Sign out failed.');
    }
  }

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
      setFirestoreSync({ status: 'saved', message: '' });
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
    const ok = await deleteSavedReportFromFirestore(docId, user);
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
        user={user}
        onOpenAuth={() => setAuthModalOpen(true)}
        onSignOut={handleSignOut}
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
            user={user}
            savedReports={savedReports}
            loading={loadingReports}
            error={reportsError}
            activeProjectId={activeProject?.id}
            onOpenAuth={() => setAuthModalOpen(true)}
            onOpenReport={handleOpenSavedReport}
            onRefresh={() => refreshSavedReports(user)}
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
            onOpenAuth={() => setAuthModalOpen(true)}
            onUpdateWeights={handleUpdateWeights}
            onSaveReport={handleSaveReport}
          />
        )}
      </main>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}
