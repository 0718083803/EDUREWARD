import express from 'express';
import { AppError } from '../utils.js';

export function createAdminRoutes({ db, auth, sponsorApplications, community }) {
  const router = express.Router();

  router.use('/admin', (req, _res, next) => {
    const session = auth.resolve(req);
    if (!session) throw new AppError(401, 'AUTH_REQUIRED', 'Sign in as an administrator.');
    if (session.role !== 'admin') throw new AppError(403, 'ADMIN_REQUIRED', 'Administrator access required.');
    req.auth = session;
    next();
  });

  router.get('/admin/applications', (req, res) => {
    const status = req.query.status || null;
    res.json({ applications: sponsorApplications.list(status) });
  });

  router.post('/admin/applications/:id/review', auth.assertSameOrigin, (req, res) => {
    const result = sponsorApplications.review({
      id: req.params.id,
      status: req.body?.status,
      note: req.body?.note,
      adminId: req.auth.admin.id,
    });
    res.json(result);
  });

  router.get('/admin/community/summary', (req, res) => {
    res.json({ summary: community.summary() });
  });

  router.get('/admin/community/contributions', (req, res) => {
    res.json({ contributions: community.listContributions() });
  });

  router.get('/admin/community/ledger', (req, res) => {
    res.json({ ledger: community.ledger(Number(req.query.limit || 200)) });
  });

  router.post('/admin/community/allocations', auth.assertSameOrigin, (req, res) => {
    const { allocation } = community.allocateFunds({
      campaignId: req.body?.campaignId,
      amountCents: req.body?.amountCents,
      note: req.body?.note,
      adminId: req.auth.admin.id,
    });
    sponsorApplications.audit({
      adminId: req.auth.admin.id,
      action: 'COMMUNITY_FUNDS_ALLOCATED',
      targetType: 'community_allocation',
      targetId: allocation.id,
      details: JSON.stringify({ campaignId: allocation.campaign_id, amountCents: allocation.amount_cents }),
    });
    res.status(201).json({ allocation });
  });

  router.post('/admin/community/allocations/:id/release', auth.assertSameOrigin, (req, res) => {
    const result = community.releaseAllocation({
      id: req.params.id,
      adminId: req.auth.admin.id,
      reason: req.body?.reason,
    });
    sponsorApplications.audit({
      adminId: req.auth.admin.id,
      action: 'COMMUNITY_ALLOCATION_RELEASED',
      targetType: 'community_allocation',
      targetId: req.params.id,
      details: JSON.stringify({ releasedCents: result.releasedCents ?? null }),
    });
    res.json(result);
  });

  router.post('/admin/community/contributions/:id/reverse', auth.assertSameOrigin, (req, res) => {
    const result = community.reverseContribution({
      id: req.params.id,
      reason: req.body?.reason,
      adminId: req.auth.admin.id,
    });
    sponsorApplications.audit({
      adminId: req.auth.admin.id,
      action: 'COMMUNITY_CONTRIBUTION_REVERSED',
      targetType: 'community_contribution',
      targetId: req.params.id,
      details: JSON.stringify({ reason: req.body?.reason || null }),
    });
    res.json(result);
  });

  router.get('/admin/provider-prices', (req, res) => {
    res.json({ prices: community.listProviderPrices() });
  });

  router.post('/admin/provider-prices', auth.assertSameOrigin, (req, res) => {
    const price = community.addProviderPrice({
      providerName: req.body?.providerName,
      bundleMb: req.body?.bundleMb,
      bundlePriceCents: req.body?.bundlePriceCents,
      currency: req.body?.currency,
      source: req.body?.source,
      effectiveDate: req.body?.effectiveDate,
      verified: Boolean(req.body?.verified),
    });
    sponsorApplications.audit({
      adminId: req.auth.admin.id,
      action: 'PROVIDER_PRICE_RECORDED',
      targetType: 'provider_price',
      targetId: price.id,
      details: JSON.stringify({
        providerName: price.provider_name,
        bundleMb: price.bundle_mb,
        bundlePriceCents: price.bundle_price_cents,
        verified: Boolean(price.verified),
      }),
    });
    res.status(201).json({ price });
  });

  router.post('/admin/community/data-purchases', auth.assertSameOrigin, (req, res) => {
    const { purchase, duplicate } = community.recordDataPurchase({
      allocationId: req.body?.allocationId,
      providerPriceId: req.body?.providerPriceId,
      amountCents: req.body?.amountCents,
      adminId: req.auth.admin.id,
      idempotencyKey: req.body?.idempotencyKey,
    });
    if (!duplicate) {
      sponsorApplications.audit({
        adminId: req.auth.admin.id,
        action: 'COMMUNITY_DATA_PURCHASE_RECORDED',
        targetType: 'community_data_purchase',
        targetId: purchase.id,
        details: JSON.stringify({ dataMb: purchase.data_mb, amountCents: purchase.amount_cents }),
      });
    }
    res.status(duplicate ? 200 : 201).json({ purchase, duplicate, note: duplicate ? 'Duplicate request ignored: the campaign budget was not credited twice.' : undefined });
  });

  router.get('/admin/audit', (req, res) => {
    const rows = db
      .prepare('SELECT * FROM admin_audit_log ORDER BY created_at DESC LIMIT 200')
      .all();
    res.json({ audit: rows });
  });

  router.get('/admin/overview', (req, res) => {
    const applications = sponsorApplications.list();
    const communitySummary = community.summary();
    const campaigns = db
      .prepare('SELECT id, title, subject_key, funding_source, status, sponsor_id FROM campaigns ORDER BY created_at')
      .all();
    res.json({
      applications,
      campaigns,
      community: communitySummary,
    });
  });

  return router;
}
