import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  Clock3,
  ClipboardCheck,
  Landmark,
  Lock,
  Phone,
  ShieldCheck,
  Sparkles,
  Users,
  Wifi,
} from 'lucide-react';
import { api, ApiError } from '../services/api';
import { usePolling } from '../hooks/usePolling';
import { useLearner } from '../hooks/useLearner';
import { useI18n } from '../hooks/useI18n';
import { Alert, Badge, Button, Card, DemoBadge, EmptyState, ProgressBar, Spinner, StatusPill } from '../components/ui';
import { SignInCard } from '../features/learner/SignInCard';
import { formatMb, relativeTime } from '../utils/format';

export function CampaignDetail() {
  const { campaignId = '' } = useParams();
  const { learner } = useLearner();
  const { language, t } = useI18n();
  const { data, loading, error, refresh } = usePolling(
    () => api.campaign(campaignId, learner?.id, language),
    5000,
    [campaignId, learner?.id, language],
  );
  const [claiming, setClaiming] = useState(false);
  const [claimMessage, setClaimMessage] = useState<{ tone: 'success' | 'warning' | 'danger'; text: string } | null>(
    null,
  );

  if (loading && !data) return <Spinner label="Loading campaign…" />;
  if (error && !data) return <div className="mx-auto max-w-3xl px-4 py-12"><Alert tone="danger">{error}</Alert></div>;
  const campaign = data?.campaign;
  if (!campaign) return null;

  const progress = campaign.learnerProgress;
  const transaction = progress?.transaction;
  const postPassed = !!progress?.postAttempt?.passed;

  const claim = async () => {
    if (!learner) return;
    setClaiming(true);
    setClaimMessage(null);
    try {
      const result = await api.claimReward(learner.id, campaign.id);
      setClaimMessage({
        tone: result.duplicate ? 'warning' : 'success',
        text: result.duplicate
          ? `Duplicate claim rejected. Existing transaction ${result.transaction.id} returned — no second reward created.`
          : 'Reward claim accepted. Budget reserved and issuance attempted.',
      });
      await refresh(true);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Claim failed.';
      setClaimMessage({ tone: 'danger', text: message });
    } finally {
      setClaiming(false);
    }
  };

  const nextAction = (() => {
    if (!learner) return null;
    if (!progress?.lessonCompleted) {
      return { to: `/campaigns/${campaign.id}/lesson`, label: t('campaign.startLesson'), icon: BookOpen };
    }
    if (!progress.preAttempt) {
      return { to: `/campaigns/${campaign.id}/pre`, label: t('campaign.takePre'), icon: ClipboardCheck };
    }
    if (!progress.postAttempt) {
      return { to: `/campaigns/${campaign.id}/post`, label: t('campaign.takePost'), icon: Award };
    }
    if (!postPassed) {
      return { to: `/campaigns/${campaign.id}/post`, label: t('campaign.retakePost'), icon: Award };
    }
    return null;
  })();

  const steps = [
    {
      title: t('campaign.lessonStep'),
      detail: `~${campaign.lesson?.estimatedMinutes ?? 12} ${t('lesson.minutes')}`,
      done: !!progress?.lessonCompleted,
      to: `/campaigns/${campaign.id}/lesson`,
      icon: BookOpen,
    },
    {
      title: t('campaign.preStep'),
      detail: `${campaign.preQuestionCount} ${t('common.questions')}`,
      done: !!progress?.preAttempt,
      to: `/campaigns/${campaign.id}/pre`,
      icon: ClipboardCheck,
    },
    {
      title: t('campaign.postStep'),
      detail: `${campaign.rewardLabel} · ${campaign.passThreshold}%`,
      done: postPassed,
      to: `/campaigns/${campaign.id}/post`,
      icon: Award,
    },
    {
      title: t('campaign.rewardStep'),
      detail: `${campaign.rewardLabel} · ${t('home.oneRewardPerPhone')}`,
      done: transaction?.status === 'ISSUED',
      icon: Wifi,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      <Link to="/" className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-500 hover:text-ink-800">
        <ArrowLeft size={13} /> All campaigns
      </Link>

      <Card className="mt-3 overflow-hidden">
        <div className="border-b border-ink-100 bg-ink-950 p-5 text-white sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand" className="bg-brand-500/15 text-brand-200 ring-brand-400/30">
              {campaign.subject} · {campaign.level}
            </Badge>
            <Badge tone="slate" className="bg-white/10 text-ink-200 ring-white/10">
              {campaign.curriculum}
            </Badge>
            {campaign.isDemo && <DemoBadge>Seeded demo campaign</DemoBadge>}
          </div>
          <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{campaign.title}</h1>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-300">{campaign.description}</p>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-300">
                <Landmark size={13} className="text-brand-300" /> {t('home.sponsoredBy')} {campaign.sponsor.name}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-5 py-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">{t('home.reward')}</p>
              <p className="mt-0.5 text-2xl font-extrabold text-brand-300">{campaign.rewardLabel}</p>
              <p className="mt-0.5 text-[11px] text-ink-400">on verified completion</p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[1.35fr_0.65fr]">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wide text-ink-500">{t('campaign.yourPath')}</h2>

            {!learner && (
              <div className="mt-3">
                <SignInCard />
              </div>
            )}

            {learner && (
              <>
                <div className="mt-3 space-y-2">
                  {steps.map((step, index) => {
                    const Icon = step.icon;
                    return (
                      <div
                        key={step.title}
                        className="flex items-center gap-3 rounded-xl border border-ink-100 bg-white px-3.5 py-3"
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            step.done ? 'bg-emerald-100 text-emerald-700' : 'bg-ink-100 text-ink-500'
                          }`}
                        >
                          {step.done ? <Check size={15} /> : index + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-ink-800">{step.title}</p>
                          <p className="text-xs text-ink-500">{step.detail}</p>
                        </div>
                        <Icon size={16} className={step.done ? 'text-emerald-500' : 'text-ink-300'} />
                      </div>
                    );
                  })}
                </div>

                {nextAction && (
                  <Link
                    to={nextAction.to}
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-brand-700"
                  >
                    <nextAction.icon size={16} /> {nextAction.label}
                  </Link>
                )}

                {postPassed && !transaction && (
                  <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                    <div className="flex items-start gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                        <Sparkles size={17} />
                      </span>
                      <div className="flex-1">
                        <p className="text-sm font-bold text-emerald-900">{t('campaign.eligible')}</p>
                        <p className="mt-0.5 text-xs text-emerald-800">
                          Your passing post-assessment is stored on the server. Claiming is still checked against
                          campaign budget, capacity and duplicates.
                        </p>
                        <Button className="mt-3" size="sm" loading={claiming} onClick={claim}>
                          {t('campaign.claim', { reward: campaign.rewardLabel })}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {transaction && (
                  <div className="mt-4 rounded-2xl border border-ink-200 bg-ink-50/70 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Wifi size={16} className="text-brand-700" />
                        <p className="text-sm font-bold text-ink-900">{t('campaign.transaction')}</p>
                        <StatusPill status={transaction.status} />
                      </div>
                      <Link
                        to="/my-rewards"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-900"
                      >
                        {t('campaign.trackTimeline')} <ArrowRight size={12} />
                      </Link>
                    </div>
                    <div className="mt-2 grid gap-2 text-xs text-ink-600 sm:grid-cols-3">
                      <p>
                        Amount <span className="font-semibold text-ink-900">{formatMb(transaction.amountMb)}</span>
                      </p>
                      <p>
                        Attempts <span className="font-semibold text-ink-900">{transaction.attemptCount}</span>
                      </p>
                      <p>
                        Created <span className="font-semibold text-ink-900">{relativeTime(transaction.createdAt)}</span>
                      </p>
                    </div>
                    {transaction.lastError && (
                      <p className="mt-2 rounded-lg bg-white px-3 py-2 text-[11px] text-ink-500 ring-1 ring-ink-100">
                        {transaction.lastError}
                      </p>
                    )}
                    <button
                      onClick={claim}
                      disabled={claiming}
                      className="mt-2 text-[11px] font-semibold text-ink-500 underline decoration-dotted hover:text-ink-800 disabled:opacity-50"
                    >
                      {t('campaign.tryDuplicate')}
                    </button>
                  </div>
                )}

                {claimMessage && (
                  <Alert tone={claimMessage.tone} className="mt-3">
                    {claimMessage.text}
                  </Alert>
                )}
              </>
            )}

            {learner && campaign.lesson && (
              <div className="mt-5 rounded-2xl border border-ink-100 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Lesson preview</p>
                    <h3 className="text-sm font-bold text-ink-900">{campaign.lesson.title}</h3>
                  </div>
                  <Link
                    to={`/campaigns/${campaign.id}/lesson`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:text-brand-900"
                  >
                    Open lesson <ArrowRight size={12} />
                  </Link>
                </div>
                <ul className="mt-3 space-y-1.5">
                  {campaign.lesson.objectives.map((objective) => (
                    <li key={objective} className="flex items-start gap-2 text-xs text-ink-600">
                      <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-brand-600" />
                      {objective}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl border border-ink-100 p-4">
              <h3 className="flex items-center gap-2 text-sm font-bold text-ink-900">
                <ShieldCheck size={16} className="text-brand-600" /> Eligibility rules
              </h3>
              <ul className="mt-2 space-y-2 text-xs leading-relaxed text-ink-600">
                <li className="flex gap-2">
                  <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-emerald-500" />
                  Pass the post-assessment at {campaign.passThreshold}% or higher. Pre-assessment results do not
                  decide the reward.
                </li>
                <li className="flex gap-2">
                  <Phone size={13} className="mt-0.5 shrink-0 text-ink-400" />
                  One reward per phone number per campaign.
                </li>
                <li className="flex gap-2">
                  <Users size={13} className="mt-0.5 shrink-0 text-ink-400" />
                  Campaign capacity: {campaign.capacity} successful learners.
                </li>
                <li className="flex gap-2">
                  <Clock3 size={13} className="mt-0.5 shrink-0 text-ink-400" />
                  Assessment cooldown: {campaign.assessmentCooldownSeconds}s between post-assessment attempts.
                </li>
                <li className="flex gap-2">
                  <Lock size={13} className="mt-0.5 shrink-0 text-ink-400" />
                  Scores and eligibility are calculated only on the server.
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-ink-100 p-4">
              <h3 className="flex items-center gap-2 text-sm font-bold text-ink-900">
                <Landmark size={16} className="text-brand-600" /> Funding transparency
              </h3>
              <dl className="mt-2 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <dt className="text-ink-500">Campaign budget</dt>
                  <dd className="font-semibold text-ink-900">{formatMb(campaign.budget.totalMb)}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-ink-500">Available</dt>
                  <dd className="font-semibold text-ink-900">{formatMb(campaign.budget.availableMb)}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-ink-500">Reserved</dt>
                  <dd className="font-semibold text-amber-700">{formatMb(campaign.budget.reservedMb)}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-ink-500">Issued rewards</dt>
                  <dd className="font-semibold text-emerald-700">{formatMb(campaign.budget.issuedMb)}</dd>
                </div>
              </dl>
              <div className="mt-3">
                <div className="mb-1 flex justify-between text-[10px] text-ink-400">
                  <span>Learner places used</span>
                  <span>
                    {campaign.stats.capacityUsed}/{campaign.capacity}
                  </span>
                </div>
                <ProgressBar value={campaign.stats.capacityUsed} max={campaign.capacity} tone="brand" />
              </div>
              <p className="mt-3 text-[10px] leading-relaxed text-ink-400">
                Figures are read live from the campaign ledger. No hardcoded dashboard numbers are used.
              </p>
            </div>

            {learner && !transaction && !postPassed && (
              <EmptyState
                icon={<Wifi size={18} />}
                title="No reward yet"
                body="Complete the lesson and assessments to unlock the sponsored data reward."
              />
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}

function IconCircle({ done }: { done: boolean }) {
  return done ? <Check size={14} /> : <Circle size={14} />;
}
