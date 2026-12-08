import { useState } from 'react';
import {
  CheckCircle2,
  FlaskConical,
  Loader2,
  Play,
  Radio,
  RefreshCw,
  ShieldAlert,
  TimerReset,
} from 'lucide-react';
import { api } from '../../services/api';
import { usePolling } from '../../hooks/usePolling';
import { Alert, Badge, Button, Card, DemoBadge, StatusPill } from '../../components/ui';
import { RewardTimeline } from '../rewards/RewardTimeline';
import { PROVIDER_MODES } from '../../utils/status';
import { relativeTime } from '../../utils/format';
import type { CampaignDetail, ProviderMode, RewardTransaction } from '../../types';

export function FailureInjection({
  campaign,
  mode,
  onRefresh,
}: {
  campaign: CampaignDetail;
  mode: ProviderMode;
  onRefresh: () => void;
}) {
  const [savingMode, setSavingMode] = useState(false);
  const [modeError, setModeError] = useState<string | null>(null);
  const [demoRunning, setDemoRunning] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);
  const [demoId, setDemoId] = useState<string | null>(null);
  const [demoLearner, setDemoLearner] = useState<string | null>(null);

  const { data: liveDemo } = usePolling(
    async () => {
      if (!demoId) return null;
      const { transaction } = await api.transaction(demoId);
      return transaction;
    },
    demoId ? 1200 : 0,
    [demoId],
  );

  const transaction: RewardTransaction | null = (liveDemo as RewardTransaction | null) ?? null;
  const status = transaction?.status;

  const changeMode = async (next: ProviderMode) => {
    setModeError(null);
    setSavingMode(true);
    try {
      await api.setProviderMode(next);
      onRefresh();
    } catch (error) {
      setModeError(error instanceof Error ? error.message : 'Could not change provider mode.');
    } finally {
      setSavingMode(false);
    }
  };

  const runDemo = async () => {
    setDemoError(null);
    setDemoRunning(true);
    setDemoLearner(null);
    setDemoId(null);
    try {
      const response = await api.demoTimeoutAfterDelivery();
      setDemoId(response.transaction.id);
      setDemoLearner(response.learner.name);
      onRefresh();
    } catch (error) {
      setDemoError(error instanceof Error ? error.message : 'Could not run the demonstration.');
    } finally {
      setDemoRunning(false);
    }
  };

  const steps = [
    {
      title: 'Eligible learner created',
      detail: demoLearner ? `${demoLearner} · passing post-assessment stored server-side` : 'Waiting to run',
      done: !!demoLearner,
    },
    {
      title: 'Reward request sent',
      detail: status
        ? `Transaction ${status.toLowerCase().replace('_', ' ')}`
        : 'Budget reserved, request to provider',
      done: !!status && ['ISSUING', 'RECONCILIATION', 'ISSUED', 'RETRY', 'MANUAL_REVIEW'].includes(status),
    },
    {
      title: 'Provider delivered, acknowledgement lost',
      detail: transaction?.providerRecord?.status === 'PROCESSED'
        ? 'Provider record shows PROCESSED — the bundle was delivered once'
        : 'Simulated timeout after delivery',
      done: !!status && ['RECONCILIATION', 'RETRY', 'MANUAL_REVIEW', 'ISSUED'].includes(status),
    },
    {
      title: 'Reconciliation confirmed delivery',
      detail:
        status === 'ISSUED'
          ? 'Marked ISSUED without re-sending the reward'
          : 'Waiting for reconciliation to query the provider',
      done: status === 'ISSUED',
    },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="flex items-center gap-2 text-sm font-bold text-ink-900">
              <FlaskConical size={16} className="text-brand-600" /> Provider failure injection
            </p>
            <p className="mt-1 text-xs text-ink-500">
              Change the simulated provider mode at runtime. No code edit or restart required.
            </p>
          </div>
          <DemoBadge>Simulation</DemoBadge>
        </div>

        <div className="mt-3 space-y-2">
          {PROVIDER_MODES.map((option) => {
            const active = mode === option.value;
            return (
              <button
                key={option.value}
                disabled={savingMode}
                onClick={() => changeMode(option.value)}
                className={`flex w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                  active
                    ? 'border-brand-400 bg-brand-50/70 ring-2 ring-brand-500/15'
                    : 'border-ink-200 bg-white hover:border-ink-300'
                }`}
              >
                <span
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                    active ? 'border-brand-600 bg-brand-600' : 'border-ink-300 bg-white'
                  }`}
                >
                  {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-ink-800">
                    {option.label}
                    {active && savingMode && <Loader2 size={11} className="animate-spin text-brand-600" />}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-relaxed text-ink-500">{option.description}</span>
                </span>
              </button>
            );
          })}
        </div>

        {modeError && (
          <Alert tone="danger" className="mt-3">
            {modeError}
          </Alert>
        )}

        <div className="mt-4 rounded-xl border border-ink-100 bg-ink-50/60 p-3 text-[11px] leading-relaxed text-ink-500">
          <p className="flex items-center gap-1.5 font-semibold text-ink-700">
            <Radio size={12} className="text-brand-600" /> Mode applies to new reward requests
          </p>
          <p className="mt-1">
            The one-click demonstration below forces TIMEOUT AFTER DELIVERY for its own request, so the global mode
            stays as chosen.
          </p>
        </div>
      </Card>

      <Card className="flex flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="flex items-center gap-2 text-sm font-bold text-ink-900">
              <TimerReset size={16} className="text-amber-500" /> Timeout-after-delivery demo
            </p>
            <p className="mt-1 text-xs text-ink-500">
              The most important engineering demonstration: delivery succeeded, the acknowledgement was lost.
            </p>
          </div>
          <DemoBadge>One click</DemoBadge>
        </div>

        <Button className="mt-3 w-full" onClick={runDemo} loading={demoRunning} variant="dark">
          <Play size={15} /> Run reconciliation demonstration
        </Button>

        {demoError && (
          <Alert tone="danger" className="mt-3">
            {demoError}
          </Alert>
        )}

        <div className="mt-4 space-y-2">
          {steps.map((step, index) => (
            <div key={step.title} className="flex items-start gap-2.5">
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                  step.done ? 'bg-emerald-100 text-emerald-700' : 'bg-ink-100 text-ink-400'
                }`}
              >
                {step.done ? <CheckCircle2 size={12} /> : index + 1}
              </span>
              <div className="min-w-0">
                <p className={`text-xs font-semibold ${step.done ? 'text-ink-800' : 'text-ink-500'}`}>{step.title}</p>
                <p className="text-[11px] text-ink-400">{step.detail}</p>
              </div>
            </div>
          ))}
        </div>

        {transaction && (
          <div className="mt-4 rounded-xl border border-ink-200 bg-ink-50/60 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <StatusPill status={transaction.status} />
                <span className="text-[11px] text-ink-500">
                  attempt {transaction.attemptCount} · {relativeTime(transaction.createdAt)}
                </span>
              </div>
              <Badge tone={transaction.providerRecord?.status === 'PROCESSED' ? 'emerald' : 'slate'}>
                <ShieldAlert size={10} /> provider: {transaction.providerRecord?.status || 'no record'}
              </Badge>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-ink-500">
              {transaction.status === 'RECONCILIATION'
                ? 'Budget is still reserved. Reconciliation will check the provider record; a timeout alone never releases the reservation.'
                : transaction.status === 'ISSUED'
                  ? 'Delivery confirmed from the provider record. One ISSUE_ATTEMPT event — the reward was never re-sent.'
                  : 'Transaction state updated by the reward engine.'}
            </p>
            <div className="mt-3 max-h-40 overflow-y-auto pr-1">
              <RewardTimeline events={transaction.events} />
            </div>
            {transaction.status === 'RECONCILIATION' && (
              <p className="mt-2 flex items-center gap-1.5 text-[10px] text-ink-400">
                <RefreshCw size={10} className="animate-spin" /> Waiting for automatic reconciliation (about 2 seconds)…
              </p>
            )}
          </div>
        )}

        {!transaction && (
          <p className="mt-4 rounded-xl border border-dashed border-ink-200 px-3 py-4 text-center text-[11px] text-ink-400">
            No demonstration run yet. Budget reserved will appear here live, from RECONCILIATION to ISSUED.
          </p>
        )}

        <p className="mt-auto pt-4 text-[10px] leading-relaxed text-ink-400">
          Campaign: {campaign.title} · each run creates one fictional learner with a passing post-assessment. Run it
          again for a fresh transaction.
        </p>
      </Card>
    </div>
  );
}
