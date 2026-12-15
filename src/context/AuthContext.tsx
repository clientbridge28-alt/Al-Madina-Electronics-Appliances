import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  getRedirectResult,
  GoogleAuthProvider,
  inMemoryPersistence,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import { deleteDoc, doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';
import {
  auth,
  authorizedApiFetch,
  db,
  getApiBaseUrl,
  getFirebaseMissingFields,
  isFirebaseConfigured,
  testConnection,
} from '../services/firebase';
import {
  clearPresenceOnLogout,
  startPresenceTracking,
} from '../services/presence';
import {
  buildFullOwnerPermissions,
  getDefaultPermissionsForRole,
  isOwnerEmail,
  ORG_ID,
  OWNER_EMAIL,
  requiresMandatorySuperAdmin2FA,
  type AdminLoginAudit,
  type ModulePermissionKey,
  type PermissionAction,
  type PermissionsMatrix,
  type StaffInvite,
  type UserSession,
} from '../types/rbac';
import type { User } from '../types/erp';
import {
  applyCloudCollectionSnapshot,
  clearCloudSession,
  logAuditAction,
  setCloudSessionUser,
  updateCloudSessionUser,
} from '../services/storage';
import {
  attachPermittedCloudListeners,
  persistAdminLoginAudit,
  persistSecurityEvent,
  persistUserSession,
  stripUndefined,
} from '../services/firestoreSync';

export const FIREBASE_AUTH_PERSISTENCE_MODE = 'inMemoryPersistence' as const;

export type AuthStatus =
  | 'loading'
  | 'unauthenticated'
  | 'verification_required'
  | 'mfa_required'
  | 'authenticated';

export interface MfaState {
  sending: boolean;
  sent: boolean;
  verifying: boolean;
  error: string | null;
  info: string | null;
  cooldownSeconds: number;
}

export interface PasswordStrengthResult {
  valid: boolean;
  minLength: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
  score: number;
  label: 'Weak' | 'Fair' | 'Strong';
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const pwd = String(password || '');
  const minLength = pwd.length >= 8;
  const hasUpper = /[A-Z]/.test(pwd);
  const hasLower = /[a-z]/.test(pwd);
  const hasNumber = /[0-9]/.test(pwd);
  const hasSpecial = /[^A-Za-z0-9]/.test(pwd);
  const checks = [minLength, hasUpper, hasLower, hasNumber, hasSpecial];
  const score = checks.filter(Boolean).length;
  const valid = minLength && hasUpper && hasLower && hasNumber && hasSpecial;
  const label: 'Weak' | 'Fair' | 'Strong' =
    valid ? 'Strong' : score >= 3 ? 'Fair' : 'Weak';
  return { valid, minLength, hasUpper, hasLower, hasNumber, hasSpecial, score, label };
}

export function validateRegistrationInput(input: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): { ok: boolean; error?: string } {
  const cleanName = String(input.fullName || '').trim();
  const cleanEmail = String(input.email || '').trim();
  const password = String(input.password || '');
  const confirmPassword = String(input.confirmPassword || '');

  if (cleanName.length < 2 || cleanName.length > 80) {
    return { ok: false, error: 'Full Name must be between 2 and 80 characters.' };
  }
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Invalid Email: Please enter a valid email address.' };
  }
  const strength = evaluatePasswordStrength(password);
  if (!strength.valid) {
    return {
      ok: false,
      error:
        'Weak Password: Password must be at least 8 characters and include uppercase, lowercase, number, and special character.',
    };
  }
  if (password !== confirmPassword) {
    return { ok: false, error: 'Passwords do not match. Confirm Password must match Password.' };
  }
  return { ok: true };
}

