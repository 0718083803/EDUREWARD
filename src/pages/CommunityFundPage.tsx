import { useCallback, useEffect, useMemo, useState } from 'react';
import { HandCoins, Info, ShieldCheck } from 'lucide-react';
import { api, ApiError } from '../services/api';
import { useI18n } from '../hooks/useI18n';
import { Alert, Badge, Button, Card, DemoBadge, Spinner } from '../components/ui';
import type { CommunityContribution, CommunitySummary } from '../types';

const formatUsd = (value: number | string) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(value || 0) / 100);

export function CommunityFundPage() {
  const { t } = useI18n();
  const [summary, setSummary] = useState<CommunitySummary | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [amount, setAmount] = useState('5');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [purpose, setPurpose] = useState<'GENERAL' | 'MATHEMATICS' | 'COMBINED_SCIENCE' | 'GEOGRAPHY'>('GENERAL');
  const [submitting, setSubmitting] = useState(false);
  const [contribution, setContribution] = useState<CommunityContribution | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    try {
      const result = await api.communitySummary();
      setSummary(result.summary);
      setSummaryError(null);
    } catch (error) {
      setSummaryError(error instanceof Error ? error.message : 'Could not load community summary.');
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const amountCents = useMemo(() => Math.round(Number(amount || 0) * 100), [amount]);
  const validAmount = Number.isInteger(amountCents) && amountCents >= 100;

  const submit = async () => {
    setFormError(null);
    if (!validAmount) {
      setFormError('Enter a contribution of at least $1.');
      return;
    }
    setSubmitting(true);
    try {
      const result = await api.createCommunityContribution({
        amountCents,
        contributorName: name || null,
        message: message || null,
        anonymous,
        purpose,
      });
      setContribution(result.contribution);
      await loadSummary();
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : 'Could not create the contribution.');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmPayment = async () => {
    if (!contribution) return;
    setSubmitting(true);
    try {
      const result = await api.confirmCommunityContribution(contribution.id);
      setContribution(result.contribution);
      await loadSummary();
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : 'Could not confirm the simulated payment.');
    } finally {
      setSubmitting(false);
    }
  };

  const purposeLabels: Record<string, string> = {
    GENERAL: t('community.purposeGeneral'),
    MATHEMATICS: t('community.purposeMath'),
    COMBINED_SCIENCE: t('community.purposeScience'),
    GEOGRAPHY: t('community.purposeGeography'),
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="brand">
          <HandCoins size={11} /> {t('nav.communityFund')}
        </Badge>
        <DemoBadge>Simulated payments</DemoBadge>
      </div>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink-950">{t('community.title')}</h1>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-600">{t('community.subtitle')}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_420px]">
        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="text-lg font-bold text-ink-950">{t('community.impact')}</h2>
            {summaryError && <Alert tone="danger" className="mt-3">{summaryError}</Alert>}
            {!summary && !summaryError && <Spinner label={t('common.loading')} />}
            {summary && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  ['community.confirmed', summary.confirmedUsd],
                  ['community.pending', summary.pendingUsd],
                  ['community.available', summary.availableUsd],
                  ['community.allocated', summary.allocatedUsd],
                  ['community.spent', summary.spentUsd],
                  ['community.dataPurchased', summary.dataPurchasedMb ? `${summary.dataPurchasedMb} MB` : '—'],
                  ['community.learnersRewarded', summary.learnersReceivingRewards],
                  ['community.assessments', summary.assessmentsCompleted],
                ].map(([label, value]) => (
                  <div key={String(label)} className="rounded-xl border border-ink-100 bg-ink-50/60 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">{t(String(label))}</p>
                    <p className="mt-0.5 text-lg font-extrabold text-ink-950">{String(value)}</p>
                  </div>
                ))}
              </div>
            )}
            {summary && (
              <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-500">
                <Info size={12} className="mt-0.5 shrink-0" />
                {summary.providerPricing.note}
              </p>
            )}
            {summary && (
              <p className="mt-2 text-[11px] leading-relaxed text-ink-500">{summary.illustrativeExample}</p>
            )}
          </Card>

          {summary && (
            <Card className="p-5">
              <h2 className="text-lg font-bold text-ink-950">{t('community.bySubject')}</h2>
              <div className="mt-3 space-y-2">
                {summary.contributionsByPurpose.map((row) => (
                  <div key={row.purpose} className="flex items-center justify-between rounded-xl border border-ink-100 bg-white px-3.5 py-2.5">
                    <span className="text-sm font-semibold text-ink-800">{purposeLabels[row.purpose]}</span>
                    <span className="text-sm font-bold text-ink-950">{formatUsd(row.amountCents)}</span>
                  </div>
                ))}
                {summary.contributionsByPurpose.length === 0 && (
                  <p className="text-xs text-ink-500">{t('rewards.empty')}</p>
                )}
              </div>
            </Card>
          )}

          {summary && (
            <Card className="p-5">
              <h2 className="text-lg font-bold text-ink-950">{t('community.campaigns')}</h2>
              <div className="mt-3 space-y-2">
                {summary.campaigns.map((campaign) => (
                  <div key={campaign.id} className="flex items-center justify-between rounded-xl border border-ink-100 bg-white px-3.5 py-2.5">
                    <span className="text-sm font-semibold text-ink-800">{campaign.title}</span>
                    <span className="text-sm font-bold text-ink-950">{formatUsd(campaign.allocatedCents)}</span>
                  </div>
                ))}
                {summary.campaigns.length === 0 && (
                  <p className="text-xs text-ink-500">{t('rewards.empty')}</p>
                )}
              </div>
            </Card>
          )}
        </div>

        <Card className="p-5">
          <h2 className="text-lg font-bold text-ink-950">{t('community.contribute')}</h2>
          <p className="mt-1 text-xs text-ink-500">{t('community.simulatedNotice')}</p>
          <div className="mt-4 space-y-3">
            <div>
              <label className="label" htmlFor="community-amount">{t('community.amount')}</label>
              <input
                id="community-amount"
                className="input"
                inputMode="decimal"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="community-name">{t('community.name')}</label>
              <input
                id="community-name"
                className="input"
                value={name}
                disabled={anonymous}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="community-message">{t('community.message')}</label>
              <textarea
                id="community-message"
                className="input min-h-20"
                value={message}
                disabled={anonymous}
                onChange={(event) => setMessage(event.target.value)}
              />
            </div>
            <label className="flex items-center gap-2 text-sm font-medium text-ink-700">
              <input type="checkbox" checked={anonymous} onChange={(event) => setAnonymous(event.target.checked)} />
              {t('community.anonymous')}
            </label>
            <div>
              <label className="label" htmlFor="community-purpose">{t('community.purpose')}</label>
              <select
                id="community-purpose"
                className="input"
                value={purpose}
                onChange={(event) => setPurpose(event.target.value as typeof purpose)}
              >
                <option value="GENERAL">{t('community.purposeGeneral')}</option>
                <option value="MATHEMATICS">{t('community.purposeMath')}</option>
                <option value="COMBINED_SCIENCE">{t('community.purposeScience')}</option>
                <option value="GEOGRAPHY">{t('community.purposeGeography')}</option>
              </select>
            </div>

            {formError && <Alert tone="danger">{formError}</Alert>}

            {!contribution && (
              <Button className="w-full" onClick={submit} loading={submitting} disabled={!validAmount}>
                {t('community.contribute')} · {formatUsd(amountCents)}
              </Button>
            )}

            {contribution && (
              <div className="rounded-xl border border-ink-200 bg-ink-50/70 p-3 text-xs text-ink-600">
                <p className="font-bold text-ink-900">{t('community.receipt')}</p>
                <p className="mt-1 font-mono">{contribution.reference}</p>
                <p className="mt-1">
                  {t('common.amount')}: {formatUsd(contribution.amountCents)} · {t('common.status')}: {contribution.status}
                </p>
                {contribution.status === 'PENDING' && (
                  <Button className="mt-3 w-full" onClick={confirmPayment} loading={submitting}>
                    {t('community.confirmPayment')}
                  </Button>
                )}
                {contribution.status === 'CONFIRMED' && (
                  <Alert tone="success" className="mt-3">
                    {t('community.receipt')}: {contribution.reference} · {t('community.simulatedNotice')}
                  </Alert>
                )}
              </div>
            )}

            <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-400">
              <ShieldCheck size={12} className="mt-0.5 shrink-0" />
              {t('community.simulatedNotice')}
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
