import React, { useEffect, useRef, useState } from 'react';
import { Loader2, GraduationCap } from 'lucide-react';
import { isFirebaseConfigured } from './firebase';
import { api } from './api/client';
import {
  subscribeToAuth,
  signOutUser,
  isGitHubProviderLinked,
} from './services/auth';
import {
  getUserProfile,
  saveGithubConnectionToProfile,
  isProfileComplete,
} from './services/profile';
import {
  saveAnalysisReportToFirestore,
  fetchSavedReportsFromFirestore,
  fetchSavedReportByIdFromFirestore,
  deleteSavedReportFromFirestore,
} from './services/firestoreReports';
import Navbar, { BottomNavBar } from './components/Navbar';
import SetupPage from './components/SetupPage';
import DashboardPage from './components/DashboardPage';
import SavedReportsPanel from './components/SavedReportsPanel';
import ProfileSetup from './components/ProfileSetup';
import AuthScreen from './components/AuthScreen';
import AuthModal from './components/AuthModal';

export default function App() {
  const [view, setView] = useState('setup');
  const [activeProject, setActiveProject] = useState(null);
  const [globalError, setGlobalError] = useState('');

  // Firebase Auth & Onboarding Profile state
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [userProfile, setUserProfile] = useState(null);
  const [profileChecking, setProfileChecking] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const activeProjectRef = useRef(null);

  // Cloud Firestore Groups & Reports state
  const [savedReports, setSavedReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [deletingDocId, setDeletingDocId] = useState(null);
  const [openingDocId, setOpeningDocId] = useState(null);
  const [reportsError, setReportsError] = useState('');
  const [firestoreSync, setFirestoreSync] = useState({ status: 'idle', message: '' });

  useEffect(() => {
    activeProjectRef.current = activeProject;
  }, [activeProject]);

  async function refreshSavedReports(targetUser = user) {
    if (!isFirebaseConfigured || !targetUser) {
      setSavedReports([]);
      return;
    }
    setLoadingReports(true);
    setReportsError('');
    try {
      const { reports, error } = await fetchSavedReportsFromFirestore(targetUser);
      setSavedReports(reports || []);
      setReportsError(error || '');
    } catch (err) {
      setReportsError(err?.message || 'Failed to load groups and reports from Cloud Firestore.');
    } finally {
      setLoadingReports(false);
    }
  }

  async function persistToFirestore(project, targetUser = user) {
    if (!project) return;
    if (!isFirebaseConfigured) {
      setFirestoreSync({
        status: 'error',
        message: 'Firebase env vars missing. Set VITE_FIREBASE_* variables.',
      });
      return;
    }
    if (!targetUser) {
      setFirestoreSync({
        status: 'auth-required',
        message: 'Sign in to save this group & report to Cloud Firestore.',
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
        message: result.reason || 'Could not sync data to Cloud Firestore.',
      });
    }
  }

  async function loadUserProfileAndReports(signedInUser) {
    setProfileChecking(true);
    try {
      const [{ profile, error }] = await Promise.all([
        getUserProfile(signedInUser.uid),
        refreshSavedReports(signedInUser),
      ]);
      if (error) {
        setGlobalError(error);
      }
      setUserProfile(profile);
    } finally {
      setProfileChecking(false);
    }
  }

  useEffect(() => {
    const unsubscribe = subscribeToAuth(async (nextUser) => {
      setUser(nextUser || null);
      setAuthChecking(false);

      if (nextUser) {
        await loadUserProfileAndReports(nextUser);
        if (activeProjectRef.current) {
          await persistToFirestore(activeProjectRef.current, nextUser);
        }
      } else {
        setUserProfile(null);
        setSavedReports([]);
        setReportsError('');
        setActiveProject(null);
        setView('setup');
        setFirestoreSync({ status: 'idle', message: '' });
      }
    });

    return () => unsubscribe();
  }, []);

  async function handleAuthSuccess({ user: signedInUser, provider, githubInfo }) {
    if (provider === 'github.com' && githubInfo?.username && signedInUser) {
      const { profile } = await saveGithubConnectionToProfile(signedInUser, githubInfo);
      if (profile) setUserProfile(profile);
    }
  }

  async function handleSignOut() {
    setGlobalError('');
    try {
      await signOutUser();
      setUserProfile(null);
      setSavedReports([]);
      setActiveProject(null);
      setView('setup');
    } catch (err) {
      setGlobalError(err?.message || 'Sign out failed.');
    }
  }

  function handleProfileSaved(savedProfile, options = {}) {
    setUserProfile(savedProfile);
    if (!options.stayOnPage) {
      setView('setup');
    }
  }

  async function handleSelectProject(projectId) {
    setGlobalError('');
    const matched = savedReports.find((r) => r.projectId === projectId);
    if (matched) {
      await handleOpenSavedReport(matched);
    }
  }

  async function handleProjectAnalyzed(project) {
    setActiveProject(project);
    setView('dashboard');
    await persistToFirestore(project);
  }

  async function handleUpdateWeights(id, weights) {
    setGlobalError('');
    try {
      const { project } = await api.updateWeights(id, weights, activeProject);
      setActiveProject(project);
      await persistToFirestore(project);
    } catch (err) {
      setGlobalError(err.message || 'Could not recalculate rubric weights.');
    }
  }

  async function handleSaveReport(memberId, reportPatch) {
    if (!activeProject) return;
    setGlobalError('');
    try {
      const { project } = await api.updateReport(
        activeProject.id,
        memberId,
        reportPatch,
        activeProject
      );
      setActiveProject(project);
      await persistToFirestore(project);
    } catch (err) {
      setGlobalError(err.message || 'Could not save report edits.');
    }
  }

  async function handleOpenSavedReport(item) {
    setGlobalError('');
    setReportsError('');
    if (item.projectSnapshot) {
      setActiveProject(item.projectSnapshot);
      setFirestoreSync({ status: 'saved', message: '' });
      setView('dashboard');
      return;
    }

    setOpeningDocId(item.docId);
    try {
      const { project, error } = await fetchSavedReportByIdFromFirestore(item.docId);
      if (project) {
        setActiveProject(project);
        setFirestoreSync({ status: 'saved', message: '' });
        setView('dashboard');
      } else {
        setReportsError(error || 'Could not open saved report from Cloud Firestore.');
      }
    } finally {
      setOpeningDocId(null);
    }
  }

  async function handleDeleteSavedReport(docId) {
    setDeletingDocId(docId);
    setReportsError('');
    try {
      const { deleted, error } = await deleteSavedReportFromFirestore(docId, user);
      if (deleted) {
        setSavedReports((prev) => prev.filter((r) => r.docId !== docId));
      } else if (error) {
        setReportsError(error);
      }
    } finally {
      setDeletingDocId(null);
    }
  }

  // 1. Auth session check loader
  if (authChecking) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 text-white">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600/20 text-indigo-400 ring-1 ring-indigo-500/30">
          <GraduationCap className="h-6 w-6" />
        </div>
        <div className="mt-4 flex items-center gap-2 text-sm font-medium text-slate-300">
          <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
          Initializing ContribAI session...
        </div>
      </div>
    );
  }

  // 2. Start interface with Sign-In screen when no user is signed in
  if (!user) {
    return <AuthScreen onSuccess={handleAuthSuccess} />;
  }

  // 3. Profile lookup loader right after sign-in
  if (profileChecking) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 text-slate-700">
        <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
        <p className="mt-3 text-sm font-medium">Loading your profile from Cloud Firestore...</p>
      </div>
    );
  }

  const onboardingRequired = !isProfileComplete(userProfile);

  function handlePointerMove(e) {
    const card = e.target?.closest?.('.interactive-card, .interactive-card-dark');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
    card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
  }

  return (
    <div
      onPointerMove={handlePointerMove}
      className="min-h-screen overflow-x-hidden bg-[#f4f7fb] text-[#0b1f3a]"
    >
      <Navbar
        setView={setView}
        projects={savedReports}
        activeProject={activeProject}
        user={user}
        userProfile={userProfile}
        onboardingRequired={onboardingRequired}
        onOpenAuth={() => setAuthModalOpen(true)}
        onSignOut={handleSignOut}
        onSelectProject={handleSelectProject}
      />

      {globalError && (
        <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {globalError}
          </div>
        </div>
      )}

      <main className="pb-24 sm:pb-28">
        {onboardingRequired ? (
          <ProfileSetup
            user={user}
            profile={userProfile}
            mode="onboarding"
            onProfileSaved={handleProfileSaved}
          />
        ) : view === 'profile' ? (
          <ProfileSetup
            user={user}
            profile={userProfile}
            mode="settings"
            onProfileSaved={handleProfileSaved}
          />
        ) : view === 'reports' ? (
          <SavedReportsPanel
            user={user}
            savedReports={savedReports}
            loading={loadingReports}
            deletingDocId={deletingDocId}
            openingDocId={openingDocId}
            error={reportsError}
            activeProjectId={activeProject?.id}
            onOpenAuth={() => setAuthModalOpen(true)}
            onOpenReport={handleOpenSavedReport}
            onRefresh={() => refreshSavedReports(user)}
            onDeleteReport={handleDeleteSavedReport}
          />
        ) : view === 'setup' ? (
          <SetupPage
            userProfile={userProfile}
            isGithubLinked={isGitHubProviderLinked(user) || Boolean(userProfile?.github?.username)}
            onOpenProfile={() => setView('profile')}
            onProjectAnalyzed={handleProjectAnalyzed}
          />
        ) : (
          <DashboardPage
            project={activeProject}
            firestoreSync={firestoreSync}
            isGithubLinked={isGitHubProviderLinked(user) || Boolean(userProfile?.github?.username)}
            savedReportsCount={savedReports.length}
            onOpenAuth={() => setAuthModalOpen(true)}
            onGoToSetup={() => setView('setup')}
            onGoToProfile={() => setView('profile')}
            onGoToReports={() => setView('reports')}
            onUpdateWeights={handleUpdateWeights}
            onSaveReport={handleSaveReport}
          />
        )}
      </main>

      <BottomNavBar
        view={onboardingRequired ? 'profile' : view}
        setView={setView}
        savedReportsCount={savedReports.length}
        onboardingRequired={onboardingRequired}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}
