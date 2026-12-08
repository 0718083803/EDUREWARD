import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ClipboardCheck,
  Loader2,
  Lock,
  WifiOff,
} from 'lucide-react';
import { api, ApiError } from '../services/api';
import { useLearner } from '../hooks/useLearner';
import { useI18n } from '../hooks/useI18n';
import { useBackendStatus } from '../hooks/useBackendStatus';
import { Alert, Badge, Button, Card, ProgressBar, Spinner } from '../components/ui';
import type { AssessmentSession, CampaignDetail } from '../types';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

export function AssessmentPage({ phase }: { phase: 'PRE' | 'POST' }) {
  const { campaignId = '' } = useParams();
  const { learner } = useLearner();
  const { language, t } = useI18n();
  const { online } = useBackendStatus();
  const navigate = useNavigate();

  const [campaign, setCampaign] = useState<CampaignDetail | null>(null);
  const [session, setSession] = useState<AssessmentSession | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [index, setIndex] = useState(0);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [unansweredWarning, setUnansweredWarning] = useState(false);
  const startedRef = useRef(false);

  useEffect(() => {
    if (!campaignId) return;
    api
      .campaign(campaignId, learner?.id, language)
      .then(({ campaign: detail }) => setCampaign(detail))
      .catch(() => {});
    window.scrollTo({ top: 0 });
  }, [campaignId, learner?.id, language]);

  const start = useCallback(async () => {
    if (!learner) return;
    if (!online) {
      setError({
        message: 'Assessments require an internet connection. Reconnect before starting; downloaded lessons are still readable offline.',
      });
      return;
    }
    setStarting(true);
    setError(null);
    try {
      const { assessment } = await api.startAssessment({ learnerId: learner.id, campaignId, phase, language });
      setSession(assessment);
      setAnswers({});
      setIndex(0);
      setCountdown(0);
    } catch (err) {
      if (err instanceof ApiError) {
        const retryAfter = Number((err.details as { retryAfterSeconds?: number } | undefined)?.retryAfterSeconds || 0);
        if (retryAfter > 0) setCountdown(retryAfter);
        setError({ message: err.message, code: err.code });
      } else {
        setError({
          message: online
            ? 'Could not start the assessment.'
            : 'Assessments require an internet connection. Downloaded lessons remain readable offline.',
        });
      }
    } finally {
      setStarting(false);
    }
  }, [learner, campaignId, phase, online]);

  useEffect(() => {
    if (!learner || !online || startedRef.current) return;
    startedRef.current = true;
    start();
  }, [learner, online, start]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => setCountdown((value) => Math.max(0, value - 1)), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  if (!learner) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Card className="p-6">
          <Alert tone="warning" title="Sign in to take the assessment">
            Assessments are tied to a learner account and scored on the server.
          </Alert>
          <Link to={`/campaigns/${campaignId}`} className="mt-4 inline-block text-sm font-semibold text-brand-700">
            ← Back to campaign and sign in
          </Link>
        </Card>
      </div>
    );
  }

  if (!online && !session) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <Card className="p-6">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <WifiOff size={20} />
          </span>
          <h1 className="mt-3 text-lg font-bold text-ink-900">An internet connection is required for assessments</h1>
          <p className="mt-1 text-sm leading-relaxed text-ink-500">
            Questions, scoring, eligibility and rewards stay on the server. Your downloaded lessons can still be read
            offline, but they cannot be submitted for a reward until you reconnect.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              to="/downloads"
              className="inline-flex items-center rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700"
            >
              My downloaded lessons
            </Link>
            <Link
              to={`/campaigns/${campaignId}`}
              className="inline-flex items-center rounded-xl border border-ink-200 bg-white px-4 py-2.5 text-sm font-semibold text-ink-700 hover:bg-ink-50"
            >
              Back to campaign
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const closeToCampaign = (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Card className="p-6">
        <Alert tone={phase === 'POST' ? 'warning' : 'info'} title={error?.message || 'Assessment unavailable'}>
          {error?.code === 'LESSON_REQUIRED' && (
            <Link to={`/campaigns/${campaignId}/lesson`} className="font-semibold underline">
              Open the lesson first
            </Link>
          )}
          {error?.code === 'PRE_REQUIRED' && (
            <Link to={`/campaigns/${campaignId}/pre`} className="font-semibold underline">
              Complete the pre-assessment first
            </Link>
          )}
          {error?.code === 'ASSESSMENT_COOLDOWN' && countdown > 0 && (
            <p className="mt-1">You can try again in {countdown}s.</p>
          )}
        </Alert>
        <div className="mt-4 flex flex-wrap gap-2">
          {error?.code === 'ASSESSMENT_COOLDOWN' && (
            <Button size="sm" disabled={countdown > 0} onClick={start} loading={starting}>
              {countdown > 0 ? `Wait ${countdown}s` : 'Try again'}
            </Button>
          )}
          <Link
            to={`/campaigns/${campaignId}`}
            className="inline-flex items-center rounded-xl border border-ink-200 bg-white px-3.5 py-2 text-xs font-semibold text-ink-700"
          >
            Back to campaign
          </Link>
        </div>
      </Card>
    </div>
  );

  if (error && !session) return closeToCampaign;
  if (starting && !session) return <Spinner label="Preparing your questions…" />;
  if (!session) return <Spinner label="Loading assessment…" />;

  const question = session.questions[index];
  const selected = answers[question.id];
  const isLast = index === session.questions.length - 1;
  const answeredCount = Object.keys(answers).length;

  const choose = (optionIndex: number) => {
    setAnswers((current) => ({ ...current, [question.id]: optionIndex }));
    setUnansweredWarning(false);
  };

  const next = () => {
    if (selected === undefined) {
      setUnansweredWarning(true);
      return;
    }
    setIndex((value) => Math.min(session.questions.length - 1, value + 1));
  };

  const submit = async () => {
    if (!online) {
      setError({ message: 'Reconnect before submitting. Answers are scored only on the server.' });
      return;
    }
    if (selected === undefined) {
      setUnansweredWarning(true);
      return;
    }
    if (answeredCount < session.questions.length) {
      setUnansweredWarning(true);
      const firstUnanswered = session.questions.findIndex((item) => answers[item.id] === undefined);
      if (firstUnanswered >= 0) setIndex(firstUnanswered);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const result = await api.submitAssessment(session.sessionId, {
        learnerId: learner.id,
        answers,
      });
      const payload = { result, campaignId, learnerName: learner.name };
      sessionStorage.setItem('edureward.lastResult', JSON.stringify(payload));
      navigate(`/campaigns/${campaignId}/result`, { state: payload });
    } catch (err) {
      setError({ message: err instanceof Error ? err.message : 'Submission failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 pb-16 sm:px-6">
      {!online && (
        <Alert tone="warning" className="mt-5">
          You are offline. You can review this page, but submitting answers requires an internet connection. Nothing is
          scored or rewarded on this device.
        </Alert>
      )}
      <Link
        to={`/campaigns/${campaignId}`}
        className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-500 hover:text-ink-800"
      >
        <ArrowLeft size={13} /> Back to campaign
      </Link>

      <Card className="mt-3 overflow-hidden">
        <div className="border-b border-ink-100 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge tone={phase === 'PRE' ? 'sky' : 'brand'}>
                {phase === 'PRE' ? t('assessment.pre') : t('assessment.post')}
              </Badge>
              <span className="text-[11px] font-medium text-ink-500">{campaign?.title}</span>
            </div>
            <span className="text-[11px] font-bold text-ink-600">
              {index + 1} / {session.questions.length}
            </span>
          </div>
          <ProgressBar
            className="mt-3"
            value={index + (selected !== undefined ? 1 : 0)}
            max={session.questions.length}
            tone={phase === 'PRE' ? 'amber' : 'brand'}
          />
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-ink-500">
            <Lock size={12} />
            {phase === 'PRE'
              ? t('assessment.measures')
              : t('assessment.needsScore', { threshold: session.passThreshold })}
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
            {t('assessment.question', { number: index + 1 })}
          </p>
          <h1 className="mt-1 text-lg font-bold leading-snug text-ink-950">{question.prompt}</h1>

          <div className="mt-4 space-y-2">
            {question.options.map((option, optionIndex) => {
              const active = selected === optionIndex;
              return (
                <button
                  key={optionIndex}
                  onClick={() => choose(optionIndex)}
                  className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition ${
                    active
                      ? 'border-brand-500 bg-brand-50/60 ring-2 ring-brand-500/20'
                      : 'border-ink-200 bg-white hover:border-ink-300 hover:bg-ink-50/50'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      active ? 'bg-brand-600 text-white' : 'bg-ink-100 text-ink-600'
                    }`}
                  >
                    {LETTERS[optionIndex]}
                  </span>
                  <span className="text-sm font-medium text-ink-800">{option}</span>
                  {active && <CheckCircle2 size={16} className="ml-auto text-brand-600" />}
                </button>
              );
            })}
          </div>

          {unansweredWarning && selected === undefined && (
            <Alert tone="warning" className="mt-3">
              {t('assessment.chooseAnswer')}
            </Alert>
          )}

          {error && (
            <Alert tone="danger" className="mt-3">
              {error.message}
            </Alert>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-ink-100 p-4">
          <Button
            variant="secondary"
            size="sm"
            disabled={index === 0}
            onClick={() => setIndex((value) => Math.max(0, value - 1))}
          >
            <ChevronLeft size={14} /> Back
          </Button>
          <span className="text-[11px] text-ink-400">
            {t('assessment.answered', { count: answeredCount, total: session.questions.length })}
          </span>
          {isLast ? (
            <Button size="sm" onClick={submit} loading={submitting} disabled={!online} title={!online ? t('assessment.offlineNote') : undefined}>
              <ClipboardCheck size={14} /> {t('assessment.submit')}
            </Button>
          ) : (
            <Button size="sm" onClick={next} disabled={selected === undefined}>
              {t('assessment.next')} <ArrowRight size={14} />
            </Button>
          )}
        </div>
      </Card>

      <div className="mt-3 flex items-start gap-2 rounded-xl border border-ink-200/70 bg-white px-3.5 py-2.5 text-[11px] text-ink-500">
        <AlertTriangle size={13} className="mt-0.5 shrink-0 text-amber-500" />
        {t('assessment.singleUse')}
      </div>

      {submitting && (
        <div className="mt-3 flex items-center gap-2 text-xs text-ink-500">
          <Loader2 size={14} className="animate-spin" /> Scoring on the server and checking reward eligibility…
        </div>
      )}
    </div>
  );
}
