import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock3,
  Download,
  MapPin,
  WifiOff,
} from 'lucide-react';
import { Alert, Badge, Card, Spinner } from '../components/ui';
import { LessonContent, collectLessonHeadings } from '../components/LessonContent';
import { useBackendStatus } from '../hooks/useBackendStatus';
import { getDownloadedLesson, getReadingProgress, saveReadingProgress } from '../offline/db';
import { offlineAssetCacheUrl } from '../offline/offlineService';
import type { DownloadedLesson, LessonBlock } from '../types';
import { formatBytes, formatDateTime } from '../utils/format';

function versionedContent(lesson: DownloadedLesson): LessonBlock[] {
  return lesson.content.map((block) => {
    if (block.type !== 'image' || !block.src || !block.src.startsWith('/')) return block;
    return { ...block, src: offlineAssetCacheUrl(block.src, lesson.version) };
  });
}

export function OfflineLessonPage() {
  const { lessonId = '' } = useParams();
  const { online } = useBackendStatus();
  const [lesson, setLesson] = useState<DownloadedLesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resumedPercent, setResumedPercent] = useState<number | null>(null);
  const saveTimer = useRef<number | null>(null);
  const restoring = useRef(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getDownloadedLesson(lessonId)
      .then((record) => {
        if (!cancelled) setLesson(record);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not read this offline lesson.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [lessonId]);

  useEffect(() => {
    if (!lesson) return;
    let disposed = false;
    restoring.current = true;

    const save = () => {
      if (disposed || saveTimer.current) return;
      saveTimer.current = window.setTimeout(() => {
        const scrollable = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = scrollable > 0 ? window.scrollY / scrollable : 0;
        saveTimer.current = null;
        void saveReadingProgress(lesson.lessonId, ratio);
      }, 250);
    };

    const restore = async () => {
      try {
        const progress = await getReadingProgress(lesson.lessonId);
        if (disposed) return;
        window.setTimeout(() => {
          if (disposed) return;
          if (progress && progress.scrollRatio > 0.01) {
            const scrollable = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
            window.scrollTo({ top: Math.round(progress.scrollRatio * scrollable) });
            setResumedPercent(Math.round(progress.scrollRatio * 100));
          }
          window.setTimeout(() => {
            restoring.current = false;
          }, 120);
        }, 120);
      } catch {
        restoring.current = false;
      }
    };

    void restore();
    const onScroll = () => {
      if (!restoring.current) save();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      disposed = true;
      window.removeEventListener('scroll', onScroll);
      if (saveTimer.current) {
        window.clearTimeout(saveTimer.current);
        saveTimer.current = null;
      }
    };
  }, [lesson]);

  if (loading) return <Spinner label="Opening saved lesson…" />;

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <Alert tone="danger" title="Offline storage unavailable">
          {error}
        </Alert>
        <Link to="/downloads" className="mt-4 inline-block text-sm font-semibold text-brand-700">
          ← My downloaded lessons
        </Link>
      </div>
    );
  }

  if (!lesson) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <Card className="p-6 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-ink-100 text-ink-500">
            <WifiOff size={20} />
          </span>
          <h1 className="mt-3 text-lg font-bold text-ink-900">This lesson is not downloaded on this device</h1>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink-500">
            No saved copy was found for this lesson. Reconnect and use “Download for offline reading” from the lesson
            page, or open one of your existing downloads.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link
              to="/downloads"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700"
            >
              <Download size={15} /> My downloaded lessons
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white px-4 py-2.5 text-sm font-semibold text-ink-700 hover:bg-ink-50"
            >
              Browse campaigns
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const headings = collectLessonHeadings(lesson.content);

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 sm:px-6">
      <Link
        to="/downloads"
        className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-500 hover:text-ink-800"
      >
        <ArrowLeft size={13} /> My downloaded lessons
      </Link>

      <Card className="mt-3 overflow-hidden">
        <div className="border-b border-ink-100 bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-ink-500">
            <Badge tone="emerald">
              <CheckCircle2 size={12} /> Saved offline
            </Badge>
            <span className="inline-flex items-center gap-1">
              <Clock3 size={12} /> ~{lesson.estimatedMinutes} minutes
            </span>
            <span>v{lesson.version}</span>
            {resumedPercent !== null && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-brand-700">
                <MapPin size={11} /> Resumed at {resumedPercent}%
              </span>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink-950">{lesson.title}</h1>
          <p className="mt-1 text-sm text-ink-500">
            {lesson.subject} · {lesson.level} · {lesson.campaignTitle}
          </p>
          <p className="mt-2 text-[11px] text-ink-400">
            {formatBytes(lesson.sizeBytes)} · downloaded {formatDateTime(lesson.downloadedAt)}
          </p>

          <Alert tone="info" className="mt-4">
            You are reading a saved copy. Lessons and diagrams work offline; assessments, scoring and reward claims
            require an internet connection.
          </Alert>

          <div className="mt-4 rounded-xl border border-brand-100 bg-brand-50/60 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-brand-800">Learning objectives</p>
            <ul className="mt-1.5 space-y-1">
              {lesson.objectives.map((objective) => (
                <li key={objective} className="flex items-start gap-1.5 text-xs text-brand-900/80">
                  <CheckCircle2 size={12} className="mt-0.5 shrink-0 text-brand-600" />
                  {objective}
                </li>
              ))}
            </ul>
          </div>

          {headings.length > 0 && (
            <nav aria-label="Lesson contents" className="mt-4 rounded-xl border border-ink-200 bg-white p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">In this lesson</p>
              <ol className="mt-1.5 space-y-1">
                {headings.map((heading) => (
                  <li key={heading.id}>
                    <a
                      href={`#${heading.id}`}
                      onClick={(event) => {
                        event.preventDefault();
                        document.getElementById(heading.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className="text-xs font-semibold text-brand-700 hover:text-brand-900"
                    >
                      {heading.text}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          )}
        </div>

        <div className="p-5 sm:p-7">
          <LessonContent content={versionedContent(lesson)} />
        </div>

        <div className="border-t border-ink-100 bg-ink-50/60 p-4 sm:px-7">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-1.5 text-xs text-ink-500">
              <WifiOff size={13} />
              {online
                ? 'You are online now. Assessments and rewards are available from the campaign page.'
                : 'Reading is available offline. Reconnect to take assessments or claim a reward.'}
            </p>
            <div className="flex flex-wrap gap-2">
              {online ? (
                <Link
                  to={`/campaigns/${lesson.campaignId}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-700"
                >
                  <BookOpen size={13} /> Open campaign online
                </Link>
              ) : (
                <Badge tone="amber">
                  <WifiOff size={11} /> Offline reading only
                </Badge>
              )}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
