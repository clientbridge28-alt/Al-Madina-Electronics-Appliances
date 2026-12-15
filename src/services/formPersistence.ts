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
