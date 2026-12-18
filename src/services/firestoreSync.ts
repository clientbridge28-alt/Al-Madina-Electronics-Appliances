import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  setDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { isOwnerEmail, ORG_ID, type AdminLoginAudit, type BackupRecord, type ModulePermissionKey, type PermissionAction, type PermissionsMatrix, type RoleTemplate, type SecurityEvent, type StaffInvite, type UserSession } from '../types/rbac';
import type { ShowroomSettings, AccountHead, User } from '../types/erp';

export function stripUndefined<T>(obj: T): T {
  if (Array.isArray(obj)) {
    return obj.map(item => stripUndefined(item)) as unknown as T;
  }
  if (obj !== null && typeof obj === 'object') {
    const clean: Record<string, any> = {};
    for (const [k, v] of Object.entries(obj as Record<string, any>)) {
      if (v !== undefined) {
        clean[k] = stripUndefined(v);
      }
    }
    return clean as T;
  }
  return obj;
}

export function sanitizeDocId(rawId: string): string {
  const cleaned = String(rawId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-');
  return (cleaned || `DOC-${Date.now()}`).slice(0, 128);
}

export type CloudCollectionName =
  | 'settings'
  | 'customers'
  | 'suppliers'
  | 'employees'
  | 'attendance'
  | 'visitors'
  | 'products'
  | 'warehouses'
  | 'stockTransfers'
  | 'stockAdjustments'
  | 'purchases'
  | 'purchaseReturns'
  | 'sales'
  | 'salesReturns'
  | 'installments'
  | 'installmentCommitments'
  | 'accounts'
  | 'vouchers'
  | 'cheques'
  | 'targets'
  | 'tasks'
  | 'auditLogs'
  | 'backups'
  | 'users'
  | 'users_public'
  | 'roles'
  | 'sessions'
  | 'securityEvents'
  | 'adminLoginAudits'
  | 'formSubmissions';

export interface CloudSyncCallbacks {
  onCollectionUpdate: (name: CloudCollectionName, docs: any[]) => void;
  onSyncError?: (err: unknown) => void;
}

function userCanView(isOwner: boolean, perms: PermissionsMatrix, mod: ModulePermissionKey): boolean {
  if (isOwner) return true;
  const actions: PermissionAction[] | undefined = perms[mod];
  return Array.isArray(actions) && actions.includes('VIEW');
}

export function attachPermittedCloudListeners(
  uid: string,
  isOwner: boolean,
  permissions: PermissionsMatrix,
  callbacks: CloudSyncCallbacks
): () => void {
  if (!db) return () => {};
  const unsubs: Unsubscribe[] = [];

  const watchOrgCollection = (colName: CloudCollectionName, allowed: boolean) => {
    if (!allowed || !db) return;
    const q = query(collection(db, colName), where('orgId', '==', ORG_ID));
    const unsub = onSnapshot(
      q,
      snapshot => {
        const omitId = colName === 'settings' || colName === 'users_public';
        const rows = snapshot.docs.map(d =>
          omitId ? d.data() : { ...d.data(), id: d.data().id || d.id }
        );
        callbacks.onCollectionUpdate(colName, rows);
      },
      error => {
        try {
          handleFirestoreError(error, OperationType.LIST, colName);
        } catch (wrapped) {
          callbacks.onSyncError?.(wrapped);
        }
      }
    );
    unsubs.push(unsub);
  };

  watchOrgCollection('settings', true);
  watchOrgCollection('customers', userCanView(isOwner, permissions, 'customers') || userCanView(isOwner, permissions, 'pos') || userCanView(isOwner, permissions, 'installments'));
  watchOrgCollection('suppliers', userCanView(isOwner, permissions, 'suppliers') || userCanView(isOwner, permissions, 'purchases'));
  watchOrgCollection('employees', userCanView(isOwner, permissions, 'attendance') || userCanView(isOwner, permissions, 'targets'));
  watchOrgCollection('attendance', userCanView(isOwner, permissions, 'attendance'));
  watchOrgCollection('visitors', userCanView(isOwner, permissions, 'visitors'));
  watchOrgCollection('products', userCanView(isOwner, permissions, 'inventory') || userCanView(isOwner, permissions, 'pos') || userCanView(isOwner, permissions, 'purchases'));
  watchOrgCollection('warehouses', userCanView(isOwner, permissions, 'inventory') || userCanView(isOwner, permissions, 'pos') || userCanView(isOwner, permissions, 'purchases'));
  watchOrgCollection('stockTransfers', userCanView(isOwner, permissions, 'inventory'));
  watchOrgCollection('stockAdjustments', userCanView(isOwner, permissions, 'inventory'));
  watchOrgCollection('purchases', userCanView(isOwner, permissions, 'purchases'));
  watchOrgCollection('purchaseReturns', userCanView(isOwner, permissions, 'purchaseReturns') || userCanView(isOwner, permissions, 'purchases') || userCanView(isOwner, permissions, 'reports'));
  watchOrgCollection('sales', userCanView(isOwner, permissions, 'pos') || userCanView(isOwner, permissions, 'reports') || userCanView(isOwner, permissions, 'ledgers'));
  watchOrgCollection('salesReturns', userCanView(isOwner, permissions, 'salesReturns') || userCanView(isOwner, permissions, 'pos') || userCanView(isOwner, permissions, 'reports'));
  watchOrgCollection('installments', userCanView(isOwner, permissions, 'installments') || userCanView(isOwner, permissions, 'reports'));
  watchOrgCollection('installmentCommitments', userCanView(isOwner, permissions, 'installments') || userCanView(isOwner, permissions, 'reports'));
  watchOrgCollection('accounts', userCanView(isOwner, permissions, 'accounting') || userCanView(isOwner, permissions, 'ledgers') || userCanView(isOwner, permissions, 'reports'));
  watchOrgCollection('vouchers', userCanView(isOwner, permissions, 'accounting') || userCanView(isOwner, permissions, 'ledgers'));
  watchOrgCollection('cheques', userCanView(isOwner, permissions, 'cheques'));
  watchOrgCollection('targets', userCanView(isOwner, permissions, 'targets'));
  watchOrgCollection('tasks', userCanView(isOwner, permissions, 'tasks'));
  watchOrgCollection('auditLogs', isOwner || userCanView(isOwner, permissions, 'audit'));
  watchOrgCollection('backups', isOwner || userCanView(isOwner, permissions, 'audit'));
  watchOrgCollection('formSubmissions', userCanView(isOwner, permissions, 'dashboard') || userCanView(isOwner, permissions, 'pos') || userCanView(isOwner, permissions, 'installments'));

  if (isOwner) {
    watchOrgCollection('roles', true);
    watchOrgCollection('securityEvents', true);
    watchOrgCollection('adminLoginAudits', true);

    // Owner watches users & sessions for uid == current or all if bootstrapped owner
    const email = auth?.currentUser?.email?.toLowerCase();
    if (isOwnerEmail(email)) {
      const usersUnsub = onSnapshot(
        query(collection(db, 'users'), where('orgId', '==', ORG_ID)),
        snap => callbacks.onCollectionUpdate('users', snap.docs.map(d => d.data())),
        err => console.warn('Users snapshot warning:', err.message)
      );
      const sessUnsub = onSnapshot(
        query(collection(db, 'sessions'), where('orgId', '==', ORG_ID)),
        snap => callbacks.onCollectionUpdate('sessions', snap.docs.map(d => d.data())),
        err => console.warn('Sessions snapshot warning:', err.message)
      );
      unsubs.push(usersUnsub, sessUnsub);
    }
  } else {
    // Non-owner listens only to own sessions
    const ownSessUnsub = onSnapshot(
      query(collection(db, 'sessions'), where('uid', '==', uid)),
      snap => callbacks.onCollectionUpdate('sessions', snap.docs.map(d => d.data())),
      err => console.warn('Own sessions snapshot warning:', err.message)
    );
    unsubs.push(ownSessUnsub);
  }

  return () => {
    unsubs.forEach(u => u());
  };
}

export function buildCloudDocPayload(
  colName: CloudCollectionName,
  docId: string,
  payload: Record<string, any>
): Record<string, any> {
  const safeId = sanitizeDocId(docId);
  const omitId = colName === 'settings' || colName === 'users_public';
  const { id: _omitPayloadId, ...restPayload } = payload || {};
  return stripUndefined({
    ...restPayload,
    ...(omitId ? {} : { id: safeId }),
    orgId: ORG_ID,
  });
}

export async function persistCloudDoc(colName: CloudCollectionName, docId: string, payload: Record<string, any>): Promise<void> {
  if (!db || !auth?.currentUser) return;
  const safeId = sanitizeDocId(docId);
  const cleanPayload = buildCloudDocPayload(colName, safeId, payload);
  try {
    await setDoc(doc(db, colName, safeId), cleanPayload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${colName}/${safeId}`);
  }
}

export async function deleteCloudDoc(colName: CloudCollectionName, docId: string): Promise<void> {
  if (!db || !auth?.currentUser) return;
  const safeId = sanitizeDocId(docId);
  try {
    await deleteDoc(doc(db, colName, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${colName}/${safeId}`);
  }
}

export interface BatchWriteOp {
  collection: CloudCollectionName;
  id: string;
  data: Record<string, any>;
  merge?: boolean;
}

export async function commitCloudBatch(ops: BatchWriteOp[]): Promise<void> {
  if (!db || !auth?.currentUser || ops.length === 0) return;
  const CHUNK_SIZE = 400;
  try {
    for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
      const chunk = ops.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const op of chunk) {
        const safeId = sanitizeDocId(op.id);
        const clean = buildCloudDocPayload(op.collection, safeId, op.data);
        const ref = doc(db, op.collection, safeId);
        if (op.merge === false) {
          batch.set(ref, clean);
        } else {
          batch.set(ref, clean, { merge: true });
        }
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, ops.slice(0, 10).map(o => `${o.collection}/${o.id}`).join(','));
  }
}

