import type { FormSubmissionRecord } from '../types/erp';

const IDB_NAME = 'almadina_erp_monthly_forms_v1';
const IDB_VERSION = 1;
const STORE_NAME = 'formSubmissions';

function openFormsDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise(resolve => {
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('monthKey', 'monthKey', { unique: false });
          store.createIndex('submittedAt', 'submittedAt', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbSaveFormSubmission(record: FormSubmissionRecord): Promise<void> {
  const db = await openFormsDb();
  if (!db) return;
  await new Promise<void>(resolve => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(record);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function idbGetAllFormSubmissions(): Promise<FormSubmissionRecord[]> {
  const db = await openFormsDb();
  if (!db) return [];
  return new Promise(resolve => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        db.close();
        const rows = Array.isArray(req.result) ? (req.result as FormSubmissionRecord[]) : [];
        resolve(rows);
      };
      req.onerror = () => {
        db.close();
        resolve([]);
      };
    } catch {
      db.close();
      resolve([]);
    }
  });
}

export async function idbDeleteFormSubmission(id: string): Promise<void> {
  const db = await openFormsDb();
  if (!db) return;
  await new Promise<void>(resolve => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function postFormSubmissionToServer(record: FormSubmissionRecord): Promise<void> {
  if (typeof fetch === 'undefined' || typeof window === 'undefined') return;
  try {
    await fetch('/api/forms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record),
    });
  } catch {
    // IndexedDB retains offline copy safely
  }
}

export async function fetchFormSubmissionsFromServer(monthKey?: string): Promise<FormSubmissionRecord[]> {
  if (typeof fetch === 'undefined' || typeof window === 'undefined') return [];
  try {
    const query = monthKey ? `?month=${encodeURIComponent(monthKey)}` : '?month=all';
    const res = await fetch(`/api/forms${query}`, { method: 'GET' });
    if (!res.ok) return [];
    const data = (await res.json()) as { forms?: FormSubmissionRecord[] };
    return Array.isArray(data?.forms) ? data.forms : [];
  } catch {
    return [];
  }
}

export async function deleteFormSubmissionOnServer(id: string): Promise<void> {
  if (typeof fetch === 'undefined' || typeof window === 'undefined') return;
  try {
    await fetch(`/api/forms/${encodeURIComponent(id)}`, { method: 'DELETE' });
  } catch {
    // Ignore transient network errors
  }
}

// ---------------- DURABLE FULL-ERP STATE PERSISTENCE (ZERO LOCALSTORAGE) ----------------

const ERP_IDB_NAME = 'almadina_erp_state_v1';
const ERP_IDB_VERSION = 1;
const ERP_STORE_NAME = 'erpState';
const ERP_ACTIVE_KEY = 'active';

export interface PersistedErpEnvelope {
  version: 1;
  updatedAt: string;
  data: Record<string, any>;
}

function openErpStateDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise(resolve => {
    try {
      const req = indexedDB.open(ERP_IDB_NAME, ERP_IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(ERP_STORE_NAME)) {
          db.createObjectStore(ERP_STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbSaveErpStateSnapshot(envelope: PersistedErpEnvelope): Promise<void> {
  const db = await openErpStateDb();
  if (!db) return;
  await new Promise<void>(resolve => {
    try {
      const tx = db.transaction(ERP_STORE_NAME, 'readwrite');
      tx.objectStore(ERP_STORE_NAME).put({ id: ERP_ACTIVE_KEY, ...envelope });
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function idbLoadErpStateSnapshot(): Promise<PersistedErpEnvelope | null> {
  const db = await openErpStateDb();
  if (!db) return null;
  return new Promise(resolve => {
    try {
      const tx = db.transaction(ERP_STORE_NAME, 'readonly');
      const req = tx.objectStore(ERP_STORE_NAME).get(ERP_ACTIVE_KEY);
      req.onsuccess = () => {
        db.close();
        const row = req.result;
        if (row && typeof row === 'object' && row.data) {
          resolve({
            version: 1,
            updatedAt: String(row.updatedAt || ''),
            data: row.data,
          });
        } else {
          resolve(null);
        }
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function idbClearErpStateSnapshot(): Promise<void> {
  const db = await openErpStateDb();
  if (!db) return;
  await new Promise<void>(resolve => {
    try {
      const tx = db.transaction(ERP_STORE_NAME, 'readwrite');
      tx.objectStore(ERP_STORE_NAME).delete(ERP_ACTIVE_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function postErpStateToServer(envelope: PersistedErpEnvelope): Promise<void> {
  if (typeof fetch === 'undefined' || typeof window === 'undefined') return;
  try {
    await fetch('/api/erp-state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(envelope),
    });
  } catch {
    // IndexedDB retains offline copy safely
  }
}

export async function fetchErpStateFromServer(): Promise<PersistedErpEnvelope | null> {
  if (typeof fetch === 'undefined' || typeof window === 'undefined') return null;
  try {
    const res = await fetch('/api/erp-state', { method: 'GET' });
    if (!res.ok) return null;
    const payload = (await res.json()) as { state?: PersistedErpEnvelope | null };
    if (payload?.state && typeof payload.state === 'object' && payload.state.data) {
      return payload.state;
    }
    return null;
  } catch {
    return null;
  }
}

export async function deleteErpStateOnServer(): Promise<void> {
  if (typeof fetch === 'undefined' || typeof window === 'undefined') return;
  try {
    await fetch('/api/erp-state', { method: 'DELETE' });
  } catch {
    // Ignore transient network errors
  }
}
