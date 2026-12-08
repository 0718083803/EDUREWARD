import type { DownloadedLesson, OfflineLesson, OfflineLessonResource } from '../types';
import { getDownloadedLesson, saveDownloadedLesson } from './db';

export const LESSON_ASSET_CACHE = 'edureward-lesson-assets-v1';

export interface StorageEstimate {
  usage: number;
  quota: number;
  supported: boolean;
}

export function supportsOfflineDownloads() {
  return typeof caches !== 'undefined' && typeof indexedDB !== 'undefined';
}

export function offlineAssetCacheUrl(url: string, version: string) {
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}edureward_version=${encodeURIComponent(version)}`;
}

async function assetCache() {
  if (!supportsOfflineDownloads()) {
    throw new Error('This browser does not support offline lesson downloads.');
  }
  return caches.open(LESSON_ASSET_CACHE);
}

export async function downloadLessonForOffline(
  lesson: OfflineLesson,
  onProgress?: (percent: number) => void,
): Promise<DownloadedLesson> {
  const cache = await assetCache();
  const resources = lesson.resources || [];
  const totalSteps = resources.length + 1;
  let completed = 0;
  const report = () => onProgress?.(Math.min(95, Math.round((completed / totalSteps) * 95)));
  report();

  try {
    for (const resource of resources) {
      const cacheUrl = offlineAssetCacheUrl(resource.url, lesson.version);
      const response = await fetch(cacheUrl, { cache: 'no-store' });
      if (!response.ok) {
        throw new Error(`Could not download ${resource.url} (HTTP ${response.status}).`);
      }
      if (!response.headers.get('content-type')?.startsWith('image/')) {
        throw new Error(`Unexpected content while downloading ${resource.url}.`);
      }
      await cache.put(cacheUrl, response.clone());
      completed += 1;
      report();
    }

    for (const resource of resources) {
      if (!(await cache.match(offlineAssetCacheUrl(resource.url, lesson.version)))) {
        throw new Error(`Verification failed for ${resource.url}.`);
      }
    }
  } catch (error) {
    throw new Error(
      error instanceof Error
        ? `Download interrupted: ${error.message} The previous saved copy, if any, was left untouched.`
        : 'Download interrupted before the lesson was fully saved.',
    );
  }

  const record: DownloadedLesson = {
    lessonId: lesson.id,
    campaignId: lesson.campaignId,
    campaignTitle: lesson.campaignTitle,
    title: lesson.title,
    subject: lesson.subject,
    level: lesson.level,
    curriculum: lesson.curriculum,
    topic: lesson.topic,
    objectives: lesson.objectives,
    content: lesson.content,
    estimatedMinutes: lesson.estimatedMinutes,
    version: lesson.version,
    resources,
    sizeBytes: lesson.estimatedBytes,
    downloadedAt: new Date().toISOString(),
  };

  await saveDownloadedLesson(record);

  const stored = await getDownloadedLesson(lesson.id);
  if (!stored || stored.version !== lesson.version) {
    throw new Error('The lesson could not be verified in offline storage.');
  }

  onProgress?.(100);
  return stored;
}

export async function removeCachedAssets(resources: OfflineLessonResource[], version: string) {
  if (!resources.length || typeof caches === 'undefined') return;
  const cache = await caches.open(LESSON_ASSET_CACHE);
  await Promise.all(
    resources.map((resource) =>
      cache.delete(offlineAssetCacheUrl(resource.url, version)).catch(() => false),
    ),
  );
}

export async function cleanupReplacedAssets(
  previous: DownloadedLesson | null,
  next: DownloadedLesson,
) {
  if (!previous || previous.version === next.version) return;
  await removeCachedAssets(previous.resources, previous.version);
}

export async function getStorageEstimate(): Promise<StorageEstimate> {
  if (!navigator.storage?.estimate) return { usage: 0, quota: 0, supported: false };
  try {
    const estimate = await navigator.storage.estimate();
    return { usage: estimate.usage || 0, quota: estimate.quota || 0, supported: true };
  } catch {
    return { usage: 0, quota: 0, supported: false };
  }
}

export async function isStoragePersisted() {
  if (!navigator.storage?.persisted) return false;
  try {
    return await navigator.storage.persisted();
  } catch {
    return false;
  }
}

export async function requestPersistentStorage() {
  if (!navigator.storage?.persist) return false;
  try {
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
