import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Download,
  Loader2,
  RefreshCw,
  WifiOff,
} from 'lucide-react';
import { api } from '../../services/api';
import { useBackendStatus } from '../../hooks/useBackendStatus';
import { useI18n } from '../../hooks/useI18n';
import { getDownloadedLesson } from '../../offline/db';
import {
  cleanupReplacedAssets,
  downloadLessonForOffline,
  requestPersistentStorage,
  supportsOfflineDownloads,
} from '../../offline/offlineService';
import type { DownloadedLesson, OfflineLesson } from '../../types';
import { Alert, Badge, Button, ProgressBar } from '../../components/ui';
import { formatBytes } from '../../utils/format';

type DownloadState = 'idle' | 'downloading' | 'failed';

export function OfflineDownloadPanel({ lessonId }: { lessonId: string }) {
  const { online } = useBackendStatus();
  const { language } = useI18n();
  const [local, setLocal] = useState<DownloadedLesson | null>(null);
  const [manifest, setManifest] = useState<OfflineLesson | null>(null);
  const [loadingLocal, setLoadingLocal] = useState(true);
  const [checkingManifest, setCheckingManifest] = useState(false);
  const [state, setState] = useState<DownloadState>('idle');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [manifestError, setManifestError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoadingLocal(true);
    getDownloadedLesson(lessonId)
      .then((record) => {
        if (!cancelled) setLocal(record);
      })
      .catch(() => {
        if (!cancelled) setManifestError('Offline storage could not be read in this browser.');
      })
      .finally(() => {
        if (!cancelled) setLoadingLocal(false);
      });
    return () => {
      cancelled = true;
    };
  }, [lessonId]);

  useEffect(() => {
    if (!online) {
      setCheckingManifest(false);
      return;
    }
    let cancelled = false;
    setCheckingManifest(true);
    setManifestError(null);
    api
      .offlineLesson(lessonId, language)
      .then(({ lesson }) => {
        if (!cancelled) setManifest(lesson);
      })
      .catch((err) => {
        if (!cancelled) setManifestError(err instanceof Error ? err.message : 'Could not check for updates.');
      })
      .finally(() => {
        if (!cancelled) setCheckingManifest(false);
      });
    return () => {
      cancelled = true;
    };
  }, [lessonId, online, language]);

  const updateAvailable = !!local && !!manifest && manifest.version !== local.version;
  const sizeBytes = manifest?.estimatedBytes ?? local?.sizeBytes ?? 0;

  const download = async () => {
    if (!online) {
      setError('Connect to the internet to download this lesson.');
      return;
    }
    if (!supportsOfflineDownloads()) {
      setError('This browser does not support offline lesson downloads.');
      return;
    }
    setState('downloading');
    setProgress(0);
    setError(null);
    try {
      await requestPersistentStorage();
      let snapshot = manifest;
      if (!snapshot) {
        const response = await api.offlineLesson(lessonId);
        snapshot = response.lesson;
        setManifest(snapshot);
      }
      const record = await downloadLessonForOffline(snapshot, setProgress);
      await cleanupReplacedAssets(local, record);
      setLocal(record);
      setState('idle');
    } catch (err) {
      setState('failed');
      setError(err instanceof Error ? err.message : 'The lesson could not be saved for offline reading.');
    }
  };

  const statusLabel = (() => {
    if (state === 'downloading') return 'Downloading';
    if (state === 'failed') return 'Failed';
    if (updateAvailable) return 'Update available';
    if (local) return 'Downloaded';
    return 'Not downloaded';
  })();

  const statusTone = state === 'failed' ? 'rose' : updateAvailable ? 'amber' : local ? 'emerald' : 'slate';

  return (
    <div data-testid="offline-download-panel" data-state={state} className="mt-4 rounded-xl border border-ink-200 bg-ink-50/60 p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-brand-700 ring-1 ring-ink-200">
            {local ? <CheckCircle2 size={16} /> : <Download size={16} />}
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-bold text-ink-900">Offline lesson</p>
              <span data-offline-state={statusLabel}>
                <Badge tone={statusTone}>{statusLabel}</Badge>
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-ink-500">
              {online ? (
                <>
                  {checkingManifest ? 'Checking for updates…' : sizeBytes ? `Approx. ${formatBytes(sizeBytes)}` : 'Size unavailable'}
                  {local && (
                    <span className="ml-1">
                      · saved {new Date(local.downloadedAt).toLocaleDateString('en-GB')} · v{local.version}
                    </span>
                  )}
                  {manifest && !local && <span className="ml-1">· includes {manifest.resources.length} image(s)</span>}
                </>
              ) : local ? (
                <>
                  Saved on this device · {formatBytes(local.sizeBytes)} · v{local.version}
                </>
              ) : (
                'Not available on this device. Reconnect to download it.'
              )}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {local && (
            <Link
              to={`/offline/${lessonId}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white px-3 py-1.5 text-xs font-semibold text-ink-700 hover:bg-ink-50"
            >
              <BookOpen size={13} /> Read offline
            </Link>
          )}
          <Button
            size="sm"
            variant={local && !updateAvailable ? 'secondary' : 'primary'}
            onClick={download}
            loading={state === 'downloading'}
            disabled={!online || loadingLocal}
          >
            {state === 'failed' || (!online && !local) ? <RefreshCw size={13} /> : <Download size={13} />}
            {state === 'downloading'
              ? `Saving ${progress}%`
              : updateAvailable
                ? 'Update download'
                : state === 'failed'
                  ? 'Retry download'
                  : local
                    ? 'Download again'
                    : 'Download for offline reading'}
          </Button>
        </div>
      </div>

      {state === 'downloading' && <ProgressBar className="mt-3" value={progress} max={100} tone="brand" />}

      {!online && (
        <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-amber-800">
          <WifiOff size={12} /> You are offline. A saved copy can still be read on this device.
        </p>
      )}

      {error && (
        <Alert tone="danger" className="mt-3">
          <span className="flex items-start gap-1.5">
            <AlertTriangle size={13} className="mt-0.5 shrink-0" />
            {error}
          </span>
        </Alert>
      )}

      {!error && manifestError && !local && (
        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-amber-800">
          <AlertTriangle size={12} /> {manifestError}
        </p>
      )}

      <p className="mt-2 text-[11px] leading-relaxed text-ink-500">
        Downloading saves the lesson text and images on this device. Assessments, scoring and rewards still require
        an internet connection. Browser storage can be cleared by the browser at any time.
      </p>

      {state === 'downloading' && (
        <p className="mt-1 flex items-center gap-1.5 text-[11px] text-ink-500">
          <Loader2 size={11} className="animate-spin" /> Verifying every resource before marking this download complete.
        </p>
      )}
    </div>
  );
}
