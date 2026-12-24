/**
 * Modular Firebase Authentication Service (Email/Password, Google, GitHub + Account Linking)
 *
 * ============================================================================
 * FIREBASE CONSOLE & GITHUB OAUTH APP SETUP INSTRUCTIONS
 * ============================================================================
 * 1. Firebase Console -> Authentication -> Sign-in method:
 *    - Enable "Email/Password"
 *    - Enable "Google"
 *    - Enable "GitHub":
 *      a) Go to GitHub -> Settings -> Developer settings -> OAuth Apps -> New OAuth App.
 *      b) Set Homepage URL to: https://mini-project-alpha-rouge.vercel.app
 *      c) Set Authorization callback URL to EXACTLY:
 *           https://group-analyzer.firebaseapp.com/__/auth/handler
 *      d) Copy the GitHub Client ID and Client Secret into Firebase Console ->
 *         Authentication -> Sign-in method -> GitHub (never put Client Secret in frontend code).
 * 2. Firebase Console -> Authentication -> Settings -> Authorized domains:
 *    - Ensure `localhost` and `mini-project-alpha-rouge.vercel.app` are listed.
 * ============================================================================
 */

import {
  GoogleAuthProvider,
  GithubAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  linkWithPopup,
  unlink,
  signOut,
  onAuthStateChanged,
  getAdditionalUserInfo,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../firebase';

export function formatAuthError(err) {
  const code = err?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Sign-in popup was closed before completing. You can try again anytime.';
    case 'auth/credential-already-in-use':
      return 'This GitHub account is already linked to another ContribAI user. Sign in with GitHub directly or use a different GitHub account.';
    case 'auth/provider-already-linked':
      return 'A GitHub account is already linked to your profile.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with the same email using another sign-in method (Email or Google). Sign in with that method first, then link GitHub in Profile Settings.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized in Firebase Auth. Add it in Firebase Console -> Authentication -> Settings -> Authorized domains.';
    case 'auth/operation-not-allowed':
      return 'This sign-in provider is not enabled yet in Firebase Console -> Authentication -> Sign-in method.';
    default:
      return err?.message || 'Authentication failed. Please try again.';
  }
}

function ensureAuthReady() {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase is not configured. Check your VITE_FIREBASE_* environment variables.');
  }
}

export function subscribeToAuth(callback) {
  if (!isFirebaseConfigured || !auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function signInWithEmail(email, password) {
  ensureAuthReady();
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function signUpWithEmail(fullName, email, password) {
  ensureAuthReady();
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (fullName && fullName.trim()) {
    await updateProfile(cred.user, { displayName: fullName.trim() });
  }
  return cred;
}

export async function signInWithGoogle() {
  ensureAuthReady();
  const provider = new GoogleAuthProvider();
  return signInWithPopup(auth, provider);
}

function buildGithubProvider(includeRepoScope = true) {
  const provider = new GithubAuthProvider();
  provider.addScope('read:user');
  if (includeRepoScope) {
    provider.addScope('repo');
  }
  return provider;
}

export function extractGithubProfileFromResult(result) {
  const additional = getAdditionalUserInfo(result);
  const githubProviderData = result?.user?.providerData?.find(
    (p) => p.providerId === 'github.com'
  );
  const profileObj = additional?.profile || {};
  const username =
    additional?.username ||
    profileObj.login ||
    githubProviderData?.displayName ||
    '';

  return {
    username,
    uid: githubProviderData?.uid || String(profileObj.id || ''),
    avatarUrl: profileObj.avatar_url || githubProviderData?.photoURL || result?.user?.photoURL || '',
    profileUrl: username ? `https://github.com/${username}` : '',
    connectedAt: new Date().toISOString(),
  };
}

export async function signInWithGitHub(includeRepoScope = true) {
  ensureAuthReady();
  const provider = buildGithubProvider(includeRepoScope);
  const result = await signInWithPopup(auth, provider);
  const githubInfo = extractGithubProfileFromResult(result);
  return { result, githubInfo };
}

export async function linkGitHubAccount(includeRepoScope = true) {
  ensureAuthReady();
  if (!auth.currentUser) {
    throw new Error('You must be signed in before linking a GitHub account.');
  }
  if (isGitHubProviderLinked(auth.currentUser)) {
    const err = new Error('GitHub is already linked to this account.');
    err.code = 'auth/provider-already-linked';
    throw err;
  }

  const provider = buildGithubProvider(includeRepoScope);
  const result = await linkWithPopup(auth.currentUser, provider);
  const githubInfo = extractGithubProfileFromResult(result);
  return { result, githubInfo };
}

export async function unlinkGitHubAccount() {
  ensureAuthReady();
  if (!auth.currentUser) {
    throw new Error('No signed-in user found.');
  }
  return unlink(auth.currentUser, 'github.com');
}

export function isGitHubProviderLinked(user) {
  return Boolean(
    user?.providerData?.some((provider) => provider.providerId === 'github.com')
  );
}

export async function signOutUser() {
  if (!auth) return;
  return signOut(auth);
}
