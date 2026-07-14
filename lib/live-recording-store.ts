export interface StoredLiveRecording {
  blob: Blob;
  durationSeconds: number;
  mimeType: string;
  idempotencyKey: string;
}

const databaseName = "whisper-live-recordings";
const storeName = "recordings";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(storeName)) request.result.createObjectStore(storeName);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Recording storage could not be opened."));
  });
}

function runRequest<T>(database: IDBDatabase, mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, mode);
    const request = action(transaction.objectStore(storeName));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Recording storage operation failed."));
    transaction.oncomplete = () => database.close();
    transaction.onerror = () => reject(transaction.error ?? new Error("Recording storage transaction failed."));
  });
}

export async function saveLiveRecording(sessionId: string, recording: StoredLiveRecording): Promise<void> {
  const database = await openDatabase();
  await runRequest(database, "readwrite", (store) => store.put(recording, sessionId));
}

export async function loadLiveRecording(sessionId: string): Promise<StoredLiveRecording | null> {
  const database = await openDatabase();
  const result = await runRequest<StoredLiveRecording | undefined>(database, "readonly", (store) => store.get(sessionId));
  return result ?? null;
}

export async function removeLiveRecording(sessionId: string): Promise<void> {
  const database = await openDatabase();
  await runRequest(database, "readwrite", (store) => store.delete(sessionId));
}
