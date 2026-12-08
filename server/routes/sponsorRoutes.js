import express from 'express';
import { AppError } from '../utils.js';

export function createSponsorRoutes({ db, campaigns, ledger, provider, rewards, auth, community }) {
  const router = express.Router();

  const requireSponsorAccess = (req, sponsorId) => {
    const session = auth.requireRole(req, ['sponsor', 'admin']);
    if (session.role === 'sponsor' && session.sponsor.id !== sponsorId) {
      throw new AppError(403, 'SPONSOR_SCOPE_DENIED', 'You can only access your own sponsor campaigns.');
    }
    return session;
  };

  const requireOwnerCampaign = (req, sponsorId, campaignId) => {
    const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(campaignId);
    if (!campaign) throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Campaign not found.');
    if (campaign.sponsor_id !== sponsorId) {
      throw new AppError(403, 'CAMPAIGN_NOT_OWNED', 'This campaign belongs to another sponsor.');
    }
    return campaign;
  };

  router.get('/sponsor/:sponsorId/campaigns', (req, res) => {
    const session = requireSponsorAccess(req, req.params.sponsorId);
    const language = session.role === 'sponsor' ? session.sponsor.preferredLanguage || 'en' : req.query.language || 'en';
    res.json({ campaigns: campaigns.list(req.params.sponsorId, language) });
  });

  router.get('/sponsor/:sponsorId/dashboard', (req, res) => {
    const session = requireSponsorAccess(req, req.params.sponsorId);
    const language = req.query.language || 'en';
    const sponsorId = req.params.sponsorId;
    const sponsor = db.prepare('SELECT * FROM sponsors WHERE id = ?').get(sponsorId);
    const sponsorCampaigns = campaigns.list(sponsorId, language);
    const requested = req.query.campaignId;
    const selected = sponsorCampaigns.find((item) => item.id === requested) || sponsorCampaigns[0];
    if (!selected) {
      res.json({
        sponsor: {
          id: sponsor.id,
          name: sponsor.name,
          contactEmail: sponsor.contact_email,
          organizationType: sponsor.organization_type,
          industry: sponsor.industry,
          isDemo: Boolean(sponsor.is_demo),
          isCommunityFund: Boolean(sponsor.is_community_fund),
        },
        campaigns: [],
        campaign: null,
        transactions: [],
        ledger: [],
        statusCounts: {},
        ledgerTotals: ledger.totals(sponsorId),
        provider: { simulated: true, mode: provider.getMode(), modeLabel: provider.modeLabel() },
        engine: {
          maxAttempts: rewards.config.maxAttempts,
          expiryMinutes: Math.round(rewards.config.expiryMs / 60000),
          dailyLimit: rewards.config.dailyLimit,
        },
        pricing: {
          configured: false,
          note: 'Real provider pricing is not configured. No monetary cost is claimed.',
        },
      });
      return;
    }
    const detail = campaigns.detail(selected.id, null, language);
    const transactionRows = db
      .prepare(
        `SELECT status, COUNT(*) AS count, SUM(amount_mb) AS amountMb
         FROM reward_transactions WHERE campaign_id = ? GROUP BY status`,
      )
      .all(selected.id);
    const statusCounts = Object.fromEntries(transactionRows.map((row) => [row.status, row.count]));
    const ledgerTotals = ledger.totals(selected.id);
    res.json({
      sponsor: {
        id: sponsor.id,
        name: sponsor.name,
        contactEmail: sponsor.contact_email,
        organizationType: sponsor.organization_type,
        industry: sponsor.industry,
        isDemo: Boolean(sponsor.is_demo),
        isCommunityFund: Boolean(sponsor.is_community_fund),
      },
      campaigns: sponsorCampaigns,
      campaign: detail,
      transactions: campaigns.transactions(selected.id),
      ledger: ledger.list(selected.id),
      statusCounts,
      ledgerTotals,
      provider: {
        simulated: true,
        mode: provider.getMode(),
        modeLabel: provider.modeLabel(),
      },
      engine: {
        maxAttempts: rewards.config.maxAttempts,
        expiryMinutes: Math.round(rewards.config.expiryMs / 60000),
        dailyLimit: rewards.config.dailyLimit,
      },
      pricing: {
        configured: false,
        note: 'Real provider pricing is not configured. Campaign allocates data rewards only; no monetary cost is claimed.',
      },
    });
  });

  router.get('/sponsor/:sponsorId/campaigns/:campaignId/transactions', (req, res) => {
    requireSponsorAccess(req, req.params.sponsorId);
    requireOwnerCampaign(req, req.params.sponsorId, req.params.campaignId);
    res.json({ transactions: campaigns.transactions(req.params.campaignId) });
  });

  router.get('/sponsor/:sponsorId/campaigns/:campaignId/ledger', (req, res) => {
    requireSponsorAccess(req, req.params.sponsorId);
    requireOwnerCampaign(req, req.params.sponsorId, req.params.campaignId);
    res.json({
      ledger: ledger.list(req.params.campaignId),
      totals: ledger.totals(req.params.campaignId),
    });
  });

  router.get('/sponsor/:sponsorId/campaigns/:campaignId/report.csv', (req, res) => {
    requireSponsorAccess(req, req.params.sponsorId);
    requireOwnerCampaign(req, req.params.sponsorId, req.params.campaignId);
    const csv = campaigns.reportCsv(req.params.campaignId, req.query.language || 'en');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="edureward-campaign-report-${req.params.campaignId}.csv"`);
    res.send(csv);
  });

  router.post('/sponsor/campaigns', auth.assertSameOrigin, (req, res) => {
    const session = auth.requireRole(req, ['sponsor']);
    const campaign = campaigns.createCampaign({
      ...req.body,
      sponsorId: session.sponsor.id,
    });
    res.status(201).json({
      campaign,
      note: 'Campaign created. Content is template-aligned and marked for human curriculum review. Data reward budget is illustrative until provider pricing is confirmed.',
    });
  });

  router.get('/sponsor/community-funding', (req, res) => {
    const session = auth.requireRole(req, ['sponsor', 'admin']);
    const sponsorId = session.role === 'sponsor' ? session.sponsor.id : req.query.sponsorId;
    const summary = community.summary();
    const campaigns = summary.campaigns.filter(
      (item) => !sponsorId || item.id === sponsorId || db.prepare('SELECT sponsor_id FROM campaigns WHERE id = ?').get(item.id)?.sponsor_id === sponsorId,
    );
    res.json({ campaigns, totals: { confirmedCents: summary.confirmedCents, availableCents: summary.availableCents } });
  });

  router.put('/provider/mode', auth.assertSameOrigin, (req, res) => {
    auth.requireRole(req, ['sponsor', 'admin']);
    const mode = req.body?.mode;
    if (!mode) throw new AppError(400, 'MODE_REQUIRED', 'Provider mode is required.');
    try {
      provider.setMode(mode);
    } catch {
      throw new AppError(400, 'INVALID_MODE', 'Unknown provider mode.');
    }
    res.json({
      simulated: true,
      mode: provider.getMode(),
      modeLabel: provider.modeLabel(),
      note: 'Failure mode changed at runtime. No restart or source edit needed. Applies to new reward requests.',
    });
  });

  return router;
}
