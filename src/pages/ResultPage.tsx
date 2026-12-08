import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ClipboardCheck,
  Info,
  RefreshCw,
  ShieldCheck,
  Wifi,
  XCircle,
} from 'lucide-react';
import { api, ApiError } from '../services/api';
import { usePolling } from '../hooks/usePolling';
import { useI18n } from '../hooks/useI18n';
import { Alert, Badge, Button, Card, DemoBadge, ProgressBar, StatusPill } from '../components/ui';
import { RewardTimeline } from '../features/rewards/RewardTimeline';
import { STATUS_META } from '../utils/status';
import { formatMb } from '../utils/format';
import type { RewardTransaction, SubmitResult } from '../types';

interface ResultPayload {
  result: SubmitResult;
  campaignId: string;
  learnerName?: string;
}

function readPayload(state: unknown, campaignId: string): ResultPayload | null {
  if (state && typeof state === 'object' && 'result' in state) return state as ResultPayload;
  try {
    const raw = sessionStorage.getItem('edureward.lastResult');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ResultPayload;
    if (parsed.campaignId !== campaignId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function ResultPage() {
  const { campaignId = '' } = useParams();
  const { t } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();
  const payload = readPayload(location.state, campaignId);
  const [claimFeedback, setClaimFeedback] = useState<{ tone: 'warning' | 'success' | 'danger'; text: string } | null>(
    null,
  );
  const [claiming, setClaiming] = useState(false);

  const rewardId = payload?.result.reward?.id ?? null;
  const { data: liveReward, refresh } = usePolling(async () => {
    if (!rewardId) return null;
    const { transaction } = await api.transaction(rewardId);
    return transaction;
  }, rewardId ? 2000 : 0, [rewardId]);

  if (!payload) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <Card className="p-6 text-center">
          <p className="text-sm font-semibold text-ink-800">No recent assessment result on this device.</p>
          <Link to={`/campaigns/${campaignId}`} className="mt-3 inline-block text-sm font-semibold text-brand-700">
            Return to the campaign
          </Link>
        </Card>
      </div>
    );
  }

  const { result } = payload;
  const isPre = result.attempt.phase === 'PRE';
  const passed = result.attempt.passed;
  const reward = (liveReward as RewardTransaction | null) ?? result.reward;
  const transient = reward && ['PENDING', 'ISSUING', 'RECONCILIATION'].includes(reward.status);

  const attemptAgain = async () => {
    if (!reward) return;
    setClaiming(true);
    setClaimFeedback(null);
    try {
      const response = await api.claimReward(reward.learnerId, reward.campaignId);
      setClaimFeedback({
        tone: response.duplicate ? 'warning' : 'success',
        text: response.message,
      });
      await refresh(true);
    } catch (err) {
      setClaimFeedback({
        tone: 'danger',
        text: err instanceof ApiError ? err.message : 'Claim request failed.',
      });
    } finally {
      setClaiming(false);
    }
  };

  const reconcileNow = async () => {
    if (!reward) return;
    try {
      await api.reconcile(reward.id);
      await refresh(true);
    } catch (err) {
      setClaimFeedback({ tone: 'danger', text: err instanceof Error ? err.message : 'Reconciliation failed.' });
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
        <div className={`px-5 py-6 text-center sm:px-8 ${passed ? 'bg-emerald-50/60' : 'bg-ink-50'}`}>
          <ScoreRing percentage={result.attempt.percentage} passed={!!passed} />
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-ink-950">
            {isPre ? 'Pre-assessment complete' : passed ? 'You passed — reward unlocked' : 'Not quite yet'}
          </h1>
          <p className="mx-auto mt-1 max-w-lg text-sm text-ink-600">
            {isPre
              ? 'This score measures your starting point. Pre-assessment results do not affect reward eligibility.'
              : passed
                ? 'Your post-assessment was scored on the server and met the campaign threshold.'
                : `You need ${result.attempt.passThreshold}% to qualify for the reward. Review the worked solutions below and try again.`}
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-ink-500">
            <Badge tone="slate">{isPre ? 'Pre-assessment' : 'Post-assessment'}</Badge>
            <span>
              {result.attempt.score}/{result.attempt.total} correct · {result.attempt.percentage}%
            </span>
            {payload.learnerName && <span>· {payload.learnerName}</span>}
          </div>
        </div>

        <div className="space-y-5 p-5 sm:p-7">
          {isPre && (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-relaxed text-ink-500">
                Next: consolidate the lesson, then take the post-assessment. Only the post-assessment decides the
                reward.
              </p>
              <div className="flex shrink-0 gap-2">
                <Link
                  to={`/campaigns/${campaignId}/lesson`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white px-3.5 py-2 text-xs font-semibold text-ink-700"
                >
                  Review lesson
                </Link>
                <Link
                  to={`/campaigns/${campaignId}/post`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-bold text-white"
                >
                  Post-assessment <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          )}

          {!isPre && !passed && (
            <div className="flex flex-col gap-3 rounded-2xl border border-ink-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-bold text-ink-900">Ready for another attempt?</p>
                <p className="mt-0.5 text-xs text-ink-500">
                  The campaign applies a short cooldown between post-assessment attempts. Eligibility is re-checked
                  from scratch each time.
                </p>
              </div>
              <Link
                to={`/campaigns/${campaignId}/post`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-ink-950 px-4 py-2 text-xs font-bold text-white"
              >
                Retake assessment <ArrowRight size={13} />
              </Link>
            </div>
          )}

          {!isPre && passed && (
            <div className="rounded-2xl border border-ink-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-2 text-sm font-bold text-ink-900">
                  <Wifi size={16} className="text-brand-700" /> Reward transaction
                  <DemoBadge>Simulated provider</DemoBadge>
                </p>
                {reward && (
                  <div className="flex items-center gap-2">
                    <StatusPill status={reward.status} />
                    {reward.status === 'RECONCILIATION' && (
                      <Button size="sm" variant="secondary" onClick={reconcileNow}>
                        <RefreshCw size={13} /> Reconcile now
                      </Button>
                    )}
                  </div>
                )}
              </div>

              {!reward && result.rewardError && (
                <Alert tone="warning" className="mt-3" title="Eligible, but the reward could not be reserved">
                  {result.rewardError.message} This is checked inside the reward engine against budget and capacity.
                </Alert>
              )}

              {reward && (
                <>
                  <div className="mt-3 grid gap-2 rounded-xl bg-ink-50 p-3 text-xs text-ink-600 sm:grid-cols-3">
                    <p>
                      Amount{' '}
                      <span className="font-bold text-ink-900">{formatMb(reward.amountMb)}</span>
                    </p>
                    <p>
                      Attempts <span className="font-bold text-ink-900">{reward.attemptCount}</span>
                    </p>
                    <p>
                      Tx ID <span className="font-mono text-[10px] text-ink-700">{reward.id}</span>
                    </p>
                  </div>

                  <p className="mt-2 text-[11px] leading-relaxed text-ink-500">
                    {t(`statusDesc.${reward.status}`)}
                    {transient && ' This page refreshes automatically.'}
                    {reward.status === 'RECONCILIATION' &&
                      ' The provider may have delivered the bundle even though the acknowledgement was lost. Reconciliation checks the provider record before anything else happens.'}
                  </p>

                  {claimFeedback && (
                    <Alert tone={claimFeedback.tone} className="mt-3">
                      {claimFeedback.text}
                    </Alert>
                  )}

                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button size="sm" variant="secondary" onClick={attemptAgain} loading={claiming}>
                      <ShieldCheck size={13} /> Try claiming again (duplicate test)
                    </Button>
                    <Link
                      to="/my-rewards"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white px-3.5 py-2 text-xs font-semibold text-ink-700"
                    >
                      View my rewards
                    </Link>
                  </div>

                  <div className="mt-4 border-t border-ink-100 pt-4">
                    <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-ink-400">
                      <ClipboardCheck size={12} /> Ledger events
                    </p>
                    <RewardTimeline events={reward.events} />
                  </div>

                  {reward.providerRecord && (
                    <div className="mt-3 rounded-xl border border-ink-100 bg-ink-50 p-3 text-[11px] text-ink-600">
                      <p className="font-semibold text-ink-700">Simulated provider record</p>
                      <p className="mt-0.5">
                        Status <span className="font-mono">{reward.providerRecord.status}</span> · mode{' '}
                        <span className="font-mono">{reward.providerRecord.mode}</span> · ref{' '}
                        <span className="font-mono">{reward.providerRecord.providerRef || 'none'}</span>
                      </p>
                      <p className="mt-1 text-ink-400">
                        This is the provider's own record, used by reconciliation to determine what actually happened.
                      </p>
                    </div>
                  )}
                </>
              )}

              {!reward && !result.rewardError && (
                <Alert tone="info" className="mt-3">
                  The reward engine is preparing the transaction. Refresh in a moment.
                </Alert>
              )}
            </div>
          )}

          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-bold text-ink-900">Question review</p>
              <span className="text-[11px] text-ink-400">Server-scored</span>
            </div>
            <div className="space-y-2">
              {result.review.map((item, index) => (
                <details
                  key={item.id}
                  className="group rounded-xl border border-ink-200 bg-white px-3.5 py-2.5 open:bg-ink-50/50"
                >
                  <summary className="flex cursor-pointer list-none items-center gap-2.5">
                    {item.isCorrect ? (
                      <CheckCircle2 size={16} className="shrink-0 text-emerald-500" />
                    ) : (
                      <XCircle size={16} className="shrink-0 text-rose-500" />
                    )}
                    <span className="flex-1 text-xs font-medium text-ink-700">
                      {index + 1}. {item.prompt}
                    </span>
                    <span className="text-[10px] font-semibold text-ink-400 group-open:hidden">Review</span>
                  </summary>
                  <div className="mt-2 space-y-1.5 pl-7 text-xs">
                    <p className="text-ink-500">
                      Your answer:{' '}
                      <span className={item.isCorrect ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-700'}>
                        {item.yourAnswer ?? 'No answer'}
                      </span>
                    </p>
                    {!item.isCorrect && (
                      <p className="text-ink-500">
                        Correct answer: <span className="font-semibold text-ink-900">{item.correctAnswer}</span>
                      </p>
                    )}
                    <p className="rounded-lg bg-brand-50 px-2.5 py-2 leading-relaxed text-brand-900/80">
                      {item.explanation}
                    </p>
                  </div>
                </details>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-ink-100 pt-4">
            <Button variant="secondary" size="sm" onClick={() => navigate(`/campaigns/${campaignId}`)}>
              <ArrowLeft size={13} /> Campaign overview
            </Button>
            <Button variant="ghost" size="sm" onClick={() => navigate('/my-rewards')}>
              My rewards <ArrowRight size={13} />
            </Button>
          </div>
        </div>
      </Card>

      <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-400">
        <Info size={13} className="mt-0.5 shrink-0" />
        Eligibility is based only on the server-stored post-assessment score. The pre-assessment is a learning
        progress check and never gates the reward.
      </p>
    </div>
  );
}

function ScoreRing({ percentage, passed }: { percentage: number; passed: boolean }) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, percentage) / 100) * circumference;
  return (
    <div className="relative mx-auto h-24 w-24">
      <svg viewBox="0 0 80 80" className="h-24 w-24 -rotate-90">
        <circle cx="40" cy="40" r={radius} fill="none" strokeWidth="7" className="stroke-ink-200" />
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={passed ? 'stroke-emerald-500 transition-all duration-700' : 'stroke-ink-400 transition-all duration-700'}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-extrabold text-ink-950">{percentage}%</span>
        {passed ? (
          <BadgeCheck size={14} className="text-emerald-500" />
        ) : (
          <span className="text-[9px] font-bold uppercase tracking-wider text-ink-400">score</span>
        )}
      </div>
    </div>
  );
}
