import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Clock3, GraduationCap, Target } from 'lucide-react';
import { api } from '../services/api';
import { useLearner } from '../hooks/useLearner';
import { useI18n } from '../hooks/useI18n';
import { usePolling } from '../hooks/usePolling';
import { Alert, Button, Card, Spinner } from '../components/ui';
import { LessonContent } from '../components/LessonContent';
import { OfflineDownloadPanel } from '../features/offline/OfflineDownloadPanel';

export function LessonPage() {
  const { campaignId = '' } = useParams();
  const { learner } = useLearner();
  const { language, t } = useI18n();
  const navigate = useNavigate();
  const { data, loading, error, refresh } = usePolling(
    () => api.campaign(campaignId, learner?.id, language),
    0,
    [campaignId, learner?.id, language],
  );
  const [completing, setCompleting] = useState(false);
  const [completeError, setCompleteError] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  if (loading && !data) return <Spinner label="Loading lesson…" />;
  if (error && !data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <Alert tone="danger">{error}</Alert>
        <p className="mt-4 text-sm text-ink-500">
          If you are offline, open your saved lesson instead:{' '}
          <Link to="/downloads" className="font-semibold text-brand-700 underline">
            My downloaded lessons
          </Link>
          .
        </p>
      </div>
    );
  }
  const campaign = data?.campaign;
  if (!campaign) return null;

  if (!learner) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Card className="p-6">
          <Alert tone="warning" title="Sign in to start the lesson">
            Return to the campaign page and sign in as a learner. Your progress must be attached to a learner
            account so the server can verify eligibility.
          </Alert>
          <Link to={`/campaigns/${campaignId}`} className="mt-4 inline-block text-sm font-semibold text-brand-700">
            ← Back to campaign
          </Link>
        </Card>
      </div>
    );
  }

  const lesson = campaign.lesson;
  if (!lesson) return <Alert tone="danger">This campaign has no lesson configured.</Alert>;
  const completed = !!campaign.learnerProgress?.lessonCompleted;

  const markComplete = async () => {
    setCompleting(true);
    setCompleteError(null);
    try {
      await api.completeLesson(lesson.id, learner.id);
      await refresh(true);
      navigate(`/campaigns/${campaignId}/pre`);
    } catch (err) {
      setCompleteError(err instanceof Error ? err.message : 'Could not record lesson completion.');
    } finally {
      setCompleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 sm:px-6">
      <Link
        to={`/campaigns/${campaignId}`}
        className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-500 hover:text-ink-800"
      >
        <ArrowLeft size={13} /> Back to campaign
      </Link>

      <Card className="mt-3 overflow-hidden">
        <div className="border-b border-ink-100 bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-ink-500">
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-brand-700">
              <GraduationCap size={12} /> {campaign.curriculum} · {campaign.level}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock3 size={12} /> ~{lesson.estimatedMinutes} {t('lesson.minutes')}
            </span>
            {completed && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">
                <CheckCircle2 size={12} /> {t('lesson.completed')}
              </span>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink-950">{lesson.title}</h1>
          <p className="mt-1 text-sm text-ink-500">{campaign.topic} · {campaign.title}</p>

          <div className="mt-4 rounded-xl border border-brand-100 bg-brand-50/60 p-3.5">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-800">
              <Target size={13} /> {t('lesson.objectives')}
            </p>
            <ul className="mt-1.5 space-y-1">
              {lesson.objectives.map((objective) => (
                <li key={objective} className="flex items-start gap-1.5 text-xs text-brand-900/80">
                  <CheckCircle2 size={12} className="mt-0.5 shrink-0 text-brand-600" />
                  {objective}
                </li>
              ))}
            </ul>
          </div>

          {language !== 'en' && (
            <Alert tone="warning" title={t('lesson.draftNoticeTitle')} className="mt-3">
              {t('lesson.draftNotice')}
            </Alert>
          )}
          {campaign.curriculumReviewStatus === 'PENDING_HUMAN_REVIEW' && (
            <p className="mt-2 text-[11px] text-ink-400">{t('lesson.curriculumNote')}</p>
          )}

          <OfflineDownloadPanel lessonId={lesson.id} />
        </div>

        <div className="p-5 sm:p-7">
          <LessonContent content={lesson.content} />
        </div>

        <div className="sticky bottom-0 border-t border-ink-100 bg-white/95 p-4 backdrop-blur sm:px-7">
          {completeError && (
            <Alert tone="danger" className="mb-3">
              {completeError}
            </Alert>
          )}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-ink-500">
              {t('lesson.footer')}
            </p>
            <Button onClick={markComplete} loading={completing} className="sm:shrink-0">
              <BookOpen size={15} />
              {completed ? t('lesson.continuePre') : t('lesson.markComplete')}
              <ArrowRight size={14} />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
