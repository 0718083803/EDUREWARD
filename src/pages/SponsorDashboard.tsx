import { useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BadgeCheck,
  CalendarClock,
  CircleDollarSign,
  Database,
  FileClock,
  FlaskConical,
  Gauge,
  Landmark,
  Loader2,
  RefreshCw,
  RotateCcw,
  ScanSearch,
  ShieldCheck,
  TriangleAlert,
  UserRoundCheck,
  Users,
  Wallet,
  Wifi,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api, SPONSOR_ID } from '../services/api';
import { usePolling } from '../hooks/usePolling';
import {
  Alert,
  Badge,
  Button,
  Card,
  DemoBadge,
  EmptyState,
  ProgressBar,
  SectionHeading,
  Spinner,
  StatusPill,
} from '../components/ui';
import { FailureInjection } from '../features/sponsor/FailureInjection';
import { RewardTimeline } from '../features/rewards/RewardTimeline';
import { SponsorLoginCard } from '../components/SponsorLoginCard';
import { formatDateTime, formatMb, relativeTime, shortId } from '../utils/format';
import { EVENT_META, STATUS_META, type Tone } from '../utils/status';
import type { RewardRow, RewardStatus } from '../types';

const STATUS_COLORS: Record<string, string> = {
  ISSUED: '#10b981',
  PENDING: '#38bdf8',
  ISSUING: '#0ea5e9',
  RECONCILIATION: '#f59e0b',
  RETRY: '#f97316',
  MANUAL_REVIEW: '#8b5cf6',
  TERMINAL_FAILURE: '#f43f5e',
  EXPIRED: '#94a3b8',
};

