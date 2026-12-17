const DB_NAME = 'pawon_pos_offline';
const DB_VERSION = 1;
const STORE_QUEUE = 'pending_transactions';
const STORE_CATALOG = 'catalog_snapshots';

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB tidak tersedia di browser ini.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_QUEUE)) {
        const queueStore = db.createObjectStore(STORE_QUEUE, {
          keyPath: 'client_tx_id',
        });
        queueStore.createIndex('created_at', 'created_at', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_CATALOG)) {
        db.createObjectStore(STORE_CATALOG, { keyPath: 'toko_id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Gagal membuka IndexedDB.'));
  });
}

function runTx(storeName, mode, executor) {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        let result;
        try {
          result = executor(store);
        } catch (err) {
          reject(err);
          db.close();
          return;
        }
        tx.oncomplete = () => {
          resolve(result?.result !== undefined ? result.result : result);
          db.close();
        };
        tx.onerror = () => {
          reject(tx.error || new Error('Transaksi IndexedDB gagal.'));
          db.close();
        };
      })
  );
}

export function generateClientTxId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `off-${crypto.randomUUID()}`;
  }
  return `off-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function saveCatalogSnapshot({ tokoId, barangs, kategoris, listToko }) {
  if (!tokoId) return;
  try {
    await runTx(STORE_CATALOG, 'readwrite', (store) =>
      store.put({
        toko_id: String(tokoId),
        barangs: barangs ?? [],
        kategoris: kategoris ?? [],
        listToko: listToko ?? [],
        updated_at: new Date().toISOString(),
      })
    );
  } catch {
    // Ignore storage errors on restricted browsers
  }
}

export async function getCatalogSnapshot(tokoId) {
  if (!tokoId) return null;
  try {
    return await runTx(STORE_CATALOG, 'readonly', (store) =>
      store.get(String(tokoId))
    );
  } catch {
    return null;
  }
}

export async function enqueueOfflineTransaction(entry) {
  const record = {
    client_tx_id: entry.client_tx_id || generateClientTxId(),
    payload: entry.payload,
    receipt: entry.receipt,
    created_at: entry.created_at || new Date().toISOString(),
    attempts: 0,
    last_error: null,
  };
  await runTx(STORE_QUEUE, 'readwrite', (store) => store.put(record));
  return record;
}

export async function getPendingTransactions() {
  try {
    const items = await runTx(STORE_QUEUE, 'readonly', (store) => store.getAll());
    if (!Array.isArray(items)) return [];
    return items.sort((a, b) =>
      String(a.created_at).localeCompare(String(b.created_at))
    );
  } catch {
    return [];
  }
}

export async function removePendingTransactions(clientTxIds) {
  if (!Array.isArray(clientTxIds) || clientTxIds.length === 0) return;
  await runTx(STORE_QUEUE, 'readwrite', (store) => {
    for (const id of clientTxIds) {
      store.delete(id);
    }
  });
}

export async function markPendingErrors(failedItems) {
  if (!Array.isArray(failedItems) || failedItems.length === 0) return;
  const db = await openDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_QUEUE, 'readwrite');
    const store = tx.objectStore(STORE_QUEUE);
    for (const fail of failedItems) {
      const req = store.get(fail.client_tx_id);
      req.onsuccess = () => {
        const rec = req.result;
        if (rec) {
          rec.attempts = (rec.attempts || 0) + 1;
          rec.last_error = fail.message || 'Gagal sinkronisasi';
          store.put(rec);
        }
      };
    }
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}
