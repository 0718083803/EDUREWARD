import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCw, ShieldCheck, Wifi } from 'lucide-react';
import { api, ApiError } from '../services/api';
import { useLearner } from '../hooks/useLearner';
import { usePolling } from '../hooks/usePolling';
import { Alert, Badge, Button, Card, EmptyState, Spinner, StatusPill } from '../components/ui';
import { SignInCard } from '../features/learner/SignInCard';
import { RewardTimeline } from '../features/rewards/RewardTimeline';
import { formatMb, relativeTime } from '../utils/format';
import { STATUS_META } from '../utils/status';

export function RewardsPage() {
  const { learner } = useLearner();
  const { data, loading, error, refresh } = usePolling(
    () => (learner ? api.learnerRewards(learner.id) : Promise.resolve({ rewards: [] })),
    4000,
    [learner?.id],
  );
  const [feedback, setFeedback] = useState<Record<string, { tone: 'success' | 'danger'; text: string }>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const act = async (id: string, action: 'reconcile' | 'retry') => {
    setBusy(id);
    try {
      if (action === 'reconcile') await api.reconcile(id);
      else await api.retry(id);
      setFeedback((current) => ({
        ...current,
        [id]: {
          tone: 'success',
          text:
            action === 'reconcile'
              ? 'Provider record checked. The transaction state was updated without re-sending the reward.'
              : 'Retry sent using the original idempotency key.',
        },
      }));
      await refresh(true);
    } catch (err) {
      setFeedback((current) => ({
        ...current,
        [id]: {
          tone: 'danger',
          text: err instanceof ApiError ? err.message : 'Action failed.',
        },
      }));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 sm:px-6">
      <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-700">Learner portal</p>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink-950">My rewards</h1>
          <p className="mt-1 max-w-xl text-sm text-ink-500">
            Every reward transaction is traceable. Budget reservation, delivery confirmation and any release are
            written to the append-only ledger.
          </p>
        </div>
        {learner && (
          <div className="rounded-xl border border-ink-200 bg-white px-3.5 py-2 text-xs">
            <p className="font-semibold text-ink-800">{learner.name}</p>
            <p className="text-ink-400">{learner.phoneMasked} · simulated identity</p>
          </div>
        )}
      </div>

      {!learner ? (
        <div className="mt-6 grid gap-5 md:grid-cols-[1fr_380px]">
          <Card className="p-6">
            <EmptyState
              icon={<Wifi size={18} />}
              title="Sign in to see your rewards"
              body="Your reward history is tied to your learner account. Use the seeded demo learner if you want to see an issued 50 MB transaction and a live reconciliation case."
              action={
                <Link to="/" className="text-xs font-bold text-brand-700">
                  Browse campaigns →
                </Link>
              }
            />
          </Card>
          <SignInCard />
        </div>
      ) : loading && !data ? (
        <Spinner label="Loading reward history…" />
      ) : (
        <div className="mt-6 space-y-4">
          {error && <Alert tone="danger">{error}</Alert>}
          {data?.rewards.length === 0 && (
            <Card>
              <EmptyState
                icon={<Wifi size={18} />}
                title="No reward transactions yet"
                body="Complete a campaign lesson, pass the post-assessment and a reward transaction will appear here automatically."
                action={
                  <Link
                    to="/"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white"
                  >
                    Find a campaign <ArrowRight size={13} />
                  </Link>
                }
              />
            </Card>
          )}

          {data?.rewards.map((reward) => {
            const meta = STATUS_META[reward.status];
            const transient = ['PENDING', 'ISSUING', 'RECONCILIATION'].includes(reward.status);
            return (
              <Card key={reward.id} className="overflow-hidden">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-ink-100 p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                      <Wifi size={18} />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-ink-950">{formatMb(reward.amountMb)} sponsored data</p>
                      <p className="mt-0.5 text-[11px] text-ink-400">
                        Tx <span className="font-mono">{reward.id}</span> · {relativeTime(reward.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusPill status={reward.status} />
                    {transient && (
                      <Badge tone="sky">
                        <RefreshCw size={10} className="animate-spin" /> auto-refresh
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
                  <div>
                    <p className="text-xs leading-relaxed text-ink-600">{meta.description}</p>
                    <dl className="mt-3 space-y-1.5 text-[11px]">
                      <div className="flex justify-between gap-2">
                        <dt className="text-ink-400">Campaign</dt>
                        <dd className="text-right font-medium text-ink-700">{reward.campaignId}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-ink-400">Attempts</dt>
                        <dd className="font-medium text-ink-700">{reward.attemptCount}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-ink-400">Idempotency key</dt>
                        <dd className="max-w-[180px] truncate font-mono text-[10px] text-ink-500">
                          {reward.idempotencyKey}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-ink-400">Provider ref</dt>
                        <dd className="font-mono text-[10px] text-ink-500">{reward.providerRef || '—'}</dd>
                      </div>
                    </dl>
                    {reward.lastError && (
                      <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-2 text-[11px] leading-relaxed text-amber-800">
                        {reward.lastError}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {reward.status === 'RECONCILIATION' && (
                        <Button size="sm" variant="secondary" loading={busy === reward.id} onClick={() => act(reward.id, 'reconcile')}>
                          <RefreshCw size={13} /> Reconcile now
                        </Button>
                      )}
                      {reward.status === 'RETRY' && (
                        <Button size="sm" variant="secondary" loading={busy === reward.id} onClick={() => act(reward.id, 'retry')}>
                          <RefreshCw size={13} /> Retry issuance
                        </Button>
                      )}
                      <Link
                        to={`/campaigns/${reward.campaignId}`}
                        className="inline-flex items-center rounded-xl border border-ink-200 bg-white px-3 py-1.5 text-xs font-semibold text-ink-600"
                      >
                        Campaign
                      </Link>
                    </div>
                    {feedback[reward.id] && (
                      <Alert tone={feedback[reward.id].tone} className="mt-2">
                        {feedback[reward.id].text}
                      </Alert>
                    )}
                  </div>
                  <div className="rounded-xl border border-ink-100 bg-ink-50/50 p-3">
                    <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-ink-400">
                      <ShieldCheck size={11} /> Transaction ledger
                    </p>
                    <RewardTimeline events={reward.events} />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
