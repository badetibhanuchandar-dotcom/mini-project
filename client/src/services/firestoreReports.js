import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase';

const GROUPS_COLLECTION = 'groups';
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

function buildGroupDocument(project, user) {
  const members = (project.analytics?.members || []).map((m) => ({
    id: m.id,
    name: m.name,
    handle: m.handle,
    email: m.email || '',
    weightedIndex: m.weightedIndex,
    roleBadge: m.roleBadge?.label || 'Contributor',
    breakdown: m.breakdown,
    commitStats: m.commitStats,
    prStats: m.prStats,
    docStats: m.docStats,
    chatStats: m.chatStats,
    weeksActive: m.weeksActive,
  }));

  return stripUndefined({
    userId: user.uid,
    userEmail: user.email || '',
    groupId: project.id,
    groupName: project.projectName,
    courseCode: project.courseCode || 'Group Engineering Project',
    repoUrl: project.repoInfo?.normalizedUrl || '',
    weights: project.analytics?.weights || {},
    teamSummary: project.analytics?.teamSummary || {},
    members,
    memberCount: members.length,
    createdAt: project.createdAt || new Date().toISOString(),
    updatedAt: project.updatedAt || new Date().toISOString(),
    savedAt: serverTimestamp(),
  });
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
    dataSourceMode: project.dataSources?.mode || 'logs-only',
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
 * Saves group metadata, members, contribution metrics, and full evaluation report
 * to Cloud Firestore (`groups` and `reports` collections), scoped to the signed-in user.
 */
export async function saveAnalysisReportToFirestore(project, user) {
  if (!project || !project.id) {
    return { saved: false, reason: 'Missing project data.' };
  }
  if (!isFirebaseConfigured || !db) {
    return {
      saved: false,
      reason: 'Firebase environment variables are not configured.',
    };
  }
  if (!user || !user.uid) {
    return {
      saved: false,
      authRequired: true,
      reason: 'Sign in to save groups and contribution reports to Cloud Firestore.',
    };
  }

  try {
    const docId = `${user.uid}_${project.id}`;
    const groupPayload = buildGroupDocument(project, user);
    const reportPayload = buildReportDocument(project, user);

    await Promise.all([
      setDoc(doc(db, GROUPS_COLLECTION, docId), groupPayload, { merge: true }),
      setDoc(doc(db, REPORTS_COLLECTION, docId), reportPayload, { merge: true }),
    ]);

    return { saved: true, docId };
  } catch (err) {
    return {
      saved: false,
      reason: err?.message || 'Failed to save data to Cloud Firestore.',
    };
  }
}

/**
 * Fetches all saved groups, members, and contribution reports belonging to the active user
 * from Cloud Firestore.
 */
export async function fetchSavedReportsFromFirestore(user) {
  if (!isFirebaseConfigured || !db) {
    return {
      reports: [],
      authRequired: false,
      error: 'Firebase environment variables are missing. Add VITE_FIREBASE_* variables.',
    };
  }
  if (!user || !user.uid) {
    return { reports: [], authRequired: true, error: '' };
  }

  try {
    const [reportsSnap, groupsSnap] = await Promise.all([
      getDocs(query(collection(db, REPORTS_COLLECTION), where('userId', '==', user.uid))),
      getDocs(query(collection(db, GROUPS_COLLECTION), where('userId', '==', user.uid))),
    ]);

    const groupsById = new Map();
    groupsSnap.docs.forEach((snap) => {
      groupsById.set(snap.id, snap.data());
    });

    const reports = reportsSnap.docs
      .map((snap) => {
        const data = snap.data();
        const groupData = groupsById.get(snap.id);
        return {
          docId: snap.id,
          userId: data.userId || user.uid,
          userEmail: data.userEmail || '',
          projectId: data.projectId || snap.id,
          projectName: data.projectName || groupData?.groupName || 'Untitled Project',
          courseCode: data.courseCode || groupData?.courseCode || '',
          repoUrl: data.repoUrl || groupData?.repoUrl || '',
          dataSourceMode: data.dataSourceMode || '',
          teamSummary: data.teamSummary || groupData?.teamSummary || {},
          memberScores: data.memberScores || groupData?.members || [],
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
      error: err?.message || 'Could not load saved groups & reports from Cloud Firestore.',
    };
  }
}

/**
 * Fetches a single saved group/report snapshot directly from Cloud Firestore.
 */
export async function fetchSavedReportByIdFromFirestore(docId) {
  if (!isFirebaseConfigured || !db || !docId) {
    return { project: null, error: 'Firestore is not configured.' };
  }

  try {
    const snap = await getDoc(doc(db, REPORTS_COLLECTION, docId));
    if (!snap.exists()) {
      return { project: null, error: 'Report not found in Cloud Firestore.' };
    }
    const data = snap.data();
    return { project: data.projectSnapshot || null, error: '' };
  } catch (err) {
    return {
      project: null,
      error: err?.message || 'Failed to read report from Cloud Firestore.',
    };
  }
}

/**
 * Deletes a user-owned group and report document from Cloud Firestore.
 */
export async function deleteSavedReportFromFirestore(docId, user) {
  if (!isFirebaseConfigured || !db || !docId || !user?.uid) {
    return { deleted: false, error: 'Sign in and configure Firebase before deleting.' };
  }
  try {
    await Promise.all([
      deleteDoc(doc(db, REPORTS_COLLECTION, docId)),
      deleteDoc(doc(db, GROUPS_COLLECTION, docId)),
    ]);
    return { deleted: true, error: '' };
  } catch (err) {
    return {
      deleted: false,
      error: err?.message || 'Failed to delete document from Cloud Firestore.',
    };
  }
}
