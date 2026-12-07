import {
  onDisconnect,
  onValue,
  push,
  ref,
  remove,
  serverTimestamp,
  set,
  type DatabaseReference,
  type Unsubscribe,
} from 'firebase/database';
import { rtdb } from './firebase';

export interface UserPresenceSnapshot {
  uid: string;
  online: boolean;
  activeConnections: number;
  lastOnlineAt: string | null;
  email?: string;
  displayName?: string;
}

export interface RawRtdbUserPresence {
  connections?: Record<string, { connectedAt?: number; userAgent?: string } | boolean>;
  lastOnline?: number;
  email?: string;
  displayName?: string;
}

/**
 * Pure helper to derive aggregated online/offline presence from multi-tab / multi-device RTDB connections.
 * Closing one browser tab keeps the user Online as long as another connection node remains active.
 */
export function computePresenceFromRaw(
  uid: string,
  raw: RawRtdbUserPresence | null | undefined
): UserPresenceSnapshot {
  const connectionsObj = raw?.connections && typeof raw.connections === 'object' ? raw.connections : {};
  const activeConnections = Object.values(connectionsObj).filter(Boolean).length;
  const lastOnlineMs =
    typeof raw?.lastOnline === 'number' && Number.isFinite(raw.lastOnline)
      ? raw.lastOnline
      : null;

  return {
    uid,
    online: activeConnections > 0,
    activeConnections,
    lastOnlineAt: lastOnlineMs ? new Date(lastOnlineMs).toISOString() : null,
    email: typeof raw?.email === 'string' ? raw.email : undefined,
    displayName: typeof raw?.displayName === 'string' ? raw.displayName : undefined,
  };
}

let activeUid: string | null = null;
let activeConnectionRef: DatabaseReference | null = null;
let activeConnectedUnsub: Unsubscribe | null = null;

/**
 * Starts real-time presence tracking for the authenticated user using `.info/connected`.
 * Registers a unique connection node under `/presence/{uid}/connections/{connId}` and arms
 * `onDisconnect().remove()` + `lastOnline` serverTimestamp before writing active status.
 */
export function startPresenceTracking(params: {
  uid: string;
  email?: string | null;
  displayName?: string | null;
}): () => void {
  stopPresenceTracking();

  if (!rtdb || !params.uid) {
    return () => {};
  }

  activeUid = params.uid;
  const database = rtdb;
  const connectedRef = ref(database, '.info/connected');
  const connectionsRef = ref(database, `presence/${params.uid}/connections`);
  const lastOnlineRef = ref(database, `presence/${params.uid}/lastOnline`);
  const emailRef = ref(database, `presence/${params.uid}/email`);
  const displayNameRef = ref(database, `presence/${params.uid}/displayName`);

  try {
    activeConnectedUnsub = onValue(
      connectedRef,
      snapshot => {
        if (snapshot.val() !== true || activeUid !== params.uid) return;

        // Clean any prior connection ref on reconnect before pushing a fresh node
        if (activeConnectionRef) {
          remove(activeConnectionRef).catch(() => {});
          activeConnectionRef = null;
        }

        const connRef = push(connectionsRef);
        activeConnectionRef = connRef;

        // Register server-side disconnect handlers first
        void onDisconnect(connRef).remove().catch(() => {});
        void onDisconnect(lastOnlineRef).set(serverTimestamp()).catch(() => {});

        // Set live connection and update profile metadata
        void set(connRef, {
          connectedAt: Date.now(),
        }).catch(() => {});

        void set(lastOnlineRef, serverTimestamp()).catch(() => {});
        if (params.email) {
          void set(emailRef, String(params.email).trim().toLowerCase().slice(0, 160)).catch(() => {});
        }
        if (params.displayName) {
          void set(displayNameRef, String(params.displayName).trim().slice(0, 160)).catch(() => {});
        }
      },
      err => {
        console.warn('RTDB presence tracking warning:', err?.message || err);
      }
    );
  } catch (err) {
    console.warn('Could not initialize RTDB presence:', err);
  }

  return () => {
    void clearPresenceOnLogout();
  };
}

export function stopPresenceTracking(): void {
  try {
    activeConnectedUnsub?.();
  } catch {
    // Ignore unsubscribe failure
  }
  activeConnectedUnsub = null;
}

/**
 * Explicitly clears the active device connection node and updates lastOnline before Firebase signOut.
 */
export async function clearPresenceOnLogout(): Promise<void> {
  const uid = activeUid;
  const connRef = activeConnectionRef;
  stopPresenceTracking();
  activeUid = null;
  activeConnectionRef = null;

  if (!rtdb || !uid) return;
  try {
    if (connRef) {
      await remove(connRef).catch(() => {});
    }
    await set(ref(rtdb, `presence/${uid}/lastOnline`), serverTimestamp()).catch(() => {});
  } catch {
    // Non-blocking on network loss
  }
}

/**
 * Subscribes Owner/SuperAdmin to live `/presence` map for all users.
 */
export function subscribeAllUserPresence(
  onChange: (presenceByUid: Record<string, UserPresenceSnapshot>) => void
): () => void {
  if (!rtdb) {
    onChange({});
    return () => {};
  }

  const allPresenceRef = ref(rtdb, 'presence');
  try {
    const unsub = onValue(
      allPresenceRef,
      snapshot => {
        const val = snapshot.val() as Record<string, RawRtdbUserPresence> | null;
        if (!val || typeof val !== 'object') {
          onChange({});
          return;
        }
        const result: Record<string, UserPresenceSnapshot> = {};
        for (const [uid, raw] of Object.entries(val)) {
          result[uid] = computePresenceFromRaw(uid, raw);
        }
        onChange(result);
      },
      err => {
        console.warn('RTDB presence list subscription warning:', err?.message || err);
      }
    );
    return () => {
      try {
        unsub();
      } catch {
        // Ignore unsubscribe error
      }
    };
  } catch {
    onChange({});
    return () => {};
  }
}
