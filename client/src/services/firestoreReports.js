import {
  collection,
  doc,
  setDoc,
  getDocs,
  deleteDoc,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase';

const REPORTS_COLLECTION = 'reports';

function stripUndefined(value) {
  if (Array.isArray(value)) {
    return value.map(stripUndefined);
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out;
  }
  return value;
}

function toIsoTimestamp(val) {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (typeof val?.toDate === 'function') return val.toDate().toISOString();
  return new Date().toISOString();
}

function buildReportDocument(project, user) {
  const memberScores = (project.analytics?.members || []).map((m) => ({
    id: m.id,
    name: m.name,
    handle: m.handle,
    weightedIndex: m.weightedIndex,
    roleBadge: m.roleBadge?.label || 'Contributor',
    breakdown: m.breakdown,
  }));

  return stripUndefined({
    userId: user.uid,
    userEmail: user.email || '',
    userName: user.displayName || user.email || 'User',
    projectId: project.id,
    projectName: project.projectName,
    courseCode: project.courseCode || 'Group Engineering Project',
    repoUrl: project.repoInfo?.normalizedUrl || '',
    isSample: Boolean(project.isSample),
    dataSourceMode: project.dataSources?.mode || 'log-derived',
    teamSummary: project.analytics?.teamSummary || {},
    memberScores,
    reports: project.reports || [],
    projectSnapshot: project,
    createdAt: project.createdAt || new Date().toISOString(),
    updatedAt: project.updatedAt || new Date().toISOString(),
    savedAt: serverTimestamp(),
  });
}

/**
 * Automatically saves an analysis report, team member scores, and timestamps
 * scoped to the signed-in user in the Firestore `reports` collection.
 */
export async function saveAnalysisReportToFirestore(project, user) {
  if (!project || !project.id) {
    return { saved: false, reason: 'Missing project data.' };
  }
  if (!user || !user.uid) {
    return {
      saved: false,
      authRequired: true,
      reason: 'Sign in to save this report to your Firestore history.',
    };
  }
  if (!isFirebaseConfigured) {
    return { saved: false, reason: 'Firebase is not configured.' };
  }

  try {
    const docId = `${user.uid}_${project.id}`;
    const docRef = doc(db, REPORTS_COLLECTION, docId);
    const payload = buildReportDocument(project, user);
    await setDoc(docRef, payload, { merge: true });
    return { saved: true, docId };
  } catch (err) {
    return {
      saved: false,
      reason: err.message || 'Failed to save report to Firestore.',
    };
  }
}

/**
 * Loads all saved project analyses belonging to the currently signed-in user.
 */
export async function fetchSavedReportsFromFirestore(user) {
  if (!user || !user.uid) {
    return { reports: [], authRequired: true, error: '' };
  }
  if (!isFirebaseConfigured) {
    return { reports: [], authRequired: false, error: 'Firebase is not configured.' };
  }

  try {
    const q = query(
      collection(db, REPORTS_COLLECTION),
      where('userId', '==', user.uid)
    );
    const snapshot = await getDocs(q);
    const reports = snapshot.docs
      .map((snap) => {
        const data = snap.data();
        return {
          docId: snap.id,
          userId: data.userId || user.uid,
          userEmail: data.userEmail || '',
          projectId: data.projectId || snap.id,
          projectName: data.projectName || 'Untitled Project',
          courseCode: data.courseCode || '',
          repoUrl: data.repoUrl || '',
          isSample: Boolean(data.isSample),
          dataSourceMode: data.dataSourceMode || '',
          teamSummary: data.teamSummary || {},
          memberScores: data.memberScores || [],
          reports: data.reports || [],
          projectSnapshot: data.projectSnapshot || null,
          createdAt: toIsoTimestamp(data.createdAt),
          updatedAt: toIsoTimestamp(data.updatedAt || data.savedAt),
        };
      })
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

    return { reports, authRequired: false, error: '' };
  } catch (err) {
    return {
      reports: [],
      authRequired: false,
      error: err.message || 'Could not load saved reports from Firestore.',
    };
  }
}

/**
 * Deletes a user-owned saved report document from Firestore `reports` collection.
 */
export async function deleteSavedReportFromFirestore(docId, user) {
  if (!isFirebaseConfigured || !docId || !user?.uid) return false;
  try {
    await deleteDoc(doc(db, REPORTS_COLLECTION, docId));
    return true;
  } catch {
    return false;
  }
}
