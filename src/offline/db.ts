import type { DownloadedLesson, ReadingProgress } from '../types';

const DB_NAME = 'edureward-offline';
const DB_VERSION = 1;
export const LESSON_STORE = 'lessons';
export const PROGRESS_STORE = 'progress';

let databasePromise: Promise<IDBDatabase> | null = null;

function openDatabase() {
  if (databasePromise) return databasePromise;
  databasePromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('This browser does not support offline lesson storage.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(LESSON_STORE)) {
        db.createObjectStore(LESSON_STORE, { keyPath: 'lessonId' });
      }
      if (!db.objectStoreNames.contains(PROGRESS_STORE)) {
        db.createObjectStore(PROGRESS_STORE, { keyPath: 'lessonId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not open offline lesson storage.'));
    request.onblocked = () => reject(new Error('Offline lesson storage is blocked by another tab.'));
  });
  return databasePromise;
}

function requestAsPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Offline storage request failed.'));
  });
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error('Offline storage transaction failed.'));
    transaction.onabort = () => reject(transaction.error || new Error('Offline storage transaction was aborted.'));
  });
}

export async function saveDownloadedLesson(lesson: DownloadedLesson) {
  const db = await openDatabase();
  const transaction = db.transaction(LESSON_STORE, 'readwrite');
  transaction.objectStore(LESSON_STORE).put(lesson);
  await transactionDone(transaction);
}

export async function getDownloadedLesson(lessonId: string): Promise<DownloadedLesson | null> {
  const db = await openDatabase();
  const transaction = db.transaction(LESSON_STORE, 'readonly');
  const result = await requestAsPromise(transaction.objectStore(LESSON_STORE).get(lessonId));
  return (result as DownloadedLesson | undefined) ?? null;
}

export async function listDownloadedLessons(): Promise<DownloadedLesson[]> {
  const db = await openDatabase();
  const transaction = db.transaction(LESSON_STORE, 'readonly');
  const result = await requestAsPromise(transaction.objectStore(LESSON_STORE).getAll());
  return (result as DownloadedLesson[]).sort(
    (a, b) => new Date(b.downloadedAt).getTime() - new Date(a.downloadedAt).getTime(),
  );
}

export async function deleteDownloadedLessonRecord(lessonId: string) {
  const db = await openDatabase();
  const transaction = db.transaction([LESSON_STORE, PROGRESS_STORE], 'readwrite');
  transaction.objectStore(LESSON_STORE).delete(lessonId);
  transaction.objectStore(PROGRESS_STORE).delete(lessonId);
  await transactionDone(transaction);
}

export async function saveReadingProgress(lessonId: string, scrollRatio: number) {
  const db = await openDatabase();
  const unit = Math.min(1, Math.max(0, Number.isFinite(scrollRatio) ? scrollRatio : 0));
  const progress: ReadingProgress = {
    lessonId,
    scrollRatio: unit,
    updatedAt: new Date().toISOString(),
  };
  const transaction = db.transaction(PROGRESS_STORE, 'readwrite');
  transaction.objectStore(PROGRESS_STORE).put(progress);
  await transactionDone(transaction);
}

export async function getReadingProgress(lessonId: string): Promise<ReadingProgress | null> {
  const db = await openDatabase();
  const transaction = db.transaction(PROGRESS_STORE, 'readonly');
  const result = await requestAsPromise(transaction.objectStore(PROGRESS_STORE).get(lessonId));
  return (result as ReadingProgress | undefined) ?? null;
}
