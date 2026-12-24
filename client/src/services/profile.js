/**
 * Modular Cloud Firestore User Profile Service (`users/{uid}`)
 * Stores onboarding profile details and linked GitHub metadata.
 */

import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase';

const USERS_COLLECTION = 'users';

export const TEAM_ROLES = [
  'Frontend',
  'Backend',
  'Full Stack',
  'UI/UX',
  'AI/ML',
  'Testing',
  'Documentation',
  'Project Lead',
];

export function isProfileComplete(profile) {
  if (!profile) return false;
  const hasName = Boolean(profile.fullName && String(profile.fullName).trim());
  const hasRole = Boolean(profile.roleInTeam && String(profile.roleInTeam).trim());
  const hasGroup = Boolean(profile.groupName && String(profile.groupName).trim());
  const rollRequired = Boolean(profile.requireRollNumber);
  const hasRoll = !rollRequired || Boolean(profile.rollNumber && String(profile.rollNumber).trim());
  return hasName && hasRole && hasGroup && hasRoll;
}

export async function getUserProfile(uid) {
  if (!isFirebaseConfigured || !db || !uid) {
    return { profile: null, exists: false, error: '' };
  }

  try {
    const snap = await getDoc(doc(db, USERS_COLLECTION, uid));
    if (!snap.exists()) {
      return { profile: null, exists: false, error: '' };
    }
    return { profile: { uid, ...snap.data() }, exists: true, error: '' };
  } catch (err) {
    return {
      profile: null,
      exists: false,
      error: err?.message || 'Could not load user profile from Cloud Firestore.',
    };
  }
}

export async function saveUserProfile(user, profileInput) {
  if (!isFirebaseConfigured || !db || !user?.uid) {
    return { saved: false, profile: null, error: 'Firebase is not configured or user not signed in.' };
  }

  const cleanUsername = String(profileInput.githubUsername || '')
    .trim()
    .replace(/^@/, '');

  const payload = {
    uid: user.uid,
    email: user.email || '',
    fullName: String(profileInput.fullName || '').trim(),
    rollNumber: String(profileInput.rollNumber || '').trim(),
    requireRollNumber: Boolean(profileInput.requireRollNumber),
    roleInTeam: String(profileInput.roleInTeam || '').trim(),
    groupName: String(profileInput.groupName || '').trim(),
    githubUsername: cleanUsername,
    profileCompleted: true,
    updatedAt: serverTimestamp(),
  };

  if (profileInput.github !== undefined) {
    payload.github = profileInput.github;
  }

  try {
    const ref = doc(db, USERS_COLLECTION, user.uid);
    await setDoc(ref, payload, { merge: true });
    const refreshed = await getUserProfile(user.uid);
    return {
      saved: true,
      profile: refreshed.profile || { ...payload, updatedAt: new Date().toISOString() },
      error: '',
    };
  } catch (err) {
    return {
      saved: false,
      profile: null,
      error: err?.message || 'Failed to save user profile to Cloud Firestore.',
    };
  }
}

export async function saveGithubConnectionToProfile(user, githubInfo) {
  if (!isFirebaseConfigured || !db || !user?.uid) {
    return { saved: false, error: 'Firebase is not configured or user not signed in.' };
  }

  try {
    const ref = doc(db, USERS_COLLECTION, user.uid);
    const updateData = {
      uid: user.uid,
      email: user.email || '',
      github: githubInfo || null,
      updatedAt: serverTimestamp(),
    };
    if (githubInfo?.username) {
      updateData.githubUsername = githubInfo.username;
    }
    await setDoc(ref, updateData, { merge: true });
    const refreshed = await getUserProfile(user.uid);
    return { saved: true, profile: refreshed.profile, error: '' };
  } catch (err) {
    return {
      saved: false,
      error: err?.message || 'Failed to update GitHub connection in Cloud Firestore.',
    };
  }
}