export function SponsorDashboard() {
  const [authState, setAuthState] = useState<'unknown' | 'in' | 'out'>('unknown');
  const [demoMode, setDemoMode] = useState(false);
  const [campaignId, setCampaignId] = useState<string>('');
  const { data, loading, error, refresh } = usePolling(
    () => api.sponsorDashboard(SPONSOR_ID, campaignId || undefined),
    6000,
    [campaignId, authState],
  );

  useEffect(() => {
    api
      .me()
      .then((result) => {
        setAuthState(result.role === 'sponsor' ? 'in' : 'out');
        setDemoMode(Boolean(result.demoMode));
      })
      .catch(() => setAuthState('out'));
  }, []);

  const [selectedTxId, setSelectedTxId] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'danger' | 'info'; text: string } | null>(null);

  const { data: providerLog } = usePolling(() => api.providerTransactions(), 8000);

  const campaign = data?.campaign;
  const budgetData = useMemo(() => {
    if (!campaign) return [];
    return [
      { name: 'Available', value: campaign.budget.availableMb, color: '#0d9488' },
      { name: 'Reserved', value: campaign.budget.reservedMb, color: '#f59e0b' },
      { name: 'Issued', value: campaign.budget.issuedMb, color: '#10b981' },
      { name: 'Released', value: campaign.budget.releasedMb, color: '#94a3b8' },
    ];
  }, [campaign]);

  const statusData = useMemo(() => {
    if (!data) return [];
    return Object.entries(data.statusCounts).map(([status, value]) => ({
      name: STATUS_META[status as RewardStatus]?.label || status,
      value,
      color: STATUS_COLORS[status] || '#94a3b8',
    }));
  }, [data]);

  if (authState === 'unknown') {
    return <Spinner label="Checking sponsor session…" />;
  }
  if (authState === 'out') {
    return (
      <div className="px-4 py-10">
        <SponsorLoginCard onSuccess={() => setAuthState('in')} />
      </div>
    );
  }

  const selectedTx: RewardRow | null =
    data?.transactions.find((transaction) => transaction.id === selectedTxId) || null;

  const runAction = async (key: string, action: () => Promise<unknown>, message: string) => {
    setBusyAction(key);
    setNotice(null);
    try {
      await action();
      setNotice({ tone: 'success', text: message });
      await refresh(true);
    } catch (err) {
      setNotice({ tone: 'danger', text: err instanceof Error ? err.message : 'Action failed.' });
    } finally {
      setBusyAction(null);
    }
  };

  const resetDemo = async () => {
    if (!window.confirm('Reset all demonstration data? This rebuilds seeded learners, campaigns, transactions and the ledger.')) {
      return;
    }
    setBusyAction('reset');
    setNotice(null);
    try {
      const response = await api.resetDemo();
      setSelectedTxId(null);
      setCampaignId('');
      setNotice({ tone: 'success', text: response.message });
      await refresh(true);
    } catch (err) {
      setNotice({ tone: 'danger', text: err instanceof Error ? err.message : 'Reset failed.' });
    } finally {
      setBusyAction(null);
    }
  };

  if (loading && !data) return <Spinner label="Loading sponsor dashboard…" />;
  if (error && !data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <Alert tone="danger" title="Dashboard unavailable">
          {error}
        </Alert>
      </div>
    );
  }
  if (!data || !campaign) return <EmptyState title="No campaigns yet" body="Seed data is missing." />;

  const stats = campaign.stats;

  const kpis = [
    {
      label: 'Available budget',
      value: formatMb(campaign.budget.availableMb),
      sub: `of ${formatMb(campaign.budget.totalMb)} total`,
      icon: Wallet,
      tone: 'brand' as Tone,
    },
    {
      label: 'Reserved for issuance',
      value: formatMb(campaign.budget.reservedMb),
      sub: `${stats.rewardsInFlight} in flight · ${stats.reconciliationCount} unresolved`,
      icon: FileClock,
      tone: 'amber' as Tone,
    },
    {
      label: 'Issued rewards',
      value: formatMb(campaign.budget.issuedMb),
      sub: `${stats.successfulLearners} successful learners`,
      icon: Wifi,
      tone: 'emerald' as Tone,
    },
    {
      label: 'Learner capacity',
      value: `${stats.capacityUsed} / ${campaign.capacity}`,
      sub: `${stats.capacityRemaining} places remaining`,
      icon: Users,
      tone: 'sky' as Tone,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      <div className="mt-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-700">Sponsor dashboard</p>
            <DemoBadge>Seeded demonstration data</DemoBadge>
            <Badge tone="amber">
              <FlaskConical size={10} /> Simulated provider · {data.provider.modeLabel}
            </Badge>
            {campaign.fundingSource && (
              <Badge tone={campaign.fundingSource === 'COMMUNITY' ? 'emerald' : campaign.fundingSource === 'MIXED' ? 'sky' : 'slate'}>
                {campaign.fundingSource === 'CORPORATE'
                  ? 'Corporate-funded'
                  : campaign.fundingSource === 'COMMUNITY'
                    ? 'Community-funded'
                    : 'Mixed-funded'}
              </Badge>
            )}
            {Boolean(campaign.communityAllocatedCents) && (
              <Badge tone="emerald">
                Community allocation: {(campaign.communityAllocatedCents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' })}
              </Badge>
            )}
          </div>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink-950">{data.sponsor.name}</h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-500">
            Outcomes funded, not downloads. Every figure below is computed from the campaign ledger in the local
            database.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {data.campaigns.length > 1 && (
            <select
              className="rounded-xl border border-ink-200 bg-white px-3 py-2 text-xs font-semibold text-ink-700"
              value={campaignId || campaign.id}
              onChange={(event) => setCampaignId(event.target.value)}
            >
              {data.campaigns.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
          )}
          <Button size="sm" variant="secondary" onClick={() => refresh(true)} className={loading ? 'opacity-70' : ''}>
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
          </Button>
          <Link
            to="/sponsor/new"
            className="inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-800 hover:bg-brand-100"
          >
            Create campaign
          </Link>
          {campaign && (
            <a
              href={`/api/sponsor/${SPONSOR_ID}/campaigns/${campaign.id}/report.csv`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white px-3 py-2 text-xs font-semibold text-ink-700 hover:bg-ink-50"
            >
              Export report
            </a>
          )}
          {demoMode && (
            <Button size="sm" variant="secondary" onClick={resetDemo} loading={busyAction === 'reset'}>
              <RotateCcw size={13} /> Reset demo
            </Button>
          )}
        </div>
      </div>

      {notice && (
        <Alert tone={notice.tone} className="mt-4">
          {notice.text}
        </Alert>
      )}

      <Card className="mt-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-950 text-brand-300">
              <Landmark size={18} />
            </span>
            <div>
              <p className="text-sm font-bold text-ink-950">{campaign.title}</p>
              <p className="text-xs text-ink-500">
                {campaign.subject} · {campaign.level} · {campaign.curriculum} · reward {campaign.rewardLabel} · pass at{' '}
                {campaign.passThreshold}%
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-ink-500">
            <Badge tone="brand">{campaign.status}</Badge>
            <span>Ledger events: {campaign.budget.ledgerEventCount}</span>
          </div>
        </div>
        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between text-[11px] text-ink-500">
            <span>Campaign capacity used</span>
            <span>
              {stats.capacityUsed} / {campaign.capacity} successful or in-flight learners
            </span>
          </div>
          <ProgressBar value={stats.capacityUsed} max={campaign.capacity} />
        </div>
      </Card>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">{kpi.label}</p>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-50 text-ink-500">
                <kpi.icon size={15} />
              </span>
            </div>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-ink-950">{kpi.value}</p>
            <p className="mt-0.5 text-[11px] text-ink-500">{kpi.sub}</p>
          </Card>
        ))}
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: 'Learners enrolled', value: stats.enrolledLearners, icon: UserRoundCheck },
          { label: 'Passed post-assessment', value: stats.passedLearners, icon: BadgeCheck },
          { label: 'Assessments completed', value: stats.assessmentsCompleted, icon: FileClock },
          { label: 'Pending / reconciliation', value: stats.rewardsInFlight + stats.reconciliationCount, icon: CalendarClock },
          { label: 'Failed / expired', value: stats.failedTransactions, icon: TriangleAlert },
        ].map((item) => (
          <Card key={item.label} className="flex items-center gap-3 p-3.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-50 text-ink-500">
              <item.icon size={15} />
            </span>
            <div>
              <p className="text-lg font-bold leading-tight text-ink-950">{item.value}</p>
              <p className="text-[10px] font-medium uppercase tracking-wide text-ink-400">{item.label}</p>
            </div>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <Card className="p-4 sm:p-5">
          <SectionHeading
            eyebrow="Budget"
            title="Campaign budget flow"
            description="Derived from RESERVE, DELIVERY_CONFIRMED and RELEASE ledger events."
          />
          <div className="mt-3 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={budgetData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8ecf2" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#58708d' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 9, fill: '#788da8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value: number) => [`${value} MB`, 'Amount']}
                  contentStyle={{ fontSize: 11, borderRadius: 10, borderColor: '#cdd6e1' }}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={54}>
                  {budgetData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-ink-500">
            {budgetData.map((entry) => (
              <span key={entry.name} className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: entry.color }} />
                {entry.name} · {formatMb(entry.value)}
              </span>
            ))}
          </div>
        </Card>

        <Card className="p-4 sm:p-5">
          <SectionHeading eyebrow="Transactions" title="Reward status mix" description="All reward transactions for this campaign." />
          {statusData.length === 0 ? (
            <EmptyState title="No reward transactions" body="Transactions appear as eligible learners claim." />
          ) : (
            <>
              <div className="mt-2 h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={42} outerRadius={68} paddingAngle={2}>
                      {statusData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ fontSize: 11, borderRadius: 10, borderColor: '#cdd6e1' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[10px]">
                {statusData.map((entry) => (
                  <span key={entry.name} className="flex items-center justify-between gap-2 text-ink-500">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
                      {entry.name}
                    </span>
                    <span className="font-semibold text-ink-700">{entry.value}</span>
                  </span>
                ))}
              </div>
            </>
          )}
        </Card>
      </div>

      <section className="mt-6">
        <SectionHeading
          eyebrow="Engineering demonstration"
          title="Failure injection & reconciliation"
          description="Simulated connectivity provider. No real telco network or bundle is contacted."
          action={<Badge tone="amber">Simulated</Badge>}
        />
        <div className="mt-3">
          <FailureInjection campaign={campaign} mode={data.provider.mode} onRefresh={() => refresh(true)} />
        </div>
      </section>

      <section className="mt-6">
        <SectionHeading
          eyebrow="Audit trail"
          title="Reward transactions"
          description="Select a transaction to inspect lifecycle actions. Learner phone numbers are never shown in sponsor views."
        />
        <Card className="mt-3 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead>
                <tr className="border-b border-ink-100 bg-ink-50/70 text-[10px] uppercase tracking-wider text-ink-400">
                  <th className="px-4 py-2.5 font-bold">Learner</th>
                  <th className="px-4 py-2.5 font-bold">Amount</th>
                  <th className="px-4 py-2.5 font-bold">Status</th>
                  <th className="px-4 py-2.5 font-bold">Attempts</th>
                  <th className="px-4 py-2.5 font-bold">Provider ref</th>
                  <th className="px-4 py-2.5 font-bold">Created</th>
                  <th className="px-4 py-2.5 font-bold">Tx</th>
                </tr>
              </thead>
              <tbody>
                {data.transactions.map((transaction) => (
                  <tr
                    key={transaction.id}
                    onClick={() => setSelectedTxId(transaction.id === selectedTxId ? null : transaction.id)}
                    className={`cursor-pointer border-b border-ink-50 transition hover:bg-brand-50/40 ${
                      selectedTxId === transaction.id ? 'bg-brand-50/60' : ''
                    }`}
                  >
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-ink-800">{transaction.learnerName}</p>
                      <p className="text-[10px] text-ink-400">Phone on file · ownership not verified</p>
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-ink-700">{formatMb(transaction.amountMb)}</td>
                    <td className="px-4 py-2.5">
                      <StatusPill status={transaction.status} />
                    </td>
                    <td className="px-4 py-2.5 text-ink-600">{transaction.attemptCount}</td>
                    <td className="px-4 py-2.5 font-mono text-[10px] text-ink-400">
                      {transaction.providerRef || '—'}
                    </td>
                    <td className="px-4 py-2.5 text-ink-500" title={formatDateTime(transaction.createdAt)}>
                      {relativeTime(transaction.createdAt)}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[10px] text-ink-400">{shortId(transaction.id)}</td>
                  </tr>
                ))}
                {data.transactions.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-ink-400">
                      No reward transactions yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {selectedTx && (
          <Card className="mt-3 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-ink-900">
                  Transaction inspection <StatusPill status={selectedTx.status} />
                </p>
                <p className="mt-1 font-mono text-[10px] text-ink-400">{selectedTx.id}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedTx.status === 'RECONCILIATION' && (
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={busyAction === 'reconcile'}
                    onClick={() =>
                      runAction(
                        'reconcile',
                        () => api.reconcile(selectedTx.id),
                        'Reconciliation checked the simulated provider record.',
                      )
                    }
                  >
                    <ScanSearch size={13} /> Reconcile
                  </Button>
                )}
                {selectedTx.status === 'RETRY' && (
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={busyAction === 'retry'}
                    onClick={() =>
                      runAction(
                        'retry',
                        () => api.retry(selectedTx.id),
                        'Retry sent with the original idempotency key.',
                      )
                    }
                  >
                    <RefreshCw size={13} /> Retry issuance
                  </Button>
                )}
                {selectedTx.status === 'MANUAL_REVIEW' && (
                  <>
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={busyAction === 'delivered'}
                      onClick={() =>
                        runAction(
                          'delivered',
                          () => api.manualReview(selectedTx.id, 'DELIVERED'),
                          'Manual review confirmed delivery; reservation converted to issued.',
                        )
                      }
                    >
                      <ShieldCheck size={13} /> Confirm delivered
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      loading={busyAction === 'not-delivered'}
                      onClick={() =>
                        runAction(
                          'not-delivered',
                          () => api.manualReview(selectedTx.id, 'NOT_DELIVERED'),
                          'Manual review released the reservation.',
                        )
                      }
                    >
                      <ArrowDownRight size={13} /> Confirm non-delivery
                    </Button>
                  </>
                )}
                <Button size="sm" variant="ghost" onClick={() => setSelectedTxId(null)}>
                  Close
                </Button>
              </div>
            </div>

            <div className="mt-3 grid gap-3 lg:grid-cols-[0.8fr_1.2fr]">
              <div className="rounded-xl border border-ink-100 bg-ink-50/50 p-3 text-[11px] text-ink-600">
                <dl className="space-y-1.5">
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-400">Learner</dt>
                    <dd className="font-medium text-ink-800">
                      {selectedTx.learnerName} · verified learner
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-400">Amount</dt>
                    <dd className="font-medium text-ink-800">{formatMb(selectedTx.amountMb)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-400">Attempts</dt>
                    <dd className="font-medium text-ink-800">
                      {selectedTx.attemptCount} / {data.engine.maxAttempts}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-400">Idempotency key</dt>
                    <dd className="max-w-[150px] truncate font-mono text-[10px]">{selectedTx.idempotencyKey}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-400">Updated</dt>
                    <dd>{relativeTime(selectedTx.updatedAt)}</dd>
                  </div>
                </dl>
                {selectedTx.lastError && (
                  <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-2 leading-relaxed text-amber-800">
                    {selectedTx.lastError}
                  </p>
                )}
                <p className="mt-2 text-[10px] leading-relaxed text-ink-400">
                  Ledger events for this transaction are shown on the right. Release only happens on confirmed
                  failure, expiry, or an authorised manual review.
                </p>
              </div>
              <div className="rounded-xl border border-ink-100 p-3">
                <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-ink-400">
                  <Database size={11} /> Transaction events
                </p>
                <RewardTimeline
                  events={data.ledger.filter((event) => event.transaction_id === selectedTx.id).slice().reverse()}
                />
              </div>
            </div>
          </Card>
        )}
      </section>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-100 p-4">
            <div>
              <p className="text-sm font-bold text-ink-900">Append-only ledger</p>
              <p className="text-[11px] text-ink-500">
                {campaign.budget.ledgerEventCount} events · DB triggers reject UPDATE and DELETE
              </p>
            </div>
            <Badge tone="brand">
              <Database size={10} /> Append-only
            </Badge>
          </div>
          <div className="max-h-[420px] overflow-auto">
            <table className="w-full min-w-[560px] text-left text-[11px]">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-ink-100 text-[10px] uppercase tracking-wider text-ink-400">
                  <th className="px-4 py-2 font-bold">Event</th>
                  <th className="px-4 py-2 font-bold">Amount</th>
                  <th className="px-4 py-2 font-bold">Transaction</th>
                  <th className="px-4 py-2 font-bold">Detail</th>
                  <th className="px-4 py-2 font-bold">Time</th>
                </tr>
              </thead>
              <tbody>
                {data.ledger.map((event) => {
                  const meta = EVENT_META[event.event_type];
                  return (
                    <tr key={event.id} className="border-b border-ink-50 align-top">
                      <td className="px-4 py-2">
                        <Badge tone={meta?.tone || 'slate'}>{meta?.label || event.event_type}</Badge>
                      </td>
                      <td className="px-4 py-2 font-semibold text-ink-700">{event.amount_mb} MB</td>
                      <td className="px-4 py-2 font-mono text-[10px] text-ink-400">{shortId(event.transaction_id)}</td>
                      <td className="max-w-[260px] px-4 py-2 text-ink-500">
                        <p className="line-clamp-2">{event.note}</p>
                        {event.provider_ref && (
                          <p className="font-mono text-[9px] text-ink-400">{event.provider_ref}</p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2 text-ink-400">{relativeTime(event.created_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink-100 px-4 py-3">
            <p className="text-[10px] text-ink-400">Totals are calculated from these events only.</p>
            <Button
              size="sm"
              variant="secondary"
              loading={busyAction === 'sweep'}
              onClick={() =>
                runAction('sweep', () => api.sweepExpired(), 'Overdue transactions expired; reservations released once.')
              }
            >
              <Activity size={12} /> Run expiry sweep
            </Button>
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-4">
            <p className="flex items-center gap-1.5 text-sm font-bold text-ink-900">
              <CircleDollarSign size={15} className="text-ink-500" /> Cost per successful learner
            </p>
            <p className="mt-2 rounded-xl bg-ink-50 px-3 py-2 text-[11px] text-ink-600">
              <span className="font-bold text-ink-800">Not configured.</span> {data.pricing.note}
            </p>
            <div className="mt-3 space-y-1.5 text-[11px] text-ink-500">
              <p className="flex justify-between">
                <span>Allocation per learner</span>
                <span className="font-semibold text-ink-800">{formatMb(campaign.rewardMb)}</span>
              </p>
              <p className="flex justify-between">
                <span>Issued value</span>
                <span className="font-semibold text-ink-800">{formatMb(campaign.budget.issuedMb)}</span>
              </p>
              <p className="flex justify-between">
                <span>Successful learners</span>
                <span className="font-semibold text-ink-800">{stats.successfulLearners}</span>
              </p>
              <p className="flex justify-between border-t border-ink-100 pt-1.5">
                <span>Average allocation per success</span>
                <span className="font-semibold text-ink-800">
                  {stats.successfulLearners > 0
                    ? formatMb(Math.round(campaign.budget.issuedMb / stats.successfulLearners))
                    : '—'}
                </span>
              </p>
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-ink-400">
              Monetary pricing requires negotiated provider rates. This prototype never claims a confirmed monetary
              cost.
            </p>
          </Card>

          <Card className="p-4">
            <p className="flex items-center gap-1.5 text-sm font-bold text-ink-900">
              <Gauge size={15} className="text-ink-500" /> Engine safeguards
            </p>
            <ul className="mt-2 space-y-1.5 text-[11px] text-ink-500">
              <li className="flex justify-between gap-2">
                <span>Retry attempts before manual review</span>
                <span className="font-semibold text-ink-800">{data.engine.maxAttempts}</span>
              </li>
              <li className="flex justify-between gap-2">
                <span>Unresolved expiry window</span>
                <span className="font-semibold text-ink-800">{data.engine.expiryMinutes} min</span>
              </li>
              <li className="flex justify-between gap-2">
                <span>Daily claims per learner</span>
                <span className="font-semibold text-ink-800">{data.engine.dailyLimit}</span>
              </li>
              <li className="flex justify-between gap-2">
                <span>Reward uniqueness</span>
                <span className="font-semibold text-ink-800">1 per phone / campaign</span>
              </li>
            </ul>
          </Card>
        </div>
      </div>

      <section className="mt-6">
        <SectionHeading
          eyebrow="Provider truth table"
          title="Simulated provider log"
          description="The simulator keeps its own records so reconciliation can discover what actually happened."
          action={<DemoBadge>Simulated provider</DemoBadge>}
        />
        <Card className="mt-3 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead>
                <tr className="border-b border-ink-100 bg-ink-50/70 text-[10px] uppercase tracking-wider text-ink-400">
                  <th className="px-4 py-2.5 font-bold">Mode</th>
                  <th className="px-4 py-2.5 font-bold">Provider status</th>
                  <th className="px-4 py-2.5 font-bold">Request key</th>
                  <th className="px-4 py-2.5 font-bold">Provider ref</th>
                  <th className="px-4 py-2.5 font-bold">Created</th>
                </tr>
              </thead>
              <tbody>
                {(providerLog?.transactions || []).slice(0, 8).map((row) => (
                  <tr key={row.id} className="border-b border-ink-50">
                    <td className="px-4 py-2">
                      <Badge
                        tone={
                          row.mode === 'NORMAL'
                            ? 'brand'
                            : row.mode === 'HARD_REJECT'
                              ? 'rose'
                              : row.mode === 'TIMEOUT_AFTER'
                                ? 'amber'
                                : 'sky'
                        }
                      >
                        {row.mode.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="px-4 py-2">
                      <Badge tone={row.status === 'PROCESSED' ? 'emerald' : 'rose'}>{row.status}</Badge>
                    </td>
                    <td className="px-4 py-2 font-mono text-[10px] text-ink-400">{row.request_key}</td>
                    <td className="px-4 py-2 font-mono text-[10px] text-ink-400">{row.provider_ref || '—'}</td>
                    <td className="px-4 py-2 text-ink-400">{relativeTime(row.created_at)}</td>
                  </tr>
                ))}
                {!providerLog?.transactions.length && (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-ink-400">
                      No simulated provider records yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </section>

      <p className="mt-5 flex items-start gap-1.5 text-[10px] leading-relaxed text-ink-400">
        <ArrowUpRight size={11} className="mt-0.5 shrink-0" />
        All metrics are computed from application data (SQLite + append-only ledger). Seeded learners are fictional.
        This prototype uses a simulated connectivity provider and makes no claim of a real telco integration. No OTP
        or phone-ownership check is performed; school-based verification would be required for production abuse
        prevention.
      </p>
      {busyAction === 'sweep' && (
        <p className="mt-2 flex items-center gap-1 text-[10px] text-ink-400">
          <Loader2 size={10} className="animate-spin" /> Running expiry sweep…
        </p>
      )}
    </div>
  );
}