export async function seedInitialCloudDefaultsIfNeeded(
  settings: ShowroomSettings,
  zeroedAccounts: AccountHead[],
  existingSettingsCount: number,
  existingAccountsCount: number
): Promise<void> {
  if (!db || !auth?.currentUser) return;
  const ops: BatchWriteOp[] = [];
  if (existingSettingsCount === 0) {
    ops.push({
      collection: 'settings',
      id: 'main',
      data: { ...settings, orgId: ORG_ID, updatedAt: new Date().toISOString() },
    });
  }
  if (existingAccountsCount === 0) {
    for (const acc of zeroedAccounts) {
      ops.push({
        collection: 'accounts',
        id: acc.id,
        data: { ...acc, orgId: ORG_ID },
      });
    }
  }
  if (ops.length > 0) {
    await commitCloudBatch(ops);
  }
}

export async function recordCloudBackupMetadata(backup: BackupRecord): Promise<void> {
  await persistCloudDoc('backups', backup.id, backup);
}

export async function persistRoleTemplate(role: RoleTemplate): Promise<void> {
  await persistCloudDoc('roles', role.id, role);
}

export async function persistUserSession(session: UserSession): Promise<void> {
  await persistCloudDoc('sessions', session.id, session);
}

export async function persistSecurityEvent(event: SecurityEvent): Promise<void> {
  await persistCloudDoc('securityEvents', event.id, event);
}

