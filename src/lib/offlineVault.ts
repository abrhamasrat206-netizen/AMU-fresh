const DB_NAME = 'amu_portal_offline_vault';
const DB_VERSION = 1;
const STORE_KV = 'kv_store';
const STORE_FILES = 'file_blobs';

export interface DeviceRecoveryRecord {
  uid?: string;
  email: string;
  emailVerified: boolean;
  phone: string;
  phoneVerified: boolean;
  deviceRecoveryId: string;
  displayName: string;
  studentId: string;
  departmentId: string;
  savedAt: string;
}

export interface StoredFileBlob {
  id: string;
  name: string;
  type: string;
  size: number;
  dataUrl: string;
  savedAt: string;
}

export interface PendingSyncMutation {
  id: string;
  collection: 'folders' | 'materials' | 'submissions' | 'notifications' | 'profile';
  action: 'upsert' | 'delete';
  docId: string;
  payload: Record<string, unknown>;
  queuedAt: string;
}

function openVaultDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_KV)) {
        db.createObjectStore(STORE_KV);
      }
      if (!db.objectStoreNames.contains(STORE_FILES)) {
        db.createObjectStore(STORE_FILES, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function vaultSet<T>(key: string, value: T): Promise<void> {
  try {
    const db = await openVaultDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readwrite');
      tx.objectStore(STORE_KV).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      localStorage.setItem(`amu_fallback_${key}`, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors
    }
  }
}

export async function vaultGet<T>(key: string): Promise<T | null> {
  try {
    const db = await openVaultDB();
    const res = await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readonly');
      const req = tx.objectStore(STORE_KV).get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
    if (res !== null) return res;
  } catch {
    // Fall back to localStorage
  }
  try {
    const raw = localStorage.getItem(`amu_fallback_${key}`);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function saveFileBlob(blob: StoredFileBlob): Promise<void> {
  const db = await openVaultDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_FILES, 'readwrite');
    tx.objectStore(STORE_FILES).put(blob);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getFileBlob(id: string): Promise<StoredFileBlob | null> {
  try {
    const db = await openVaultDB();
    return await new Promise<StoredFileBlob | null>((resolve, reject) => {
      const tx = db.transaction(STORE_FILES, 'readonly');
      const req = tx.objectStore(STORE_FILES).get(id);
      req.onsuccess = () => resolve((req.result as StoredFileBlob | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteFileBlob(id: string): Promise<void> {
  try {
    const db = await openVaultDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_FILES, 'readwrite');
      tx.objectStore(STORE_FILES).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore
  }
}

export async function saveDeviceRecovery(record: DeviceRecoveryRecord): Promise<void> {
  await vaultSet('device_phone_recovery', record);
  try {
    localStorage.setItem('amu_device_phone_recovery', JSON.stringify(record));
  } catch {
    // Ignore
  }
}

export async function loadDeviceRecovery(): Promise<DeviceRecoveryRecord | null> {
  const idbRecord = await vaultGet<DeviceRecoveryRecord>('device_phone_recovery');
  if (idbRecord) return idbRecord;
  try {
    const raw = localStorage.getItem('amu_device_phone_recovery');
    return raw ? (JSON.parse(raw) as DeviceRecoveryRecord) : null;
  } catch {
    return null;
  }
}

export async function clearDeviceRecovery(): Promise<void> {
  await vaultSet('device_phone_recovery', null);
  try {
    localStorage.removeItem('amu_device_phone_recovery');
  } catch {
    // Ignore
  }
}

export async function queueSyncMutation(mutation: PendingSyncMutation): Promise<void> {
  const existing = (await vaultGet<PendingSyncMutation[]>('pending_sync_queue')) ?? [];
  const filtered = existing.filter((m) => !(m.collection === mutation.collection && m.docId === mutation.docId));
  filtered.push(mutation);
  await vaultSet('pending_sync_queue', filtered);
}

export async function getSyncQueue(): Promise<PendingSyncMutation[]> {
  return (await vaultGet<PendingSyncMutation[]>('pending_sync_queue')) ?? [];
}

export async function clearSyncQueue(): Promise<void> {
  await vaultSet('pending_sync_queue', []);
}
