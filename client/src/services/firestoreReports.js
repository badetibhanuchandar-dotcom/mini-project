import {
  collection,
  doc,
  setDoc,
  getDocs,
  deleteDoc,
  query,
  orderBy,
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

function buildReportDocument(project) {
  const memberScores = (project.analytics?.members || []).map((m) => ({
    id: m.id,
    name: m.name,
    handle: m.handle,
    weightedIndex: m.weightedIndex,
    roleBadge: m.roleBadge?.label || 'Contributor',
    breakdown: m.breakdown,
  }));

  return stripUndefined({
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
 * to the Firestore `reports` collection.
 */
export async function saveAnalysisReportToFirestore(project) {
  if (!project || !project.id) {
    return { saved: false, reason: 'Missing project data.' };
  }
  if (!isFirebaseConfigured) {
    return { saved: false, reason: 'Firebase is not configured.' };
  }

  try {
    const docRef = doc(db, REPORTS_COLLECTION, project.id);
    const payload = buildReportDocument(project);
    await setDoc(docRef, payload, { merge: true });
    return { saved: true, docId: project.id };
  } catch (err) {
    return {
      saved: false,
      reason: err.message || 'Failed to save report to Firestore.',
    };
  }
}

/**
 * Loads all saved project analyses from the Firestore `reports` collection.
 */
export async function fetchSavedReportsFromFirestore() {
  if (!isFirebaseConfigured) {
    return { reports: [], error: 'Firebase is not configured.' };
  }

  try {
    const q = query(
      collection(db, REPORTS_COLLECTION),
      orderBy('updatedAt', 'desc')
    );
    const snapshot = await getDocs(q);
    const reports = snapshot.docs.map((snap) => {
      const data = snap.data();
      return {
        docId: snap.id,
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
    });
    return { reports, error: '' };
  } catch (err) {
    return {
      reports: [],
      error: err.message || 'Could not load saved reports from Firestore.',
    };
  }
}

/**
 * Deletes a saved report document from Firestore `reports` collection.
 */
export async function deleteSavedReportFromFirestore(docId) {
  if (!isFirebaseConfigured || !docId) return false;
  try {
    await deleteDoc(doc(db, REPORTS_COLLECTION, docId));
    return true;
  } catch {
    return false;
  }
}