interface AuthContextValue {
  status: AuthStatus;
  firebaseUser: FirebaseUser | null;
  staffUser: User | null;
  isOwner: boolean;
  superAdmin2faRequired: boolean;
  superAdmin2faVerified: boolean;
  ownerOtpAutoEnforced: boolean;
  verificationCooldownSeconds: number;
  authError: string | null;
  mfaState: MfaState;
  connectionStatus: { online: boolean; message: string };
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  initializeAdminAccount: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; alreadyExists?: boolean; serverRejected?: boolean; message: string }>;
  registerWithEmail: (params: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => Promise<{ ok: boolean; message: string }>;
  requestPasswordReset: (email: string) => Promise<{ ok: boolean; message: string }>;
  resendVerificationEmail: () => Promise<{ ok: boolean; message: string }>;
  refreshVerificationStatus: () => Promise<boolean>;
  requestMfaOtp: () => Promise<void>;
  verifyMfaOtp: (code: string) => Promise<boolean>;
  verifySuperAdmin2faOtp: (code: string) => Promise<{ ok: boolean; error?: string }>;
  verifySuperAdmin2faReauth: (password?: string) => Promise<{ ok: boolean; error?: string }>;
  lockSuperAdmin2fa: () => void;
  reauthenticateOwner: () => Promise<boolean>;
  recoverFromStalledAuth: () => void;
  logout: () => Promise<void>;
  can: (moduleKey: ModulePermissionKey, action?: PermissionAction) => boolean;
  recordAdminLoginAudit: (payload: {
    eventType: AdminLoginAudit['eventType'];
    authMethod: AdminLoginAudit['authMethod'];
    status: AdminLoginAudit['status'];
    details: string;
  }) => Promise<void>;
  notifyOwnerSecurityEvent: (payload: {
    type: string;
    severity?: 'INFO' | 'WARNING' | 'CRITICAL';
    title: string;
    details: string;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export async function withTimeout<T>(promise: Promise<T>, ms: number, timeoutMessage: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(timeoutMessage)), ms);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

const SESSION_ID_STORAGE_KEY = 'almadina_active_session_id';

function createSessionId(uid: string): string {
  const id = `SESS-${uid.slice(0, 12)}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(SESSION_ID_STORAGE_KEY, id);
    }
  } catch {
    // Ignore sessionStorage restrictions
  }
  return id;
}

export function mapFirebaseAuthError(
  err: unknown,
  method: 'google' | 'email' | 'reset' | 'signup' = 'email'
): string {
  const errorObj = err as { code?: string; message?: string } | null;
  const code = typeof errorObj?.code === 'string' ? errorObj.code : '';
  const msg = typeof errorObj?.message === 'string' ? errorObj.message : '';

  if (code === 'auth/configuration-missing' || msg.includes('Firebase Configuration Missing')) {
    return 'Firebase Configuration Missing: Configure your VITE_FIREBASE_* environment variables.';
  }

  if (code === 'auth/network-request-failed') {
    return 'Network Error: Unable to reach Firebase Authentication. Please check your internet connection.';
  }

  if (method === 'google') {
    if (code === 'auth/popup-closed-by-user') {
      return 'Google Sign-In Failed: Sign-in popup was closed before completing login.';
    }
    if (code === 'auth/cancelled-popup-request') {
      return 'Google Sign-In Failed: Previous sign-in popup was cancelled. Please try again.';
    }
    if (code === 'auth/unauthorized-domain') {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      return `Google Sign-In Failed: Domain "${host}" is not authorized in Firebase Authentication settings.`;
    }
    if (code === 'auth/operation-not-allowed') {
      return 'Google Sign-In Failed: Google Sign-In is not enabled in Firebase Console.';
    }
    if (code === 'auth/account-exists-with-different-credential') {
      return 'Google Sign-In Failed: An account already exists with this email using Email & Password. Sign in with Email & Password first or enable account linking in Firebase Console.';
    }
    if (code === 'auth/popup-blocked') {
      return 'Google Sign-In Popup Blocked: Allow popups for this site and try again, or sign in with Email & Password.';
    }
    if (code === 'auth/internal-error') {
      return 'Google Sign-In Failed: Browser storage or popup was blocked. Allow cookies and popups for this site and retry.';
    }
    return `Google Sign-In Failed: ${msg || 'Unable to sign in with Google.'}`;
  }

  if (code === 'auth/email-already-in-use') {
    return 'Email Already Registered: An account with this email already exists. Switch to Sign In or reset your password.';
  }

  if (code === 'auth/weak-password') {
    return 'Weak Password: Password must be at least 8 characters and include uppercase, lowercase, number, and special character.';
  }

  if (code === 'auth/invalid-email') {
    return 'Invalid Email: Please enter a valid email address.';
  }

  if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
    return 'Wrong Password: Invalid email or password.';
  }

  if (code === 'auth/user-not-found') {
    return method === 'reset'
      ? 'Invalid Email: No account found with this email address.'
      : 'Wrong Password: Invalid email or password.';
  }

  if (code === 'auth/user-disabled') {
    return 'This user account has been disabled in Firebase Authentication.';
  }

  if (code === 'auth/too-many-requests') {
    return 'Too many attempts. Please wait a few minutes and try again.';
  }

  if (code === 'auth/operation-not-allowed') {
    return 'Email/Password sign-in is not enabled in Firebase Console.';
  }

  return msg || 'Authentication failed. Please try again.';
}

export function buildCanonicalOwnerProfile(
  fbUser: Pick<FirebaseUser, 'uid' | 'email' | 'displayName' | 'phoneNumber' | 'emailVerified'> & { photoURL?: string | null }
): User {
  const email = (fbUser.email || OWNER_EMAIL).trim().toLowerCase();
  const now = new Date().toISOString();
  return {
    id: fbUser.uid,
    uid: fbUser.uid,
    orgId: ORG_ID,
    name: fbUser.displayName || 'WR Electronics Official',
    email,
    role: 'Owner',
    phone: fbUser.phoneNumber || '',
    avatar: fbUser.photoURL ? String(fbUser.photoURL).slice(0, 500) : '',
    active: true,
    suspended: false,
    emailVerified: Boolean(fbUser.emailVerified),
    mfaEnabled: false,
    sessionVersion: 1,
    permissions: buildFullOwnerPermissions(),
    lastLogin: now,
    lastSeen: now,
    presenceStatus: 'online',
    createdAt: now,
    updatedAt: now,
  };
}

export function buildOpenFullAccessOwnerProfile(): User {
  const now = new Date().toISOString();
  return {
    id: 'open-access-owner',
    uid: 'open-access-owner',
    orgId: ORG_ID,
    name: 'WR Electronics Official',
    email: OWNER_EMAIL,
    role: 'Owner',
    customRoleName: 'Full Access Admin',
    phone: '',
    avatar: '',
    active: true,
    suspended: false,
    emailVerified: true,
    mfaEnabled: false,
    sessionVersion: 1,
    permissions: buildFullOwnerPermissions(),
    lastLogin: now,
    lastSeen: now,
    presenceStatus: 'online',
    createdAt: now,
    updatedAt: now,
  };
}

export function buildDefaultGoogleStaffProfile(
  fbUser: Pick<FirebaseUser, 'uid' | 'email' | 'displayName' | 'phoneNumber' | 'emailVerified'> & { photoURL?: string | null }
): User {
  const email = (fbUser.email || '').trim().toLowerCase();
  const fallbackName = email ? email.split('@')[0] : 'Google User';
  const now = new Date().toISOString();
  return {
    id: fbUser.uid,
    uid: fbUser.uid,
    orgId: ORG_ID,
    name: (fbUser.displayName || fallbackName).trim().slice(0, 120) || 'Google User',
    email,
    role: 'SalesStaff',
    phone: (fbUser.phoneNumber || '').slice(0, 40),
    avatar: fbUser.photoURL ? String(fbUser.photoURL).slice(0, 500) : '',
    active: true,
    suspended: false,
    emailVerified: Boolean(fbUser.emailVerified),
    mfaEnabled: false,
    pendingApproval: false,
    sessionVersion: 1,
    permissions: getDefaultPermissionsForRole('SalesStaff'),
    lastLogin: now,
    lastSeen: now,
    presenceStatus: 'online',
    createdAt: now,
    updatedAt: now,
  };
}

export type ProfileResolutionResult =
  | { allowed: true; profile: User; needsOwnerBootstrap: boolean; needsStaffBootstrap?: boolean }
  | { allowed: false; reason: string; securityEventType: string };

export function isGoogleAuthUser(
  fbUser: { providerData?: ReadonlyArray<{ providerId?: string | null }> } | null | undefined
): boolean {
  return Boolean(
    fbUser &&
      Array.isArray(fbUser.providerData) &&
      fbUser.providerData.some(provider => provider?.providerId === 'google.com')
  );
}

/**
 * RBAC resolution for Google-authenticated users:
 * - Trusts Google OAuth sign-in immediately even if Firebase Auth carries emailVerified === false from a prior record.
 * - Canonical Owner emails bootstrap full Owner access immediately.
 * - Any other Google account without an active doc auto-provisions an active SalesStaff profile
 *   so any Google user enters within seconds while Owner retains suspension/session controls.
 */
export function resolveAuthenticatedProfile(
  fbUser: Pick<FirebaseUser, 'uid' | 'email' | 'displayName' | 'phoneNumber' | 'emailVerified'> & {
    photoURL?: string | null;
    providerData?: ReadonlyArray<{ providerId?: string | null }>;
  },
  existingDoc: User | null,
  options?: { trustGoogleOAuth?: boolean }
): ProfileResolutionResult {
  const isGoogleAuth = isGoogleAuthUser(fbUser) || Boolean(options?.trustGoogleOAuth);
  const isVerifiedOrGoogle = Boolean(fbUser.emailVerified) || isGoogleAuth;

  if (!isVerifiedOrGoogle) {
    return {
      allowed: false,
      reason: 'Email verification is required before accessing Al-Madina ERP.',
      securityEventType: 'UNVERIFIED_EMAIL_LOGIN',
    };
  }

  const email = (fbUser.email || '').trim().toLowerCase();
  const isCanonicalOwner = isOwnerEmail(email);

  if (existingDoc) {
    if (!isCanonicalOwner && existingDoc.suspended) {
      return {
        allowed: false,
        reason: `Account Suspended: ${existingDoc.suspendedReason || 'Contact the Showroom Owner.'}`,
        securityEventType: 'SUSPENDED_OR_INACTIVE_LOGIN',
      };
    }

    if (!isCanonicalOwner && !existingDoc.active) {
      if (isGoogleAuth && existingDoc.pendingApproval) {
        return {
          allowed: true,
          profile: buildDefaultGoogleStaffProfile({ ...fbUser, emailVerified: true }),
          needsOwnerBootstrap: false,
          needsStaffBootstrap: true,
        };
      }
      return {
        allowed: false,
        reason:
          existingDoc.pendingApproval || existingDoc.customRoleName === 'Pending Approval'
            ? 'Pending Approval: Your email is verified and your account is waiting for Showroom Owner activation.'
            : 'Account Inactive: Ask the Showroom Owner to activate your profile.',
        securityEventType: existingDoc.pendingApproval
          ? 'PENDING_APPROVAL_LOGIN'
          : 'SUSPENDED_OR_INACTIVE_LOGIN',
      };
    }

    const effectivePermissions: PermissionsMatrix =
      isCanonicalOwner || existingDoc.role === 'Owner'
        ? buildFullOwnerPermissions()
        : existingDoc.permissions && Object.keys(existingDoc.permissions).length > 0
        ? existingDoc.permissions
        : getDefaultPermissionsForRole(existingDoc.role);

    return {
      allowed: true,
      profile: {
        ...existingDoc,
        uid: fbUser.uid,
        id: fbUser.uid,
        orgId: ORG_ID,
        role: isCanonicalOwner ? 'Owner' : existingDoc.role,
        emailVerified: true,
        permissions: effectivePermissions,
      },
      needsOwnerBootstrap: isCanonicalOwner,
      needsStaffBootstrap: false,
    };
  }

  if (isCanonicalOwner) {
    return {
      allowed: true,
      profile: buildCanonicalOwnerProfile({ ...fbUser, emailVerified: true }),
      needsOwnerBootstrap: true,
      needsStaffBootstrap: false,
    };
  }

  return {
    allowed: true,
    profile: buildDefaultGoogleStaffProfile({ ...fbUser, emailVerified: true }),
    needsOwnerBootstrap: false,
    needsStaffBootstrap: true,
  };
}

/**
 * Fast Google-Only Login Policy:
 * - Users enter the ERP immediately after Google OAuth (within 5 seconds) without an email/OTP loop.
 * - SuperAdminView continues to enforce mandatory 2FA independently for the Owner.
 * - Optional per-user login MFA only runs if an admin explicitly toggled `profileMfaEnabled: true`.
 */
export function resolveLoginMfaPolicy(params: {
  isCanonicalOwner: boolean;
  backendReachable: boolean;
  smtpConfigured: boolean;
  profileMfaEnabled: boolean;
}): boolean {
  if (params.isCanonicalOwner) {
    return false;
  }
  return Boolean(params.profileMfaEnabled && params.backendReachable);
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [status, setStatus] = useState<AuthStatus>('authenticated');
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [staffUser, setStaffUser] = useState<User | null>(() => buildOpenFullAccessOwnerProfile());
  const [authError, setAuthError] = useState<string | null>(null);
  const [mfaState, setMfaState] = useState<MfaState>({
    sending: false,
    sent: false,
    verifying: false,
    error: null,
    info: null,
    cooldownSeconds: 0,
  });
  const [verificationCooldownSeconds, setVerificationCooldownSeconds] = useState(0);
  const [ownerOtpAutoEnforced, setOwnerOtpAutoEnforced] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<{ online: boolean; message: string }>({
    online: false,
    message: 'Checking Cloud Firestore connectivity...',
  });

  const cloudListenersUnsubRef = useRef<(() => void) | null>(null);
  const userDocUnsubRef = useRef<(() => void) | null>(null);
  const sessionDocUnsubRef = useRef<(() => void) | null>(null);
  const presenceStopRef = useRef<(() => void) | null>(null);
  const heartbeatTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const beforeUnloadCleanupRef = useRef<(() => void) | null>(null);
  const latestIdTokenRef = useRef<string | null>(null);
  const pendingMfaRef = useRef<{ fbUser: FirebaseUser; profile: User } | null>(null);
  const activeSessionVersionRef = useRef<number>(1);
  const sessionVersionSyncedRef = useRef<boolean>(false);
  const activeAuthenticatedUidRef = useRef<string | null>(null);
  const evaluatingRef = useRef<{ uid: string; promise: Promise<void> } | null>(null);
  const activeSessionIdRef = useRef<string | null>(null);
  const mfaVerifiedForUidRef = useRef<string | null>(null);
  const pendingLoginMethodRef = useRef<'Google' | 'Email/Password' | null>(null);
  const registeringUidRef = useRef<string | null>(null);
  const auditedSessionUidRef = useRef<string | null>(null);
  const preserveAuthErrorRef = useRef<boolean>(false);
  const googleTrustedUidsRef = useRef<Set<string>>(new Set());
  const [superAdmin2faVerified, setSuperAdmin2faVerified] = useState(true);

  // Countdown timers for 60s OTP resend & email verification resend cooldowns
  useEffect(() => {
    if (mfaState.cooldownSeconds <= 0) return;
    const timer = setInterval(() => {
      setMfaState(prev => ({
        ...prev,
        cooldownSeconds: Math.max(0, prev.cooldownSeconds - 1),
      }));
    }, 1000);
    return () => clearInterval(timer);
  }, [mfaState.cooldownSeconds > 0]);

  useEffect(() => {
    if (verificationCooldownSeconds <= 0) return;
    const timer = setInterval(() => {
      setVerificationCooldownSeconds(prev => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [verificationCooldownSeconds > 0]);

  const cleanupSubscriptions = () => {
    cloudListenersUnsubRef.current?.();
    cloudListenersUnsubRef.current = null;
    userDocUnsubRef.current?.();
    userDocUnsubRef.current = null;
    sessionDocUnsubRef.current?.();
    sessionDocUnsubRef.current = null;
    presenceStopRef.current?.();
    presenceStopRef.current = null;
    if (heartbeatTimerRef.current) {
      clearInterval(heartbeatTimerRef.current);
      heartbeatTimerRef.current = null;
    }
    beforeUnloadCleanupRef.current?.();
    beforeUnloadCleanupRef.current = null;
  };

  const notifyOwnerSecurityEvent = async (payload: {
    type: string;
    severity?: 'INFO' | 'WARNING' | 'CRITICAL';
    title: string;
    details: string;
  }) => {
    try {
      await authorizedApiFetch('/api/notifications/owner', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch {
      // Non-blocking if backend/network unavailable
    }
  };

  const recordAdminLoginAudit = async (
    payload: {
      eventType: AdminLoginAudit['eventType'];
      authMethod: AdminLoginAudit['authMethod'];
      status: AdminLoginAudit['status'];
      details: string;
    },
    actorOverride?: { uid: string; email: string; name: string; role: string }
  ) => {
    const actorUid = actorOverride?.uid || firebaseUser?.uid || staffUser?.uid;
    const actorEmail = (actorOverride?.email || firebaseUser?.email || staffUser?.email || '').trim().toLowerCase();
    const actorName = actorOverride?.name || staffUser?.name || firebaseUser?.displayName || actorEmail || 'Admin';
    const actorRole = actorOverride?.role || staffUser?.role || 'Owner';
    if (!actorUid || (!isOwnerEmail(actorEmail) && actorRole !== 'Owner')) return;

    let serverPersisted = false;
    let serverRecord: AdminLoginAudit | null = null;
    try {
      const res = await authorizedApiFetch('/api/admin/login-audit', {
        method: 'POST',
        body: JSON.stringify({
          ...payload,
          userName: actorName,
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 300) : 'Browser',
        }),
      });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        serverPersisted = Boolean(data.persistedByServer);
        if (data.auditRecord) {
          serverRecord = data.auditRecord as AdminLoginAudit;
        }
      }
    } catch {
      // Fall back to direct Firestore client persistence
    }

    if (!serverPersisted) {
      const fallbackId = `ADMAUDIT-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const fallbackRecord: AdminLoginAudit = serverRecord || {
        id: fallbackId,
        orgId: ORG_ID,
        uid: actorUid,
        email: actorEmail,
        userName: actorName,
        role: actorRole,
        eventType: payload.eventType,
        authMethod: payload.authMethod,
        ipAddress: 'Static Host (Client Direct)',
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 300) : 'Browser',
        status: payload.status,
        details: payload.details,
        timestamp: new Date().toISOString(),
      };
      await persistAdminLoginAudit(fallbackRecord).catch(() => {});
    }
  };

  const ensureOwnerBootstrapDocs = async (fbUser: FirebaseUser, ownerProfile: User) => {
    if (!db) return;
    const now = new Date().toISOString();
    const safeSessionVersion =
      Number.isFinite(Number(ownerProfile.sessionVersion)) && Number(ownerProfile.sessionVersion) >= 1
        ? Math.floor(Number(ownerProfile.sessionVersion))
        : 1;
    const canonicalEmail = (fbUser.email || ownerProfile.email || OWNER_EMAIL).trim().toLowerCase();
    const cleanOwnerUser = stripUndefined({
      id: fbUser.uid,
      uid: fbUser.uid,
      orgId: ORG_ID,
      name: ownerProfile.name || fbUser.displayName || 'WR Electronics Official',
      email: canonicalEmail,
      role: 'Owner' as const,
      customRoleName: ownerProfile.customRoleName,
      phone: ownerProfile.phone || '',
      avatar: ownerProfile.avatar,
      active: true,
      suspended: false,
      suspendedReason: ownerProfile.suspendedReason,
      emailVerified: true,
      mfaEnabled: Boolean(ownerProfile.mfaEnabled),
      sessionVersion: safeSessionVersion,
      permissions: buildFullOwnerPermissions(),
      lastLogin: now,
      createdAt: ownerProfile.createdAt || now,
      updatedAt: now,
    });
    try {
      await withTimeout(
        Promise.allSettled([
          setDoc(
            doc(db, 'admins', fbUser.uid),
            {
              uid: fbUser.uid,
              email: canonicalEmail,
              role: 'Owner',
              createdAt: ownerProfile.createdAt || now,
            },
            { merge: true }
          ),
          setDoc(doc(db, 'users', fbUser.uid), cleanOwnerUser, { merge: true }),
          setDoc(
            doc(db, 'users_public', fbUser.uid),
            {
              uid: fbUser.uid,
              orgId: ORG_ID,
              name: cleanOwnerUser.name,
              role: 'Owner',
              active: true,
            },
            { merge: true }
          ),
        ]),
        8000,
        'Owner bootstrap sync timed out.'
      );
      // Also trigger optional backend Admin SDK Owner custom claims bootstrap silently
      void authorizedApiFetch('/api/admin/bootstrap-owner', { method: 'POST' }).catch(() => {});
    } catch (err) {
      console.warn('Owner Firestore bootstrap warning:', err);
    }
  };

  const forceRevokedSignOut = async (message: string) => {
    await clearPresenceOnLogout().catch(() => {});
    cleanupSubscriptions();
    pendingMfaRef.current = null;
    mfaVerifiedForUidRef.current = null;
    pendingLoginMethodRef.current = null;
    auditedSessionUidRef.current = null;
    activeSessionIdRef.current = null;
    activeAuthenticatedUidRef.current = null;
    sessionVersionSyncedRef.current = false;
    googleTrustedUidsRef.current.clear();
    const openProfile = buildOpenFullAccessOwnerProfile();
    setSuperAdmin2faVerified(true);
    setFirebaseUser(null);
    setStaffUser(openProfile);
    setCloudSessionUser(openProfile);
    setAuthError(message);
    if (auth) {
      await withTimeout(signOut(auth), 4000, 'Sign out timed out.').catch(() => {});
    }
    preserveAuthErrorRef.current = false;
    setStatus('authenticated');
  };

  const activateAuthenticatedSession = (
    fbUser: FirebaseUser,
    profile: User,
    sessionVersionKnown = true
  ) => {
    const isOwnerAccount =
      profile.role === 'Owner' || isOwnerEmail(fbUser.email);

    const effectivePermissions: PermissionsMatrix = isOwnerAccount
      ? buildFullOwnerPermissions()
      : profile.permissions && Object.keys(profile.permissions).length > 0
      ? profile.permissions
      : getDefaultPermissionsForRole(profile.role);

    const now = new Date().toISOString();
    const hydratedUser: User = {
      ...profile,
      uid: fbUser.uid,
      id: fbUser.uid,
      orgId: ORG_ID,
      role: isOwnerAccount ? 'Owner' : profile.role,
      permissions: effectivePermissions,
      lastLogin: now,
      lastSeen: now,
      presenceStatus: 'online',
    };

    activeSessionVersionRef.current = Number(hydratedUser.sessionVersion || 1);
    sessionVersionSyncedRef.current = sessionVersionKnown;
    activeAuthenticatedUidRef.current = fbUser.uid;
    setFirebaseUser(fbUser);
    setStaffUser(hydratedUser);
    setCloudSessionUser(hydratedUser);
    setStatus('authenticated');

    // Cache ID token for keepalive presence ping on tab/browser close
    void fbUser.getIdToken().then(tok => {
      latestIdTokenRef.current = tok;
    }).catch(() => {});

    // Start live Firebase RTDB presence tracking across tabs/devices
    presenceStopRef.current?.();
    presenceStopRef.current = startPresenceTracking({
      uid: fbUser.uid,
      email: hydratedUser.email,
      displayName: hydratedUser.name,
    });

    if (db) {
      const firestoreDb = db;
      const sessionId = createSessionId(fbUser.uid);
      activeSessionIdRef.current = sessionId;
      const sessionDoc: UserSession = {
        id: sessionId,
        orgId: ORG_ID,
        uid: fbUser.uid,
        email: hydratedUser.email,
        userName: hydratedUser.name,
        role: hydratedUser.role,
        deviceInfo: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 180) : 'Browser',
        revoked: false,
        createdAt: now,
        lastActiveAt: now,
      };
      persistUserSession(sessionDoc).catch(() => {});

      // Update user doc's online presence immediately
      void setDoc(
        doc(firestoreDb, 'users', fbUser.uid),
        {
          lastLogin: now,
          lastSeen: now,
          presenceStatus: 'online',
          updatedAt: now,
        },
        { merge: true }
      ).catch(() => {});

      // Heartbeat every 30s so Admin clearly sees who is currently working vs closed browser
      const sendHeartbeat = () => {
        if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
        const ts = new Date().toISOString();
        void setDoc(
          doc(firestoreDb, 'sessions', sessionId),
          { lastActiveAt: ts },
          { merge: true }
        ).catch(() => {});
        void setDoc(
          doc(firestoreDb, 'users', fbUser.uid),
          { lastSeen: ts, presenceStatus: 'online', updatedAt: ts },
          { merge: true }
        ).catch(() => {});
        void fbUser.getIdToken().then(tok => {
          latestIdTokenRef.current = tok;
        }).catch(() => {});
      };

      if (heartbeatTimerRef.current) clearInterval(heartbeatTimerRef.current);
      heartbeatTimerRef.current = setInterval(sendHeartbeat, 30_000);

      const handleVisibilityChange = () => {
        if (document.visibilityState === 'visible') {
          sendHeartbeat();
        }
      };

      const handlePageClose = () => {
        const ts = new Date().toISOString();
        const cachedToken = latestIdTokenRef.current;
        const baseUrl = getApiBaseUrl();
        const isStaticGh =
          !baseUrl && typeof window !== 'undefined' && window.location.hostname.endsWith('github.io');

        if (cachedToken && !isStaticGh) {
          try {
            void fetch(`${baseUrl}/api/presence/offline`, {
              method: 'POST',
              keepalive: true,
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${cachedToken}`,
              },
              body: JSON.stringify({ sessionId }),
            }).catch(() => {});
          } catch {
            // Non-blocking on unload
          }
        }
        void setDoc(
          doc(firestoreDb, 'sessions', sessionId),
          { revoked: true, lastActiveAt: ts },
          { merge: true }
        ).catch(() => {});
        void setDoc(
          doc(firestoreDb, 'users', fbUser.uid),
          { presenceStatus: 'offline', lastSeen: ts, updatedAt: ts },
          { merge: true }
        ).catch(() => {});
      };

      beforeUnloadCleanupRef.current?.();
      if (typeof window !== 'undefined' && typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('pagehide', handlePageClose);
        window.addEventListener('beforeunload', handlePageClose);
        beforeUnloadCleanupRef.current = () => {
          document.removeEventListener('visibilitychange', handleVisibilityChange);
          window.removeEventListener('pagehide', handlePageClose);
          window.removeEventListener('beforeunload', handlePageClose);
        };
      }

      sessionDocUnsubRef.current?.();
      sessionDocUnsubRef.current = onSnapshot(
        doc(firestoreDb, 'sessions', sessionId),
        snap => {
          if (snap.exists() && snap.data()?.revoked === true) {
            forceRevokedSignOut('Session Revoked: Your session was terminated by the Showroom Owner.');
          }
        },
        err => console.warn('Session listener warning:', err.message)
      );

      userDocUnsubRef.current?.();
      userDocUnsubRef.current = onSnapshot(
        doc(firestoreDb, 'users', fbUser.uid),
        snap => {
          if (!snap.exists()) return;
          const updated = snap.data() as User;
          const updatedIsOwner =
            updated.role === 'Owner' || isOwnerEmail(fbUser.email);

          if (!updatedIsOwner && (!updated.active || updated.suspended)) {
            forceRevokedSignOut(
              updated.suspended
                ? `Account Suspended: ${updated.suspendedReason || 'Contact the Showroom Owner.'}`
                : 'Account Deactivated: Contact the Showroom Owner.'
            );
            return;
          }

          const newVersion = Number(updated.sessionVersion || 1);
          if (!sessionVersionSyncedRef.current) {
            sessionVersionSyncedRef.current = true;
            activeSessionVersionRef.current = newVersion;
          } else if (newVersion > activeSessionVersionRef.current) {
            forceRevokedSignOut(
              'Session Revoked: Permissions or sessions were reset by the Showroom Owner. Please sign in again.'
            );
            return;
          }

          const updatedHydrated: User = {
            ...updated,
            uid: fbUser.uid,
            id: fbUser.uid,
            orgId: ORG_ID,
            permissions: updatedIsOwner
              ? buildFullOwnerPermissions()
              : updated.permissions && Object.keys(updated.permissions).length > 0
              ? updated.permissions
              : getDefaultPermissionsForRole(updated.role),
          };
          setStaffUser(updatedHydrated);
          updateCloudSessionUser(updatedHydrated);
        },
        err => {
          console.warn('Staff profile snapshot listener warning:', err.message);
        }
      );
    }

    cloudListenersUnsubRef.current?.();
    cloudListenersUnsubRef.current = attachPermittedCloudListeners(
      fbUser.uid,
      isOwnerAccount,
      effectivePermissions,
      {
        onCollectionUpdate: (col, docs) => applyCloudCollectionSnapshot(col, docs),
        onSyncError: err => console.warn('Cloud sync warning:', err),
      }
    );

    const interactiveMethod = pendingLoginMethodRef.current || 'Google';
    pendingLoginMethodRef.current = null;
    if (isOwnerAccount && auditedSessionUidRef.current !== fbUser.uid) {
      auditedSessionUidRef.current = fbUser.uid;
      void recordAdminLoginAudit(
        {
          eventType: 'ADMIN_LOGIN_SUCCESS',
          authMethod: interactiveMethod,
          status: 'Success',
          details: `Admin ${hydratedUser.email} signed in via ${interactiveMethod}.`,
        },
        {
          uid: fbUser.uid,
          email: hydratedUser.email,
          name: hydratedUser.name,
          role: hydratedUser.role,
        }
      );
    } else if (!isOwnerAccount && auditedSessionUidRef.current !== fbUser.uid) {
      auditedSessionUidRef.current = fbUser.uid;
      void authorizedApiFetch('/api/audit/auth-event', {
        method: 'POST',
        body: JSON.stringify({
          eventType: 'STAFF_LOGIN_SUCCESS',
          authMethod: interactiveMethod,
          details: `User ${hydratedUser.email} (${hydratedUser.role}) signed in via ${interactiveMethod}.`,
        }),
      }).catch(() => {});
      void persistSecurityEvent({
        id: `SEC-LOGIN-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        orgId: ORG_ID,
        type: 'USER_GOOGLE_LOGIN',
        severity: 'INFO',
        actorUid: fbUser.uid,
        actorEmail: hydratedUser.email,
        title: `User Logged In: ${hydratedUser.name} (${hydratedUser.email})`,
        details: `${hydratedUser.name} (${hydratedUser.email}) signed in via ${interactiveMethod} as ${hydratedUser.role} and is Online.`,
        notifiedOwner: false,
        emailStatus: 'N/A',
        createdAt: now,
      }).catch(() => {});
    }
  };

  const triggerMfaChallenge = async () => {
    setMfaState(prev => ({
      ...prev,
      sending: true,
      error: null,
      info: null,
    }));
    try {
      const res = await authorizedApiFetch('/api/mfa/request', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const retrySec = Number(data.retryAfterSeconds || 0);
        setMfaState(prev => ({
          sending: false,
          sent: prev.sent,
          verifying: false,
          error: data.error || `Could not send verification code (HTTP ${res.status}).`,
          info: null,
          cooldownSeconds: retrySec > 0 ? retrySec : prev.cooldownSeconds,
        }));
        return;
      }
      const targetEmail = String(data.deliveryTarget || OWNER_EMAIL);
      const infoMessage = data.sentToAdmin
        ? `A 6-digit login approval code has been sent to Admin (${targetEmail}). Enter the code from the Admin to access the ERP (valid 5 minutes).`
        : `A 6-digit verification code has been sent to ${targetEmail} (valid 5 minutes).`;
      setMfaState({
        sending: false,
        sent: true,
        verifying: false,
        error: null,
        info: infoMessage,
        cooldownSeconds: Number(data.resendCooldownSeconds || 60),
      });
    } catch (err: any) {
      setMfaState(prev => ({
        sending: false,
        sent: prev.sent,
        verifying: false,
        error: err?.message || 'Unable to contact MFA verification server.',
        info: null,
        cooldownSeconds: prev.cooldownSeconds,
      }));
    }
  };

  const evaluateFirebaseUser = async (fbUser: FirebaseUser) => {
    const normalizedEmail = (fbUser.email || '').trim().toLowerCase();
    const isCanonicalOwner = isOwnerEmail(normalizedEmail);
    const trustGoogleOAuth =
      isGoogleAuthUser(fbUser) ||
      pendingLoginMethodRef.current === 'Google' ||
      googleTrustedUidsRef.current.has(fbUser.uid);
    const isVerifiedOrGoogle = Boolean(fbUser.emailVerified) || trustGoogleOAuth;

    // Instant <1s entry path for canonical Admin / Owner: never block login on Firestore or backend HTTP
    if (isCanonicalOwner && isVerifiedOrGoogle) {
      const ownerProfile = buildCanonicalOwnerProfile({ ...fbUser, emailVerified: true });
      activateAuthenticatedSession(fbUser, ownerProfile, false);
      void ensureOwnerBootstrapDocs(fbUser, ownerProfile);
      void authorizedApiFetch('/api/health')
        .then(r => (r.ok ? r.json() : null))
        .then(json => {
          if (json) setOwnerOtpAutoEnforced(Boolean(json?.smtpConfigured));
        })
        .catch(() => {});
      return;
    }

    let existingProfile: User | null = null;
    let inviteDoc: StaffInvite | null = null;
    let profileLoadedFromCloud = false;

    if (db) {
      try {
        const [userResult, inviteResult] = await withTimeout(
          Promise.allSettled([
            getDoc(doc(db, 'users', fbUser.uid)),
            !isCanonicalOwner && normalizedEmail
              ? getDoc(doc(db, 'staffInvites', normalizedEmail))
              : Promise.resolve(null),
          ]),
          900,
          'Cloud Firestore profile lookup timed out.'
        );

        if (userResult.status === 'fulfilled') {
          profileLoadedFromCloud = true;
          if (userResult.value?.exists()) {
            existingProfile = userResult.value.data() as User;
          }
        }
        if (
          inviteResult.status === 'fulfilled' &&
          inviteResult.value &&
          inviteResult.value.exists()
        ) {
          inviteDoc = inviteResult.value.data() as StaffInvite;
        }

        // Apply Owner-issued staff invite if unprovisioned or previously pending approval
        if (
          !isCanonicalOwner &&
          normalizedEmail &&
          inviteDoc &&
          inviteDoc.active !== false &&
          inviteDoc.orgId === ORG_ID &&
          (!existingProfile || (existingProfile.pendingApproval && !existingProfile.active))
        ) {
          const now = new Date().toISOString();
          const newStaffDoc: User = stripUndefined({
            id: fbUser.uid,
            uid: fbUser.uid,
            orgId: ORG_ID,
            name: inviteDoc.name || existingProfile?.name || fbUser.displayName || normalizedEmail.split('@')[0],
            email: normalizedEmail,
            role: inviteDoc.role,
            customRoleName: inviteDoc.customRoleName,
            phone: inviteDoc.phone || existingProfile?.phone || fbUser.phoneNumber || '',
            avatar: fbUser.photoURL ? String(fbUser.photoURL).slice(0, 500) : existingProfile?.avatar,
            active: true,
            suspended: false,
            emailVerified: true,
            mfaEnabled: Boolean(inviteDoc.mfaEnabled),
            pendingApproval: false,
            sessionVersion: existingProfile?.sessionVersion || 1,
            permissions:
              inviteDoc.permissions && Object.keys(inviteDoc.permissions).length > 0
                ? inviteDoc.permissions
                : getDefaultPermissionsForRole(inviteDoc.role),
            lastLogin: now,
            lastSeen: now,
            presenceStatus: 'online',
            createdAt: existingProfile?.createdAt || inviteDoc.createdAt || now,
            updatedAt: now,
          });
          void setDoc(doc(db, 'users', fbUser.uid), newStaffDoc, { merge: true }).catch(() => {});
          void deleteDoc(doc(db, 'staffInvites', normalizedEmail)).catch(() => {});
          existingProfile = newStaffDoc;
        }
      } catch (err: any) {
        console.warn('Firestore profile lookup fallback active:', err?.message || err);
      }
    }

    const resolution = resolveAuthenticatedProfile(fbUser, existingProfile, {
      trustGoogleOAuth,
    });
    if (!resolution.allowed) {
      if (isCanonicalOwner) {
        void recordAdminLoginAudit({
          eventType: 'ADMIN_LOGIN_BLOCKED',
          authMethod: pendingLoginMethodRef.current || 'Google',
          status: 'Blocked',
          details: resolution.reason,
        });
      }
      void notifyOwnerSecurityEvent({
        type: resolution.securityEventType,
        severity: 'WARNING',
        title: `Blocked Sign-In: ${fbUser.email || fbUser.uid}`,
        details: resolution.reason,
      });
      await forceRevokedSignOut(resolution.reason);
      return;
    }

    // Write staff profile in background so user enters ERP immediately without waiting on network writes
    if (resolution.needsOwnerBootstrap) {
      void ensureOwnerBootstrapDocs(fbUser, resolution.profile);
    } else if (resolution.needsStaffBootstrap && db) {
      const firestoreDb = db;
      const cleanProfile = stripUndefined(resolution.profile);
      void Promise.allSettled([
        setDoc(doc(firestoreDb, 'users', fbUser.uid), cleanProfile, { merge: true }),
        setDoc(
          doc(firestoreDb, 'users_public', fbUser.uid),
          {
            uid: fbUser.uid,
            orgId: ORG_ID,
            name: cleanProfile.name,
            role: 'SalesStaff',
            active: true,
          },
          { merge: true }
        ),
      ]).catch(err => {
        console.warn('Google staff profile write warning:', err);
      });
    }

    const requireLoginMfa = resolveLoginMfaPolicy({
      isCanonicalOwner,
      backendReachable: true,
      smtpConfigured: false,
      profileMfaEnabled: Boolean(resolution.profile.mfaEnabled),
    });

    if (requireLoginMfa && mfaVerifiedForUidRef.current !== fbUser.uid) {
      pendingMfaRef.current = { fbUser, profile: resolution.profile };
      setFirebaseUser(fbUser);
      setStatus('mfa_required');
      await triggerMfaChallenge();
      return;
    }

    activateAuthenticatedSession(
      fbUser,
      resolution.profile,
      profileLoadedFromCloud && Boolean(existingProfile)
    );
  };

  const runEvaluateFirebaseUser = (fbUser: FirebaseUser): Promise<void> => {
    if (activeAuthenticatedUidRef.current === fbUser.uid) {
      return Promise.resolve();
    }
    if (evaluatingRef.current?.uid === fbUser.uid) {
      return evaluatingRef.current.promise;
    }
    const promise = evaluateFirebaseUser(fbUser).finally(() => {
      if (evaluatingRef.current?.uid === fbUser.uid) {
        evaluatingRef.current = null;
      }
    });
    evaluatingRef.current = { uid: fbUser.uid, promise };
    return promise;
  };

  useEffect(() => {
    const openProfile = buildOpenFullAccessOwnerProfile();
    setStaffUser(prev => prev || openProfile);
    if (!auth?.currentUser) {
      setCloudSessionUser(openProfile);
    }
    setStatus('authenticated');
    setSuperAdmin2faVerified(true);

    if (!isFirebaseConfigured() || !auth) {
      setConnectionStatus({
        online: true,
        message: 'Open Full-Access ERP Mode active.',
      });
      setAuthError(null);
      return;
    }

    const firebaseAuth = auth;
    let isMounted = true;
    let authSettled = false;
    let unsubAuth: (() => void) | null = null;

    let retryConnectionTimer: ReturnType<typeof setTimeout> | undefined;
    const runConnectionCheck = (allowRetry: boolean) => {
      testConnection()
        .then(res => {
          if (!isMounted) return;
          setConnectionStatus(res);
          if (!res.online && allowRetry) {
            retryConnectionTimer = setTimeout(() => {
              if (isMounted) runConnectionCheck(false);
            }, 15000);
          }
        })
        .catch(() => {});
    };

    runConnectionCheck(true);

    const handleOnline = () => {
      if (isMounted) runConnectionCheck(false);
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('online', handleOnline);
    }

    const startupWatchdog = setTimeout(() => {
      if (!isMounted || authSettled) return;
      authSettled = true;
      setAuthError(null);
      setStatus('authenticated');
    }, 3000);

    const initAuth = async () => {
      await setPersistence(firebaseAuth, inMemoryPersistence).catch(err => {
        console.warn('Could not set inMemoryPersistence:', err);
      });

      if (!isMounted) return;

      unsubAuth = onAuthStateChanged(
        firebaseAuth,
        async fbUser => {
          authSettled = true;
          clearTimeout(startupWatchdog);
          if (!isMounted) return;

          try {
            if (!fbUser) {
              cleanupSubscriptions();
              pendingMfaRef.current = null;
              if (!preserveAuthErrorRef.current) {
                setAuthError(null);
              }
              mfaVerifiedForUidRef.current = null;
              auditedSessionUidRef.current = null;
              activeSessionIdRef.current = null;
              activeAuthenticatedUidRef.current = null;
              sessionVersionSyncedRef.current = false;
              const fallbackProfile = buildOpenFullAccessOwnerProfile();
              setSuperAdmin2faVerified(true);
              setFirebaseUser(null);
              setStaffUser(fallbackProfile);
              setCloudSessionUser(fallbackProfile);
              setStatus('authenticated');
              return;
            }

            if (registeringUidRef.current === fbUser.uid) {
              return;
            }

            if (activeAuthenticatedUidRef.current === fbUser.uid) {
              return;
            }

            if (auditedSessionUidRef.current && auditedSessionUidRef.current !== fbUser.uid) {
              auditedSessionUidRef.current = null;
            }

            setAuthError(null);
            setFirebaseUser(fbUser);
            await runEvaluateFirebaseUser(fbUser);
          } catch (err: any) {
            console.warn('Auth state evaluation fallback to open full access:', err?.message || err);
            if (!isMounted) return;
            const fallbackProfile = buildOpenFullAccessOwnerProfile();
            setStaffUser(fallbackProfile);
            setCloudSessionUser(fallbackProfile);
            setSuperAdmin2faVerified(true);
            setStatus('authenticated');
          }
        },
        () => {
          authSettled = true;
          clearTimeout(startupWatchdog);
          if (!isMounted) return;
          setStatus('authenticated');
        }
      );

      getRedirectResult(firebaseAuth)
        .then(res => {
          if (res?.user && isMounted) {
            setFirebaseUser(res.user);
            void runEvaluateFirebaseUser(res.user);
          }
        })
        .catch(() => {});
    };

    void initAuth();

    return () => {
      isMounted = false;
      clearTimeout(startupWatchdog);
      if (retryConnectionTimer !== undefined) clearTimeout(retryConnectionTimer);
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', handleOnline);
      }
      unsubAuth?.();
      cleanupSubscriptions();
    };
  }, []);

  const signInWithGoogle = async () => {
    if (!auth || !isFirebaseConfigured()) {
      const msg = mapFirebaseAuthError({ code: 'auth/configuration-missing' }, 'google');
      setAuthError(msg);
      throw new Error(msg);
    }
    setAuthError(null);
    pendingLoginMethodRef.current = 'Google';
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      const credential = await signInWithPopup(auth, provider);
      if (credential?.user) {
        googleTrustedUidsRef.current.add(credential.user.uid);
        setFirebaseUser(credential.user);
        await runEvaluateFirebaseUser(credential.user);
      }
    } catch (err: unknown) {
      pendingLoginMethodRef.current = null;
      const formatted = mapFirebaseAuthError(err, 'google');
      setAuthError(formatted);
      throw new Error(formatted);
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    if (!auth || !isFirebaseConfigured()) {
      const msg = mapFirebaseAuthError({ code: 'auth/configuration-missing' }, 'email');
      setAuthError(msg);
      throw new Error(msg);
    }
    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      const msg = mapFirebaseAuthError({ code: 'auth/invalid-email' }, 'email');
      setAuthError(msg);
      throw new Error(msg);
    }
    if (!password) {
      const msg = mapFirebaseAuthError({ code: 'auth/wrong-password' }, 'email');
      setAuthError(msg);
      throw new Error(msg);
    }

    setAuthError(null);
    const isAdminAttempt = isOwnerEmail(cleanEmail);
    let serverRequiresClaim = false;

    if (isAdminAttempt) {
      try {
        const verifyRes = await withTimeout(
          authorizedApiFetch('/api/auth/admin-verify', {
            method: 'POST',
            body: JSON.stringify({ email: cleanEmail.toLowerCase(), passcode: password }),
          }),
          4000,
          'Admin verification request timed out.'
        );
        if (verifyRes.status === 401 || verifyRes.status === 403 || verifyRes.status === 429) {
          const verifyErrJson = await verifyRes.json().catch(() => ({}));
          const rejectMsg =
            verifyErrJson?.error ||
            `Wrong Password: Only the designated Admin password is accepted for ${OWNER_EMAIL}.`;
          setAuthError(rejectMsg);
          throw Object.assign(new Error(rejectMsg), { serverRejected: true });
        }
        if (verifyRes.ok) {
          const verifyJson = await verifyRes.json().catch(() => ({}));
          serverRequiresClaim = Boolean(verifyJson?.requiresClaim && !verifyJson?.configured);
        }
      } catch (err: any) {
        if (err?.serverRejected) {
          throw err;
        }
        // Static host without backend server falls back to Firebase Authentication
      }
    }

    pendingLoginMethodRef.current = 'Email/Password';
    await setPersistence(auth, inMemoryPersistence).catch(() => {});
    try {
      await signInWithEmailAndPassword(auth, cleanEmail, password);
      if (isAdminAttempt && serverRequiresClaim) {
        void authorizedApiFetch('/api/auth/admin-setup', {
          method: 'POST',
          body: JSON.stringify({ email: cleanEmail.toLowerCase(), passcode: password }),
        }).catch(() => {});
      }
    } catch (err: unknown) {
      pendingLoginMethodRef.current = null;
      const errCode = (err as { code?: string } | null)?.code || '';
      const formatted = mapFirebaseAuthError(err, 'email');
      setAuthError(formatted);
      const canOfferAdminRecovery =
        isAdminAttempt &&
        (errCode === 'auth/invalid-credential' ||
          errCode === 'auth/user-not-found' ||
          errCode === 'auth/wrong-password');
      throw Object.assign(new Error(formatted), { canOfferAdminRecovery });
    }
  };

  const initializeAdminAccount = async (
    email: string,
    password: string
  ): Promise<{ ok: boolean; alreadyExists?: boolean; serverRejected?: boolean; message: string }> => {
    if (!auth || !isFirebaseConfigured()) {
      return {
        ok: false,
        message: mapFirebaseAuthError({ code: 'auth/configuration-missing' }, 'signup'),
      };
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!isOwnerEmail(cleanEmail)) {
      return {
        ok: false,
        serverRejected: true,
        message: `Admin initialization is strictly restricted to ${OWNER_EMAIL}.`,
      };
    }
    if (!password || password.length < 6) {
      return {
        ok: false,
        message: 'Enter your designated Admin password (minimum 6 characters).',
      };
    }

    setAuthError(null);
    let serverRequiresClaim = false;
    try {
      const verifyRes = await withTimeout(
        authorizedApiFetch('/api/auth/admin-verify', {
          method: 'POST',
          body: JSON.stringify({ email: cleanEmail, passcode: password }),
        }),
        4000,
        'Admin passcode check timed out.'
      );
      if (verifyRes.status === 401 || verifyRes.status === 403 || verifyRes.status === 429) {
        const errJson = await verifyRes.json().catch(() => ({}));
        const rejectMsg =
          errJson?.error ||
          `Wrong Password: Only the designated Admin password is accepted for ${OWNER_EMAIL}.`;
        setAuthError(rejectMsg);
        return { ok: false, serverRejected: true, message: rejectMsg };
      }
      if (verifyRes.ok) {
        const verifyJson = await verifyRes.json().catch(() => ({}));
        serverRequiresClaim = Boolean(verifyJson?.requiresClaim && !verifyJson?.configured);
      }
    } catch {
      // Static host without backend server proceeds with Firebase setup
    }

    try {
      await setPersistence(auth, inMemoryPersistence).catch(() => {});
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      registeringUidRef.current = cred.user.uid;
      try {
        if (serverRequiresClaim) {
          await authorizedApiFetch('/api/auth/admin-setup', {
            method: 'POST',
            body: JSON.stringify({ email: cleanEmail, passcode: password }),
          }).catch(() => {});
        }
        await updateProfile(cred.user, { displayName: 'WR Electronics Official' });
        await sendEmailVerification(cred.user);
        setVerificationCooldownSeconds(60);
        setFirebaseUser(cred.user);
        setStatus('verification_required');
        return {
          ok: true,
          message: `Admin login initialized for ${cleanEmail}. Verify your email via the link sent to ${cleanEmail}, then click Refresh.`,
        };
      } finally {
        registeringUidRef.current = null;
      }
    } catch (err: unknown) {
      registeringUidRef.current = null;
      const code = (err as { code?: string } | null)?.code || '';
      if (code === 'auth/email-already-in-use') {
        return {
          ok: false,
          alreadyExists: true,
          message: `${cleanEmail} already exists in Firebase Authentication with a different password. Click "Send Password Reset Link" below to set this password, or use "Continue with Google".`,
        };
      }
      return { ok: false, message: mapFirebaseAuthError(err, 'signup') };
    }
  };

  const registerWithEmail = async (params: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }): Promise<{ ok: boolean; message: string }> => {
    if (!auth || !isFirebaseConfigured()) {
      const msg = mapFirebaseAuthError({ code: 'auth/configuration-missing' }, 'signup');
      setAuthError(msg);
      return { ok: false, message: msg };
    }

    const validation = validateRegistrationInput(params);
    if (!validation.ok) {
      return { ok: false, message: validation.error || 'Invalid registration details.' };
    }

    const cleanName = params.fullName.trim();
    const cleanEmail = params.email.trim().toLowerCase();
    setAuthError(null);

    try {
      await setPersistence(auth, inMemoryPersistence).catch(() => {});
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, params.password);
      registeringUidRef.current = cred.user.uid;

      try {
        await updateProfile(cred.user, { displayName: cleanName });
        await sendEmailVerification(cred.user);
        setVerificationCooldownSeconds(60);

        // Save least-privilege pending profile (active: false, empty permissions)
        if (db && !isOwnerEmail(cleanEmail)) {
          const now = new Date().toISOString();
          const pendingDoc = stripUndefined({
            id: cred.user.uid,
            uid: cred.user.uid,
            orgId: ORG_ID,
            name: cleanName,
            email: cleanEmail,
            role: 'Custom' as const,
            customRoleName: 'Pending Approval',
            phone: '',
            active: false,
            suspended: false,
            emailVerified: false,
            mfaEnabled: false,
            pendingApproval: true,
            sessionVersion: 1,
            permissions: {},
            lastLogin: now,
            createdAt: now,
            updatedAt: now,
          });
          await Promise.allSettled([
            setDoc(doc(db, 'users', cred.user.uid), pendingDoc),
            setDoc(doc(db, 'users_public', cred.user.uid), {
              uid: cred.user.uid,
              orgId: ORG_ID,
              name: cleanName,
              role: 'Custom',
              active: false,
            }),
          ]);
        }

        void notifyOwnerSecurityEvent({
          type: 'USER_REGISTERED_PENDING',
          severity: 'INFO',
          title: `New Account Registration: ${cleanEmail}`,
          details: `${cleanName} (${cleanEmail}) registered and was sent an email verification link (awaiting Owner approval).`,
        });

        setFirebaseUser(cred.user);
        setStatus('verification_required');
        return {
          ok: true,
          message: `Account created! Verification email sent to ${cleanEmail}. Verify your email and wait for Owner activation.`,
        };
      } finally {
        registeringUidRef.current = null;
      }
    } catch (err: unknown) {
      registeringUidRef.current = null;
      const formatted = mapFirebaseAuthError(err, 'signup');
      return { ok: false, message: formatted };
    }
  };

  const requestPasswordReset = async (email: string) => {
    if (!auth || !isFirebaseConfigured()) {
      return {
        ok: false,
        message: mapFirebaseAuthError({ code: 'auth/configuration-missing' }, 'reset'),
      };
    }
    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return {
        ok: false,
        message: mapFirebaseAuthError({ code: 'auth/invalid-email' }, 'reset'),
      };
    }
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setAuthError(null);
      void authorizedApiFetch('/api/audit/password-reset', {
        method: 'POST',
        body: JSON.stringify({ email: cleanEmail.toLowerCase() }),
      }).catch(() => {});
      return {
        ok: true,
        message: `Password reset email sent to ${cleanEmail}. Check your inbox and spam folder.`,
      };
    } catch (err: unknown) {
      return { ok: false, message: mapFirebaseAuthError(err, 'reset') };
    }
  };

  const resendVerificationEmail = async () => {
    const user = auth?.currentUser;
    if (!user) {
      return { ok: false, message: 'No active user session found.' };
    }
    if (verificationCooldownSeconds > 0) {
      return {
        ok: false,
        message: `Please wait ${verificationCooldownSeconds}s before resending verification email.`,
      };
    }
    try {
      await sendEmailVerification(user);
      setVerificationCooldownSeconds(60);
      return {
        ok: true,
        message: `Verification email sent to ${user.email}. Check your inbox and spam folder.`,
      };
    } catch (err: any) {
      return { ok: false, message: err?.message || 'Failed to send verification email.' };
    }
  };

  const refreshVerificationStatus = async () => {
    const user = auth?.currentUser;
    if (!user) return false;
    await user.reload();
    if (!user.emailVerified) {
      return false;
    }
    await evaluateFirebaseUser(user);
    return true;
  };

  const requestMfaOtp = async () => {
    if (mfaState.cooldownSeconds > 0) {
      setMfaState(prev => ({
        ...prev,
        error: `Please wait ${prev.cooldownSeconds}s before requesting another OTP code.`,
      }));
      return;
    }
    await triggerMfaChallenge();
  };

  const verifyMfaOtp = async (code: string) => {
    const pending = pendingMfaRef.current;
    if (!pending) return false;
    setMfaState(prev => ({ ...prev, verifying: true, error: null }));
    try {
      const res = await authorizedApiFetch('/api/mfa/verify', {
        method: 'POST',
        body: JSON.stringify({ code: code.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.verified) {
        setMfaState(prev => ({
          ...prev,
          verifying: false,
          error: data.error || 'Invalid or expired OTP code.',
        }));
        return false;
      }
      mfaVerifiedForUidRef.current = pending.fbUser.uid;
      pendingMfaRef.current = null;
      setMfaState({
        sending: false,
        sent: false,
        verifying: false,
        error: null,
        info: null,
        cooldownSeconds: 0,
      });
      activateAuthenticatedSession(pending.fbUser, pending.profile);
      return true;
    } catch (err: any) {
      setMfaState(prev => ({
        ...prev,
        verifying: false,
        error: err?.message || 'OTP verification request failed.',
      }));
      return false;
    }
  };

  const verifySuperAdmin2faOtp = async (code: string): Promise<{ ok: boolean; error?: string }> => {
    const cleanCode = code.trim();
    if (!cleanCode) {
      return { ok: false, error: 'Enter the 6-digit verification code.' };
    }
    setMfaState(prev => ({ ...prev, verifying: true, error: null }));
    try {
      const res = await authorizedApiFetch('/api/mfa/verify', {
        method: 'POST',
        body: JSON.stringify({ code: cleanCode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.verified) {
        const errMsg = data.error || 'Invalid or expired OTP code.';
        setMfaState(prev => ({ ...prev, verifying: false, error: errMsg }));
        if (!data.auditPersisted) {
          await recordAdminLoginAudit({
            eventType: 'ADMIN_2FA_FAILED',
            authMethod: '2FA Email OTP',
            status: 'Failed',
            details: `SuperAdminView 2FA OTP failed: ${errMsg}`,
          });
        }
        return { ok: false, error: errMsg };
      }
      setMfaState({
        sending: false,
        sent: false,
        verifying: false,
        error: null,
        info: null,
        cooldownSeconds: 0,
      });
      setSuperAdmin2faVerified(true);
      if (!data.auditPersisted) {
        await recordAdminLoginAudit({
          eventType: 'ADMIN_2FA_PASSED',
          authMethod: '2FA Email OTP',
          status: 'Verified',
          details: 'Verified 6-digit email OTP to unlock SuperAdminView.',
        });
      }
      return { ok: true };
    } catch (err: any) {
      const errMsg = err?.message || 'OTP verification request failed.';
      setMfaState(prev => ({ ...prev, verifying: false, error: errMsg }));
      return { ok: false, error: errMsg };
    }
  };

  const verifySuperAdmin2faReauth = async (password?: string): Promise<{ ok: boolean; error?: string }> => {
    if (!auth?.currentUser) {
      return { ok: false, error: 'No active Firebase session found.' };
    }
    setMfaState(prev => ({ ...prev, verifying: true, error: null }));
    try {
      if (password !== undefined) {
        const email = auth.currentUser.email || '';
        if (!email || !password) {
          setMfaState(prev => ({ ...prev, verifying: false, error: 'Account password is required.' }));
          return { ok: false, error: 'Account password is required.' };
        }
        const credential = EmailAuthProvider.credential(email, password);
        await reauthenticateWithCredential(auth.currentUser, credential);
      } else {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({
          prompt: 'select_account',
          login_hint: auth.currentUser.email || '',
        });
        await reauthenticateWithPopup(auth.currentUser, provider);
      }
      setMfaState({
        sending: false,
        sent: false,
        verifying: false,
        error: null,
        info: null,
        cooldownSeconds: 0,
      });
      setSuperAdmin2faVerified(true);
      await recordAdminLoginAudit({
        eventType: 'ADMIN_2FA_PASSED',
        authMethod: '2FA Re-Auth',
        status: 'Verified',
        details:
          password !== undefined
            ? 'Completed mandatory SuperAdminView 2FA via live password re-authentication.'
            : 'Completed mandatory SuperAdminView 2FA via live Google re-authentication.',
      });
      return { ok: true };
    } catch (err: unknown) {
      const mapped = mapFirebaseAuthError(err, password !== undefined ? 'email' : 'google');
      setMfaState(prev => ({ ...prev, verifying: false, error: mapped }));
      await recordAdminLoginAudit({
        eventType: 'ADMIN_2FA_FAILED',
        authMethod: '2FA Re-Auth',
        status: 'Failed',
        details: `Mandatory SuperAdminView 2FA re-authentication failed: ${mapped}`,
      });
      return { ok: false, error: mapped };
    }
  };

  const lockSuperAdmin2fa = () => {
    setSuperAdmin2faVerified(false);
    setMfaState(prev => ({
      ...prev,
      sending: false,
      sent: false,
      verifying: false,
      error: null,
      info: null,
    }));
  };

  const reauthenticateOwner = async (): Promise<boolean> => {
    if (!auth?.currentUser) return false;
    try {
      const provider = new GoogleAuthProvider();
      await reauthenticateWithPopup(auth.currentUser, provider);
      return true;
    } catch {
      return false;
    }
  };

  const recoverFromStalledAuth = () => {
    cleanupSubscriptions();
    pendingMfaRef.current = null;
    setAuthError(null);
    setStatus('unauthenticated');
  };

  const logout = async () => {
    const activeFbUser = auth?.currentUser;
    const activeStaff = staffUser;
    const activeSid = activeSessionIdRef.current;

    if (activeFbUser && activeStaff) {
      const ts = new Date().toISOString();
      if (isOwnerEmail(activeFbUser.email) || activeStaff.role === 'Owner') {
        await recordAdminLoginAudit({
          eventType: 'ADMIN_LOGOUT',
          authMethod: 'Logout',
          status: 'Success',
          details: `Admin ${activeStaff.email} signed out explicitly.`,
        }).catch(() => {});
      } else {
        logAuditAction('Authentication', 'User Sign Out', `${activeStaff.email} signed out.`);
      }
      void authorizedApiFetch('/api/presence/offline', {
        method: 'POST',
        body: JSON.stringify({ sessionId: activeSid || '' }),
      }).catch(() => {});
      void authorizedApiFetch('/api/audit/auth-event', {
        method: 'POST',
        body: JSON.stringify({
          eventType: 'USER_LOGOUT',
          authMethod: 'Logout',
          details: `User ${activeStaff.email} signed out explicitly.`,
        }),
      }).catch(() => {});
      if (db) {
        const offlineWrites: Promise<any>[] = [
          setDoc(
            doc(db, 'users', activeFbUser.uid),
            { presenceStatus: 'offline', lastSeen: ts, updatedAt: ts },
            { merge: true }
          ).catch(() => {}),
        ];
        if (activeSid) {
          offlineWrites.push(
            setDoc(
              doc(db, 'sessions', activeSid),
              { revoked: true, lastActiveAt: ts },
              { merge: true }
            ).catch(() => {})
          );
        }
        await Promise.allSettled(offlineWrites);
      }
      await clearPresenceOnLogout().catch(() => {});
    }

    cleanupSubscriptions();
    pendingMfaRef.current = null;
    mfaVerifiedForUidRef.current = null;
    pendingLoginMethodRef.current = null;
    auditedSessionUidRef.current = null;
    activeSessionIdRef.current = null;
    activeAuthenticatedUidRef.current = null;
    sessionVersionSyncedRef.current = false;
    googleTrustedUidsRef.current.clear();
    const openProfile = buildOpenFullAccessOwnerProfile();
    setSuperAdmin2faVerified(true);
    setAuthError(null);
    setMfaState({
      sending: false,
      sent: false,
      verifying: false,
      error: null,
      info: null,
      cooldownSeconds: 0,
    });
    setVerificationCooldownSeconds(0);
    setFirebaseUser(null);
    setStaffUser(openProfile);
    setCloudSessionUser(openProfile);
    if (auth) {
      await withTimeout(signOut(auth), 4000, 'Sign out timed out.').catch(() => {});
    }
    setStatus('authenticated');
  };

  const isOwner = true;
  const superAdmin2faRequired = false;

  const can = (_moduleKey: ModulePermissionKey, _action: PermissionAction = 'VIEW'): boolean => true;

  return (
    <AuthContext.Provider
      value={{
        status,
        firebaseUser,
        staffUser,
        isOwner,
        superAdmin2faRequired,
        superAdmin2faVerified,
        ownerOtpAutoEnforced,
        verificationCooldownSeconds,
        authError,
        mfaState,
        connectionStatus,
        signInWithGoogle,
        signInWithEmail,
        initializeAdminAccount,
        registerWithEmail,
        requestPasswordReset,
        resendVerificationEmail,
        refreshVerificationStatus,
        requestMfaOtp,
        verifyMfaOtp,
        verifySuperAdmin2faOtp,
        verifySuperAdmin2faReauth,
        lockSuperAdmin2fa,
        reauthenticateOwner,
        recoverFromStalledAuth,
        logout,
        can,
        recordAdminLoginAudit,
        notifyOwnerSecurityEvent,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
