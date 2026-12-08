import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { api, ApiError } from '../services/api';
import { Alert, Badge, Button, Card, Spinner } from '../components/ui';
import type { CommunitySummary, SponsorApplication } from '../types';

type AdminOverview = {
  applications: SponsorApplication[];
  campaigns: { id: string; title: string; subject_key: string; funding_source: string; status: string; sponsor_id: string }[];
  community: CommunitySummary;
};

export function AdminPage() {
  const [email, setEmail] = useState('admin@edureward.demo');
  const [code, setCode] = useState('admin-demo');
  const [authState, setAuthState] = useState<'unknown' | 'in' | 'out'>('unknown');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [allocationCampaignId, setAllocationCampaignId] = useState('');
  const [allocationAmount, setAllocationAmount] = useState('5');
  const [priceProvider, setPriceProvider] = useState('Simulated test provider');
  const [priceBundleMb, setPriceBundleMb] = useState('100');
  const [priceBundlePrice, setPriceBundlePrice] = useState('1');
  const [priceEffectiveDate, setPriceEffectiveDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [prices, setPrices] = useState<Awaited<ReturnType<typeof api.adminProviderPrices>>['prices']>([]);
  const [audit, setAudit] = useState<Awaited<ReturnType<typeof api.adminAudit>>['audit']>([]);
  const [lastAllocation, setLastAllocation] = useState<{ id: string; reference: string; amount_cents: number } | null>(null);
  const [purchasePriceId, setPurchasePriceId] = useState('');
  const [purchaseAmount, setPurchaseAmount] = useState('1');
  const [purchasing, setPurchasing] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const [result, priceResult, auditResult] = await Promise.all([
        api.adminOverview(),
        api.adminProviderPrices(),
        api.adminAudit(),
      ]);
      setOverview(result);
      setPrices(priceResult.prices);
      setAudit(auditResult.audit);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load administrator overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    api
      .me()
      .then((result) => {
        if (result.role === 'admin') {
          setAuthState('in');
          loadOverview();
        } else {
          setAuthState('out');
        }
      })
      .catch(() => setAuthState('out'));
  }, [loadOverview]);

  const login = async () => {
    setError(null);
    try {
      await api.adminLogin(email, code);
      setAuthState('in');
      window.dispatchEvent(new Event('edureward:auth-changed'));
      await loadOverview();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Admin sign-in failed.');
    }
  };

  const review = async (application: SponsorApplication, status: 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED') => {
    setError(null);
    setNotice(null);
    try {
      const result = await api.reviewSponsorApplication(application.id, status, 'Reviewed in prototype admin.');
      setNotice(
        result.accessCode
          ? `Approved. Sponsor access code (shown once): ${result.accessCode}`
          : `Application marked ${status}.`,
      );
      await loadOverview();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update the application.');
    }
  };

  const allocate = async () => {
    setError(null);
    setNotice(null);
    const amountCents = Math.round(Number(allocationAmount || 0) * 100);
    if (!Number.isInteger(amountCents) || amountCents <= 0) {
      setError('Enter a positive allocation amount.');
      return;
    }
    try {
      const result = await api.allocateCommunityFunds({
        campaignId: allocationCampaignId,
        amountCents,
        note: 'Allocated from admin prototype controls.',
      });
      setLastAllocation(result.allocation);
      setNotice('Community funds allocated.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not allocate funds.');
    }
  };

  const addPrice = async () => {
    setError(null);
    setNotice(null);
    try {
      await api.addProviderPrice({
        providerName: priceProvider,
        bundleMb: Number(priceBundleMb),
        bundlePriceCents: Math.round(Number(priceBundlePrice) * 100),
        source: 'Recorded in admin prototype controls',
        effectiveDate: priceEffectiveDate,
        verified: true,
      });
      setNotice('Provider price recorded.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not record provider price.');
    }
  };

  const recordPurchase = async () => {
    setError(null);
    setNotice(null);
    if (!lastAllocation) {
      setError('Allocate community funds first; the purchase is charged against an allocation.');
      return;
    }
    if (!purchasePriceId) {
      setError('Record and select a verified provider price first.');
      return;
    }
    const amountCents = Math.round(Number(purchaseAmount || 0) * 100);
    if (!Number.isInteger(amountCents) || amountCents <= 0) {
      setError('Enter a positive purchase amount.');
      return;
    }
    setPurchasing(true);
    try {
      const result = await api.adminDataPurchase({
        allocationId: lastAllocation.id,
        providerPriceId: purchasePriceId,
        amountCents,
        idempotencyKey: `presentation-${lastAllocation.id}-${purchasePriceId}-${amountCents}`,
      });
      setNotice(
        result.duplicate
          ? 'Duplicate simulated purchase ignored; the campaign budget was not credited twice.'
          : `Simulated data purchase recorded: ${result.purchase.data_mb} MB for $${(result.purchase.amount_cents / 100).toFixed(2)}. No real data was bought.`,
      );
      await loadOverview();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not record the simulated data purchase.');
    } finally {
      setPurchasing(false);
    }
  };

  if (authState === 'unknown') return <Spinner label="Checking admin session…" />;

  if (authState === 'out') {
    return (
      <div className="mx-auto max-w-md px-4 py-10">
        <Card className="p-6">
          <div className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <ShieldCheck size={19} />
            </span>
            <div>
              <h1 className="text-lg font-bold text-ink-950">Administrator sign-in</h1>
              <p className="text-xs text-ink-500">Demo admin: admin@edureward.demo / admin-demo</p>
            </div>
          </div>
          <div className="mt-4 space-y-3">
            <div>
              <label className="label" htmlFor="admin-email">Admin email</label>
              <input id="admin-email" className="input" value={email} onChange={(event) => setEmail(event.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="admin-code">Access code</label>
              <input id="admin-code" className="input" value={code} onChange={(event) => setCode(event.target.value)} />
            </div>
            {error && <Alert tone="danger">{error}</Alert>}
            <Button className="w-full" onClick={login}>Sign in</Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="brand">
          <ShieldCheck size={11} /> Administrator
        </Badge>
        <Badge tone="slate">Prototype · applications are local demo data</Badge>
      </div>
      <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-ink-950">Sponsor applications</h1>
      {notice && <Alert tone="success" className="mt-4">{notice}</Alert>}
      {error && <Alert tone="danger" className="mt-4">{error}</Alert>}
      {loading && <Spinner label="Loading administrator overview…" />}
      <div className="mt-4 space-y-3">
        {(overview?.applications ?? []).map((application) => (
          <Card key={application.id} className="p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-ink-950">{application.organisationName}</p>
                <p className="text-xs text-ink-500">
                  {application.reference} · {application.officialEmail} · {application.organisationType}
                </p>
                <p className="mt-1 text-xs text-ink-600">{application.interests.join(' · ')}</p>
              </div>
              <Badge tone={application.status === 'APPROVED' ? 'emerald' : application.status === 'REJECTED' ? 'rose' : 'slate'}>
                {application.status}
              </Badge>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={() => review(application, 'UNDER_REVIEW')}>
                Mark under review
              </Button>
              <Button size="sm" onClick={() => review(application, 'APPROVED')}>
                Approve
              </Button>
              <Button size="sm" variant="secondary" onClick={() => review(application, 'REJECTED')}>
                Reject
              </Button>
            </div>
          </Card>
        ))}
        {(overview?.applications ?? []).length === 0 && !loading && <p className="text-sm text-ink-500">No applications yet.</p>}
      </div>

      {overview && (
        <Card className="mt-6 p-5">
          <h2 className="text-lg font-bold text-ink-950">Community fund controls</h2>
          <p className="mt-1 text-xs text-ink-500">
            Confirmed ${((overview.community.confirmedCents || 0) / 100).toFixed(2)} · Available $
            {((overview.community.availableCents || 0) / 100).toFixed(2)} · Allocated $
            {((overview.community.allocatedCents || 0) / 100).toFixed(2)}
          </p>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-ink-200 bg-white p-4">
              <p className="text-sm font-bold text-ink-900">Allocate community funds</p>
              <div className="mt-3 space-y-3">
                <div>
                  <label className="label" htmlFor="admin-allocation-campaign">Campaign</label>
                  <select
                    id="admin-allocation-campaign"
                    className="input"
                    value={allocationCampaignId}
                    onChange={(event) => setAllocationCampaignId(event.target.value)}
                  >
                    <option value="">Select a campaign</option>
                    {overview.campaigns.map((campaign) => (
                      <option key={campaign.id} value={campaign.id}>{campaign.title}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="admin-allocation-amount">Amount (USD)</label>
                  <input
                    id="admin-allocation-amount"
                    className="input"
                    inputMode="decimal"
                    value={allocationAmount}
                    onChange={(event) => setAllocationAmount(event.target.value)}
                  />
                </div>
                <Button size="sm" onClick={allocate} disabled={!allocationCampaignId}>Allocate</Button>
              </div>
            </div>
            <div className="rounded-xl border border-ink-200 bg-white p-4">
              <p className="text-sm font-bold text-ink-900">Record provider price</p>
              <p className="mt-1 text-xs text-ink-500">
                Data conversion uses a recorded verified quotation. It is not a guaranteed exchange rate.
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="admin-price-provider">Provider</label>
                  <input id="admin-price-provider" className="input" value={priceProvider} onChange={(event) => setPriceProvider(event.target.value)} />
                </div>
                <div>
                  <label className="label" htmlFor="admin-price-mb">Bundle MB</label>
                  <input id="admin-price-mb" className="input" inputMode="numeric" value={priceBundleMb} onChange={(event) => setPriceBundleMb(event.target.value)} />
                </div>
                <div>
                  <label className="label" htmlFor="admin-price-usd">Bundle price (USD)</label>
                  <input id="admin-price-usd" className="input" inputMode="decimal" value={priceBundlePrice} onChange={(event) => setPriceBundlePrice(event.target.value)} />
                </div>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="admin-price-date">Effective date</label>
                  <input id="admin-price-date" type="date" className="input" value={priceEffectiveDate} onChange={(event) => setPriceEffectiveDate(event.target.value)} />
                </div>
              </div>
              <Button size="sm" variant="secondary" className="mt-3" onClick={addPrice}>Record price</Button>
            </div>
          </div>
        </Card>
      )}

      {overview && (
        <Card className="mt-6 p-5">
          <h2 className="text-lg font-bold text-ink-950">Simulated data purchase</h2>
          <p className="mt-1 text-xs text-ink-500">
            Converts allocated community funds into campaign data budget using a recorded verified provider price. No real data or money moves.
          </p>
          {lastAllocation ? (
            <p className="mt-2 text-xs font-semibold text-ink-700">
              Allocation {lastAllocation.reference} · ${(lastAllocation.amount_cents / 100).toFixed(2)}
            </p>
          ) : (
            <Alert tone="info" className="mt-3">
              Allocate community funds above first. The allocation becomes the purchase budget for this demonstration.
            </Alert>
          )}
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="admin-purchase-price">Verified provider price</label>
              <select
                id="admin-purchase-price"
                className="input"
                value={purchasePriceId}
                onChange={(event) => setPurchasePriceId(event.target.value)}
              >
                <option value="">Select a recorded price</option>
                {prices.filter((price) => price.verified).map((price) => (
                  <option key={price.id} value={price.id}>
                    {price.provider_name} · {price.bundle_mb} MB for ${(price.bundle_price_cents / 100).toFixed(2)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="admin-purchase-amount">Purchase amount (USD)</label>
              <input
                id="admin-purchase-amount"
                className="input"
                inputMode="decimal"
                value={purchaseAmount}
                onChange={(event) => setPurchaseAmount(event.target.value)}
              />
            </div>
          </div>
          <Button size="sm" className="mt-3" onClick={recordPurchase} loading={purchasing} disabled={!lastAllocation || !purchasePriceId}>
            Record simulated purchase
          </Button>
        </Card>
      )}

      {overview && (
        <Card className="mt-6 p-5">
          <h2 className="text-lg font-bold text-ink-950">Campaign oversight</h2>
          <div className="mt-3 space-y-2">
            {overview.campaigns.map((campaign) => (
              <div key={campaign.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink-100 bg-white px-3.5 py-2.5">
                <div>
                  <p className="text-sm font-semibold text-ink-900">{campaign.title}</p>
                  <p className="text-[11px] text-ink-500">{campaign.subject_key} · {campaign.funding_source} · {campaign.sponsor_id}</p>
                </div>
                <Badge tone={campaign.status === 'ACTIVE' ? 'emerald' : 'slate'}>{campaign.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card className="mt-6 p-5">
        <h2 className="text-lg font-bold text-ink-950">Recent admin audit</h2>
        {audit.length === 0 ? (
          <p className="mt-2 text-xs text-ink-500">No admin actions recorded yet.</p>
        ) : (
          <div className="mt-3 space-y-1.5">
            {audit.slice(0, 8).map((entry) => (
              <div key={entry.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-ink-50 px-3 py-2 text-xs">
                <span className="font-semibold text-ink-800">{entry.action}</span>
                <span className="text-ink-500">{entry.target_type} · {new Date(entry.created_at).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
