import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Download,
  HardDrive,
  ShieldCheck,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { Alert, Badge, Button, Card, EmptyState, ProgressBar, Spinner } from '../components/ui';
import { useBackendStatus } from '../hooks/useBackendStatus';
import { deleteDownloadedLessonRecord, listDownloadedLessons } from '../offline/db';
import {
  LESSON_ASSET_CACHE,
  getStorageEstimate,
  isStoragePersisted,
  offlineAssetCacheUrl,
  removeCachedAssets,
  requestPersistentStorage,
  type StorageEstimate,
} from '../offline/offlineService';
import type { DownloadedLesson } from '../types';
import { formatBytes, formatDateTime } from '../utils/format';

export function DownloadsPage() {
  const { online } = useBackendStatus();
  const [records, setRecords] = useState<DownloadedLesson[]>([]);
  const [missingAssets, setMissingAssets] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [storage, setStorage] = useState<StorageEstimate | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [persistMessage, setPersistMessage] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const saved = await listDownloadedLessons();
      setRecords(saved);
      setStorage(await getStorageEstimate());
      setPersisted(await isStoragePersisted());

      if (typeof caches !== 'undefined') {
        const cache = await caches.open(LESSON_ASSET_CACHE);
        const checks: Record<string, boolean> = {};
        await Promise.all(
          saved.map(async (record) => {
            const responses = await Promise.all(
              record.resources.map((resource) => cache.match(offlineAssetCacheUrl(resource.url, record.version))),
            );
            checks[record.lessonId] = responses.some((response) => !response);
          }),
        );
        setMissingAssets(checks);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read downloaded lessons from this browser.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const remove = async (record: DownloadedLesson) => {
    if (!window.confirm(`Delete the offline copy of “${record.title}”? The lesson remains available online.`)) return;
    setDeleting(record.lessonId);
    setError(null);
    try {
      await removeCachedAssets(record.resources, record.version);
      await deleteDownloadedLessonRecord(record.lessonId);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete this download.');
    } finally {
      setDeleting(null);
    }
  };

  const keepOnDevice = async () => {
    setPersistMessage(null);
    const granted = await requestPersistentStorage();
    setPersisted(await isStoragePersisted());
    setPersistMessage(
      granted
        ? 'Persistent storage granted. The browser will try to keep downloads unless you clear site data.'
        : 'The browser did not grant persistent storage. Downloads may be removed if the device runs low on space.',
    );
  };

  const totalBytes = records.reduce((total, record) => total + record.sizeBytes, 0);
  const quotaPercent = storage?.quota ? Math.min(100, (storage.usage / storage.quota) * 100) : 0;

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 sm:px-6">
      <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-700">Available without internet</p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-ink-950">My downloaded lessons</h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-500">
            Read saved lessons, examples and diagrams offline. Assessments, scoring and rewards always need an
            internet connection.
          </p>
        </div>
        {!online && (
          <Badge tone="amber">
            <WifiOff size={12} /> Offline reading mode
          </Badge>
        )}
      </div>

      {error && (
        <Alert tone="danger" className="mt-4">
          {error}
        </Alert>
      )}

      {loading ? (
        <Spinner label="Opening downloaded lessons…" />
      ) : records.length === 0 ? (
        <Card className="mt-4">
          <EmptyState
            icon={<Download size={19} />}
            title="No lessons downloaded yet"
            body="Open a lesson while online and choose “Download for offline reading”. The saved copy then appears here."
            action={
              <Link
                to="/"
                className="inline-flex items-center rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700"
              >
                Browse campaigns
              </Link>
            }
          />
        </Card>
      ) : (
        <div className="mt-4 space-y-3">
          {records.map((record) => {
            const needsRefresh = missingAssets[record.lessonId];
            return (
              <div key={record.lessonId} data-testid={`download-item-${record.lessonId}`}>
                <Card className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="emerald">
                          <CheckCircle2 size={12} /> Available offline
                        </Badge>
                        {needsRefresh && <Badge tone="amber">Some images missing</Badge>}
                        <span className="text-[11px] font-semibold text-ink-400">v{record.version}</span>
                      </div>
                      <h2 className="mt-1.5 text-base font-bold text-ink-900">{record.title}</h2>
                      <p className="text-xs text-ink-500">
                        {record.subject} · {record.level} · {record.campaignTitle}
                      </p>
                      <p className="mt-1 text-[11px] text-ink-400">
                        {formatBytes(record.sizeBytes)} · downloaded {formatDateTime(record.downloadedAt)}
                      </p>
                      {needsRefresh && (
                        <p className="mt-1 text-[11px] text-amber-700">
                          The browser removed some saved image data. Reconnect and download this lesson again to
                          restore it.
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/offline/${record.lessonId}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-700"
                      >
                        <BookOpen size={14} /> Read offline
                      </Link>
                      {online && (
                        <Link
                          to={`/campaigns/${record.campaignId}/lesson`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white px-3 py-2 text-xs font-semibold text-ink-700 hover:bg-ink-50"
                        >
                          Open online lesson
                        </Link>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        loading={deleting === record.lessonId}
                        onClick={() => remove(record)}
                        aria-label={`Delete download: ${record.title}`}
                        className="text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 size={14} /> Delete
                      </Button>
                    </div>
                  </div>
                </Card>
              </div>
            );
          })}
        </div>
      )}

      <Card className="mt-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-ink-900">
              <HardDrive size={16} className="text-brand-600" /> Storage on this device
            </h2>
            <p className="mt-1 text-xs text-ink-500">
              {records.length} saved lesson{records.length === 1 ? '' : 's'} · {formatBytes(totalBytes)} estimated
              lesson data
              {storage?.supported ? ` · browser usage ${formatBytes(storage.usage)}` : ' · storage estimate unavailable'}
            </p>
          </div>
          {persisted !== null && (
            <Badge tone={persisted ? 'emerald' : 'amber'}>
              <ShieldCheck size={12} /> {persisted ? 'Persistent storage granted' : 'Best-effort storage'}
            </Badge>
          )}
        </div>

        {storage?.supported && storage.quota > 0 && (
          <div className="mt-3">
            <ProgressBar value={quotaPercent} max={100} tone={quotaPercent > 85 ? 'amber' : 'brand'} />
            <p className="mt-1 text-[10px] text-ink-400">
              Site storage used: {formatBytes(storage.usage)} of an approximate {formatBytes(storage.quota)} quota.
            </p>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={keepOnDevice} disabled={persisted === true}>
            <ShieldCheck size={14} /> Keep downloads on this device
          </Button>
          {!online && <span className="text-[11px] text-amber-700">Reconnect to re-download or update lessons.</span>}
        </div>
        {persistMessage && (
          <p className="mt-2 text-[11px] leading-relaxed text-ink-500" role="status">
            {persistMessage}
          </p>
        )}
        <p className="mt-2 text-[10px] leading-relaxed text-ink-400">
          EduReward cannot guarantee permanent retention. Browsers and device cleanup tools may evict site data; keep
          the original lesson available online.
        </p>
      </Card>

      {!online && (
        <Alert tone="info" className="mt-4">
          You are offline. Downloading, updating and deleting use only data already on this device; assessments and
          rewards remain unavailable until you reconnect.
        </Alert>
      )}
    </div>
  );
}
