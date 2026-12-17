/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { formatSurahAudioNumber, getSurahAudioKey } from '../data/quranReciters';

export interface StoredSurahAudioRecord {
  key: string;
  reciterId: string;
  surahNumber: number;
  folder: string;
  size: number;
  mimeType: string;
  downloadedAt: number;
  blob: Blob;
}

export interface ReciterDownloadSummary {
  count: number;
  totalBytes: number;
  surahNumbers: number[];
}

const DB_NAME = 'ayahpulse_quran_audio_db';
const DB_VERSION = 1;
const STORE_NAME = 'surah_mp3s';

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openAudioDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'key' });
          store.createIndex('reciterId', 'reciterId', { unique: false });
          store.createIndex('surahNumber', 'surahNumber', { unique: false });
        }
      };

      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };

      request.onerror = () => {
        dbPromise = null;
        resolve(null);
      };

      request.onblocked = () => {
        resolve(null);
      };
    } catch {
      dbPromise = null;
      resolve(null);
    }
  });

  return dbPromise;
}

export async function getDownloadedSurahRecord(
  reciterId: string,
  surahNumber: number
): Promise<StoredSurahAudioRecord | null> {
  const db = await openAudioDatabase();
  if (!db) return null;

  const key = getSurahAudioKey(reciterId, surahNumber);
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        const result = req.result as StoredSurahAudioRecord | undefined;
        resolve(result && result.blob ? result : null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function getDownloadedSurahBlob(
  reciterId: string,
  surahNumber: number
): Promise<Blob | null> {
  const record = await getDownloadedSurahRecord(reciterId, surahNumber);
  return record?.blob ?? null;
}

export async function saveDownloadedSurahBlob(
  reciterId: string,
  folder: string,
  surahNumber: number,
  blob: Blob
): Promise<boolean> {
  const db = await openAudioDatabase();
  if (!db) return false;

  const safeSurah = Number(formatSurahAudioNumber(surahNumber));
  const record: StoredSurahAudioRecord = {
    key: getSurahAudioKey(reciterId, safeSurah),
    reciterId,
    surahNumber: safeSurah,
    folder,
    size: blob.size,
    mimeType: blob.type || 'audio/mpeg',
    downloadedAt: Date.now(),
    blob,
  };

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(record);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function deleteDownloadedSurah(
  reciterId: string,
  surahNumber: number
): Promise<boolean> {
  const db = await openAudioDatabase();
  if (!db) return false;

  const key = getSurahAudioKey(reciterId, surahNumber);
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function deleteAllDownloadsForReciter(reciterId: string): Promise<boolean> {
  const db = await openAudioDatabase();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const index = store.index('reciterId');
      const req = index.openKeyCursor(IDBKeyRange.only(reciterId));
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          store.delete(cursor.primaryKey);
          cursor.continue();
        }
      };
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function getAllDownloadSummaries(): Promise<
  Record<string, ReciterDownloadSummary>
> {
  const db = await openAudioDatabase();
  if (!db) return {};

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const summaries: Record<string, ReciterDownloadSummary> = {};
      const req = store.openCursor();

      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          const rec = cursor.value as StoredSurahAudioRecord;
          if (rec && rec.reciterId && Number.isInteger(rec.surahNumber)) {
            if (!summaries[rec.reciterId]) {
              summaries[rec.reciterId] = { count: 0, totalBytes: 0, surahNumbers: [] };
            }
            const entry = summaries[rec.reciterId];
            entry.count += 1;
            entry.totalBytes += typeof rec.size === 'number' ? rec.size : 0;
            entry.surahNumbers.push(rec.surahNumber);
          }
          cursor.continue();
        }
      };

      tx.oncomplete = () => {
        for (const summary of Object.values(summaries)) {
          summary.surahNumbers.sort((a, b) => a - b);
        }
        resolve(summaries);
      };
      tx.onerror = () => resolve({});
    } catch {
      resolve({});
    }
  });
}