export async function persistAdminLoginAudit(audit: AdminLoginAudit): Promise<void> {
  await persistCloudDoc('adminLoginAudits', audit.id, audit);
}

export async function updateStaffMemberDoc(user: User): Promise<void> {
  const uid = user.uid || user.id;
  const normalizedSessionVersion =
    Number.isFinite(Number(user.sessionVersion)) && Number(user.sessionVersion) >= 1
      ? Math.floor(Number(user.sessionVersion))
      : 1;
  await persistCloudDoc('users', uid, {
    id: uid,
    uid,
    orgId: ORG_ID,
    name: user.name,
    email: user.email,
    role: user.role,
    customRoleName: user.customRoleName,
    phone: user.phone,
    avatar: user.avatar,
    active: Boolean(user.active),
    suspended: Boolean(user.suspended),
    suspendedReason: user.suspendedReason,
    emailVerified: user.emailVerified,
    mfaEnabled: user.mfaEnabled,
    pendingApproval: Boolean(user.pendingApproval),
    sessionVersion: normalizedSessionVersion,
    permissions: user.permissions || {},
    lastLogin: user.lastLogin,
    lastSeen: user.lastSeen,
    presenceStatus: user.presenceStatus,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt || new Date().toISOString(),
  });
  await persistCloudDoc('users_public', uid, {
    uid,
    orgId: ORG_ID,
    name: user.name,
    role: user.role,
    active: Boolean(user.active) && !Boolean(user.suspended),
  });
}

export async function persistStaffInviteDoc(invite: Omit<StaffInvite, 'id'>): Promise<StaffInvite> {
  if (!db || !auth?.currentUser) {
    throw new Error('Cloud Firestore is not connected.');
  }
  const normalizedEmail = invite.email.trim().toLowerCase();
  const payload: StaffInvite = stripUndefined({
    ...invite,
    id: normalizedEmail,
    orgId: ORG_ID,
    email: normalizedEmail,
  });
  try {
    await setDoc(doc(db, 'staffInvites', normalizedEmail), payload, { merge: true });
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `staffInvites/${normalizedEmail}`);
  }
}
