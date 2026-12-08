import { AppError, nowIso, uid } from '../utils.js';
import { withImmediateTransaction } from '../database/db.js';

const PURPOSES = ['GENERAL', 'MATHEMATICS', 'COMBINED_SCIENCE', 'GEOGRAPHY'];
const VALID_CURRENCY = 'USD';

const centsToDisplay = (cents) => Math.round(Number(cents || 0)) / 100;

export function createCommunityService({ db, paymentProvider }) {
  const recordEvent = ({
    type,
    referenceId,
    contributionId = null,
    allocationId = null,
    purchaseId = null,
    amountCents,
    explanation,
    campaignId = null,
    createdAt = nowIso(),
  }) => {
    const id = uid('cev');
    db.prepare(
      `INSERT INTO community_ledger_events
        (id, event_type, reference_id, contribution_id, allocation_id, purchase_id,
         amount_cents, currency, explanation, campaign_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'USD', ?, ?, ?)`,
    ).run(
      id,
      type,
      referenceId,
      contributionId,
      allocationId,
      purchaseId,
      amountCents,
      explanation,
      campaignId,
      createdAt,
    );
    return id;
  };

  const totalsFromLedger = () => {
    const rows = db
      .prepare('SELECT event_type, COALESCE(SUM(amount_cents), 0) AS total FROM community_ledger_events GROUP BY event_type')
      .all();
    const sum = (type) => Number(rows.find((row) => row.event_type === type)?.total || 0);
    const confirmedGross = sum('CONTRIBUTION_CONFIRMED');
    const reversed = sum('CONTRIBUTION_REVERSED');
    const confirmed = confirmedGross - reversed;
    const allocatedGross = sum('FUNDS_ALLOCATED');
    const released = sum('ALLOCATION_RELEASED');
    const spent = sum('DATA_PURCHASE_CONFIRMED');
    const allocatedActive = Math.max(0, allocatedGross - released - spent);
    const available = confirmed - allocatedActive - spent;
    return {
      confirmedGross,
      reversed,
      confirmed,
      allocatedGross,
      allocatedActive,
      released,
      spent,
      available,
    };
  };

  const pending = () =>
    db
      .prepare(
        "SELECT COALESCE(SUM(amount_cents), 0) AS amount, COUNT(*) AS count FROM community_contributions WHERE status = 'PENDING'",
      )
      .get();

  const contributionsByPurpose = () =>
    db
      .prepare(
        `SELECT c.purpose,
                COALESCE(SUM(CASE WHEN e.event_type = 'CONTRIBUTION_CONFIRMED' THEN e.amount_cents
                                  WHEN e.event_type = 'CONTRIBUTION_REVERSED' THEN -e.amount_cents
                                  ELSE 0 END), 0) AS amount_cents,
                COUNT(DISTINCT CASE WHEN e.event_type = 'CONTRIBUTION_CONFIRMED' THEN c.id END) AS contributors
         FROM community_ledger_events e
         JOIN community_contributions c ON c.id = e.contribution_id
         GROUP BY c.purpose
         ORDER BY c.purpose`,
      )
      .all()
      .map((row) => ({
        purpose: row.purpose,
        amountCents: Number(row.amount_cents),
        amountUsd: centsToDisplay(row.amount_cents),
        contributors: Number(row.contributors),
      }));

  const communityCampaigns = () =>
    db
      .prepare(
        `SELECT c.id, c.title, c.subject_key,
                COALESCE(SUM(CASE WHEN e.event_type = 'FUNDS_ALLOCATED' THEN e.amount_cents ELSE 0 END), 0) AS allocated_cents,
                COALESCE(SUM(CASE WHEN e.event_type = 'ALLOCATION_RELEASED' THEN e.amount_cents ELSE 0 END), 0) AS released_cents,
                COALESCE(SUM(CASE WHEN e.event_type = 'DATA_PURCHASE_CONFIRMED' THEN e.amount_cents ELSE 0 END), 0) AS spent_cents
         FROM community_ledger_events e
         JOIN campaigns c ON c.id = e.campaign_id
         GROUP BY c.id
         HAVING allocated_cents > 0
         ORDER BY c.title`,
      )
      .all()
      .map((row) => ({
        id: row.id,
        title: row.title,
        subjectKey: row.subject_key,
        allocatedCents: Number(row.allocated_cents),
        releasedCents: Number(row.released_cents),
        spentCents: Number(row.spent_cents),
        allocatedUsd: centsToDisplay(row.allocated_cents),
      }));

  const summary = () => {
    const totals = totalsFromLedger();
    const pendingRow = pending();
    const communityCampaignIds = communityCampaigns().map((row) => row.id);
    let learnersReceivingRewards = 0;
    let assessmentsCompleted = 0;
    if (communityCampaignIds.length) {
      const placeholders = communityCampaignIds.map(() => '?').join(',');
      learnersReceivingRewards = Number(
        db
          .prepare(
            `SELECT COUNT(DISTINCT learner_id) AS c FROM reward_transactions
             WHERE campaign_id IN (${placeholders}) AND status = 'ISSUED'`,
          )
          .get(...communityCampaignIds).c,
      );
      assessmentsCompleted = Number(
        db
          .prepare(
            `SELECT COUNT(*) AS c FROM assessment_attempts
             WHERE campaign_id IN (${placeholders}) AND phase = 'POST'`,
          )
          .get(...communityCampaignIds).c,
      );
    }
    const data = db
      .prepare(
        `SELECT COALESCE(SUM(p.data_mb), 0) AS data_mb, COUNT(*) AS purchases
         FROM community_data_purchases p WHERE p.status = 'CONFIRMED'`,
      )
      .get();
    const verifiedPrice = db
      .prepare('SELECT * FROM provider_prices WHERE verified = 1 ORDER BY effective_date DESC, created_at DESC LIMIT 1')
      .get();
    return {
      simulated: true,
      currency: VALID_CURRENCY,
      label: 'SIMULATED COMMUNITY FUND — no real payments are processed',
      confirmedCents: totals.confirmed,
      confirmedUsd: centsToDisplay(totals.confirmed),
      pendingCents: Number(pendingRow.amount),
      pendingUsd: centsToDisplay(pendingRow.amount),
      pendingCount: Number(pendingRow.count),
      reversedCents: totals.reversed,
      reversedUsd: centsToDisplay(totals.reversed),
      availableCents: Math.max(0, totals.available),
      availableUsd: centsToDisplay(Math.max(0, totals.available)),
      allocatedCents: totals.allocatedActive,
      allocatedUsd: centsToDisplay(totals.allocatedActive),
      allocatedGrossCents: totals.allocatedGross,
      allocatedGrossUsd: centsToDisplay(totals.allocatedGross),
      releasedCents: totals.released,
      releasedUsd: centsToDisplay(totals.released),
      spentCents: totals.spent,
      spentUsd: centsToDisplay(totals.spent),
      dataPurchasedMb: Number(data.data_mb),
      dataPurchases: Number(data.purchases),
      contributionsByPurpose: contributionsByPurpose(),
      campaigns: communityCampaigns(),
      learnersReceivingRewards,
      assessmentsCompleted,
      providerPricing: verifiedPrice
        ? {
            configured: true,
            providerName: verifiedPrice.provider_name,
            bundleMb: verifiedPrice.bundle_mb,
            bundlePriceCents: verifiedPrice.bundle_price_cents,
            currency: verifiedPrice.currency,
            source: verifiedPrice.source,
            effectiveDate: verifiedPrice.effective_date,
            verified: true,
            note: 'Data equivalent is based on a recorded verified provider quotation. It is not a guaranteed exchange rate.',
          }
        : {
            configured: false,
            note: 'Data equivalent will be calculated after provider pricing is confirmed. $1 ≈ 100 MB is illustrative only and is not a financial rule.',
          },
      illustrativeExample: '$1 could help fund approximately 100 MB of data. This is illustrative only, not a guaranteed exchange rate.',
    };
  };

  const publicContribution = (row) => ({
    id: row.id,
    reference: row.reference,
    amountCents: row.amount_cents,
    amountUsd: centsToDisplay(row.amount_cents),
    currency: row.currency,
    purpose: row.purpose,
    status: row.status,
    simulated: Boolean(row.simulated),
    contributorName: row.is_anonymous ? null : row.contributor_name,
    contributorMessage: row.is_anonymous ? null : row.contributor_message,
    isAnonymous: Boolean(row.is_anonymous),
    paymentProvider: row.payment_provider,
    paymentRef: row.payment_ref,
    createdAt: row.created_at,
    confirmedAt: row.confirmed_at,
    reversedAt: row.reversed_at,
  });

  const createContribution = ({
    amountCents,
    contributorName = null,
    message = null,
    anonymous = false,
    purpose = 'GENERAL',
    idempotencyKey = null,
  }) => {
    const amount = Number(amountCents);
    if (!Number.isInteger(amount) || amount < 100 || amount > 100_000_00) {
      throw new AppError(400, 'INVALID_AMOUNT', 'Contribution must be between $1 and $100,000.');
    }
    if (!PURPOSES.includes(purpose)) {
      throw new AppError(400, 'INVALID_PURPOSE', 'Choose a supported contribution purpose.');
    }
    const name = String(contributorName || '').trim().slice(0, 80);
    const text = String(message || '').trim().slice(0, 500);
    const key = String(idempotencyKey || uid('contrib_idem')).slice(0, 120);
    const existing = db.prepare('SELECT * FROM community_contributions WHERE idempotency_key = ?').get(key);
    if (existing) {
      return { contribution: publicContribution(existing), duplicate: true };
    }

    const reference = `CF-${Date.now().toString(36).toUpperCase()}-${uid('x').replace('x_', '').slice(0, 5).toUpperCase()}`;
    const intent = paymentProvider.createPaymentIntent({ reference, amountCents: amount, currency: VALID_CURRENCY });
    const id = uid('con');
    const createdAt = nowIso();
    const result = withImmediateTransaction(db, () => {
      db.prepare(
        `INSERT INTO community_contributions
          (id, reference, contributor_name, contributor_message, is_anonymous, amount_cents, currency,
           purpose, status, simulated, payment_provider, payment_ref, idempotency_key, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'USD', ?, 'PENDING', 1, ?, ?, ?, ?, ?)`,
      ).run(
        id,
        reference,
        name || null,
        text || null,
        anonymous ? 1 : 0,
        amount,
        purpose,
        paymentProvider.name,
        intent.paymentRef,
        key,
        createdAt,
        createdAt,
      );
      recordEvent({
        type: 'CONTRIBUTION_RECORDED',
        referenceId: reference,
        contributionId: id,
        amountCents: amount,
        explanation: 'Simulated contribution recorded. It is pending and not available until confirmed.',
        createdAt,
      });
      return db.prepare('SELECT * FROM community_contributions WHERE id = ?').get(id);
    });
    return {
      contribution: publicContribution(result),
      duplicate: false,
      payment: {
        simulated: true,
        provider: paymentProvider.name,
        paymentRef: intent.paymentRef,
        checkoutLabel: intent.checkoutLabel,
        note: 'This is a demo payment flow. No real money is transferred and no card details are collected.',
      },
    };
  };

  const confirmContribution = ({ id, paymentRef = null }) => {
    const contribution = db.prepare('SELECT * FROM community_contributions WHERE id = ?').get(id);
    if (!contribution) throw new AppError(404, 'CONTRIBUTION_NOT_FOUND', 'Contribution not found.');
    if (contribution.status === 'CONFIRMED') {
      return { contribution: publicContribution(contribution), duplicate: true };
    }
    if (!['PENDING'].includes(contribution.status)) {
      throw new AppError(409, 'INVALID_CONTRIBUTION_STATE', `Contribution is ${contribution.status}.`);
    }
    const intent = paymentProvider.confirmPayment({ paymentRef: paymentRef || contribution.payment_ref });
    const updated = withImmediateTransaction(db, () => {
      const current = db.prepare('SELECT * FROM community_contributions WHERE id = ?').get(id);
      if (current.status === 'CONFIRMED') return current;
      db.prepare(
        `UPDATE community_contributions
         SET status = 'CONFIRMED', payment_ref = COALESCE(payment_ref, ?), confirmed_at = ?, updated_at = ?
         WHERE id = ?`,
      ).run(intent.paymentRef, nowIso(), nowIso(), id);
      recordEvent({
        type: 'CONTRIBUTION_CONFIRMED',
        referenceId: current.reference,
        contributionId: current.id,
        amountCents: current.amount_cents,
        explanation: 'Simulated payment confirmed. Funds become available for allocation.',
      });
      return db.prepare('SELECT * FROM community_contributions WHERE id = ?').get(id);
    });
    return {
      contribution: publicContribution(updated),
      duplicate: false,
      payment: {
        simulated: true,
        status: 'CONFIRMED',
        note: 'Simulated confirmation only. No real money was received.',
      },
    };
  };

  const failContribution = ({ id }) => {
    const contribution = db.prepare('SELECT * FROM community_contributions WHERE id = ?').get(id);
    if (!contribution) throw new AppError(404, 'CONTRIBUTION_NOT_FOUND', 'Contribution not found.');
    if (contribution.status !== 'PENDING') {
      throw new AppError(409, 'INVALID_CONTRIBUTION_STATE', 'Only pending contributions can fail.');
    }
    db.prepare("UPDATE community_contributions SET status = 'FAILED', updated_at = ? WHERE id = ?").run(nowIso(), id);
    return { contribution: publicContribution(db.prepare('SELECT * FROM community_contributions WHERE id = ?').get(id)) };
  };

  const reverseContribution = ({ id, reason, adminId }) => {
    const contribution = db.prepare('SELECT * FROM community_contributions WHERE id = ?').get(id);
    if (!contribution) throw new AppError(404, 'CONTRIBUTION_NOT_FOUND', 'Contribution not found.');
    if (contribution.status === 'REVERSED') {
      return { contribution: publicContribution(contribution), duplicate: true };
    }
    if (contribution.status !== 'CONFIRMED') {
      throw new AppError(409, 'INVALID_CONTRIBUTION_STATE', 'Only confirmed contributions can be reversed.');
    }
    const totals = totalsFromLedger();
    if (totals.confirmed - contribution.amount_cents < totals.allocatedActive + totals.spent) {
      throw new AppError(
        409,
        'FUNDS_ALREADY_ALLOCATED',
        'This contribution cannot be reversed because its funds are already allocated or spent.',
      );
    }
    const updated = withImmediateTransaction(db, () => {
      db.prepare(
        "UPDATE community_contributions SET status = 'REVERSED', reversed_at = ?, updated_at = ? WHERE id = ?",
      ).run(nowIso(), nowIso(), id);
      recordEvent({
        type: 'CONTRIBUTION_REVERSED',
        referenceId: contribution.reference,
        contributionId: contribution.id,
        amountCents: contribution.amount_cents,
        explanation: `Simulated contribution reversed by admin ${adminId}. Reason: ${String(reason || 'not provided').slice(0, 300)}`,
      });
      return db.prepare('SELECT * FROM community_contributions WHERE id = ?').get(id);
    });
    return { contribution: publicContribution(updated), duplicate: false };
  };

  const listContributions = () =>
    db
      .prepare('SELECT * FROM community_contributions ORDER BY created_at DESC LIMIT 200')
      .all()
      .map(publicContribution);

  const getContribution = (idOrReference) => {
    const row = db
      .prepare('SELECT * FROM community_contributions WHERE id = ? OR reference = ?')
      .get(idOrReference, idOrReference);
    if (!row) throw new AppError(404, 'CONTRIBUTION_NOT_FOUND', 'Contribution not found.');
    return publicContribution(row);
  };

  const allocateFunds = ({ campaignId, amountCents, note = null, adminId }) => {
    const amount = Number(amountCents);
    if (!Number.isInteger(amount) || amount <= 0) {
      throw new AppError(400, 'INVALID_AMOUNT', 'Allocation amount must be greater than zero.');
    }
    const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(campaignId);
    if (!campaign) throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Campaign not found.');
    const totals = totalsFromLedger();
    if (amount > totals.available) {
      throw new AppError(409, 'INSUFFICIENT_CONFIRMED_FUNDS', 'Allocation cannot exceed available confirmed funds.');
    }
    const id = uid('alloc');
    const reference = `ALLOC-${Date.now().toString(36).toUpperCase()}-${id.slice(-5).toUpperCase()}`;
    const row = withImmediateTransaction(db, () => {
      db.prepare(
        `INSERT INTO community_allocations
          (id, reference, campaign_id, amount_cents, status, note, allocated_by, created_at)
         VALUES (?, ?, ?, ?, 'ALLOCATED', ?, ?, ?)`,
      ).run(id, reference, campaignId, amount, note, adminId, nowIso());
      recordEvent({
        type: 'FUNDS_ALLOCATED',
        referenceId: reference,
        allocationId: id,
        amountCents: amount,
        explanation: 'Community funds allocated to a campaign. Data conversion requires verified provider pricing.',
        campaignId,
      });
      const sponsor = db.prepare('SELECT is_community_fund FROM sponsors WHERE id = ?').get(campaign.sponsor_id);
      db.prepare('UPDATE campaigns SET funding_source = ? WHERE id = ?').run(
        sponsor?.is_community_fund ? 'COMMUNITY' : 'MIXED',
        campaignId,
      );
      return db.prepare('SELECT * FROM community_allocations WHERE id = ?').get(id);
    });
    return { allocation: row };
  };

  const releaseAllocation = ({ id, adminId, reason = null }) => {
    const allocation = db.prepare('SELECT * FROM community_allocations WHERE id = ?').get(id);
    if (!allocation) throw new AppError(404, 'ALLOCATION_NOT_FOUND', 'Allocation not found.');
    if (allocation.status === 'RELEASED') return { allocation, duplicate: true };
    const spent = Number(
      db
        .prepare(
          "SELECT COALESCE(SUM(amount_cents), 0) AS c FROM community_data_purchases WHERE allocation_id = ? AND status = 'CONFIRMED'",
        )
        .get(id).c,
    );
    const unspent = allocation.amount_cents - spent;
    if (unspent <= 0) {
      throw new AppError(409, 'ALLOCATION_FULLY_SPENT', 'This allocation has already been spent.');
    }
    const row = withImmediateTransaction(db, () => {
      db.prepare("UPDATE community_allocations SET status = 'RELEASED', released_at = ? WHERE id = ?").run(nowIso(), id);
      recordEvent({
        type: 'ALLOCATION_RELEASED',
        referenceId: allocation.reference,
        allocationId: id,
        amountCents: unspent,
        explanation: `Unspent community allocation released by admin ${adminId}. ${reason || ''}`.trim(),
        campaignId: allocation.campaign_id,
      });
      return db.prepare('SELECT * FROM community_allocations WHERE id = ?').get(id);
    });
    return { allocation: row, releasedCents: unspent };
  };

  const addProviderPrice = ({ providerName, bundleMb, bundlePriceCents, currency = 'USD', source, effectiveDate, verified = false }) => {
    if (!providerName || !source || !effectiveDate) {
      throw new AppError(400, 'INVALID_PROVIDER_PRICE', 'Provider name, source and effective date are required.');
    }
    if (!Number.isInteger(Number(bundleMb)) || Number(bundleMb) <= 0) {
      throw new AppError(400, 'INVALID_PROVIDER_PRICE', 'Bundle size must be a positive integer (MB).');
    }
    if (!Number.isInteger(Number(bundlePriceCents)) || Number(bundlePriceCents) <= 0) {
      throw new AppError(400, 'INVALID_PROVIDER_PRICE', 'Bundle price must be a positive integer (cents).');
    }
    const id = uid('price');
    db.prepare(
      `INSERT INTO provider_prices
        (id, provider_name, bundle_mb, bundle_price_cents, currency, source, effective_date, verified, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      String(providerName).slice(0, 120),
      Number(bundleMb),
      Number(bundlePriceCents),
      String(currency || 'USD').slice(0, 8),
      String(source).slice(0, 500),
      String(effectiveDate),
      verified ? 1 : 0,
      nowIso(),
    );
    return db.prepare('SELECT * FROM provider_prices WHERE id = ?').get(id);
  };

  const listProviderPrices = () =>
    db.prepare('SELECT * FROM provider_prices ORDER BY created_at DESC').all();

  const recordDataPurchase = ({ allocationId, providerPriceId, amountCents, adminId, idempotencyKey = null }) => {
    // Idempotent replay: the same request key must credit the campaign once only.
    const key = String(idempotencyKey || '').trim().slice(0, 120) || null;
    if (key) {
      const existing = db
        .prepare('SELECT * FROM community_data_purchases WHERE idempotency_key = ?')
        .get(key);
      if (existing) return { purchase: existing, duplicate: true };
    }
    const allocation = db.prepare('SELECT * FROM community_allocations WHERE id = ?').get(allocationId);
    if (!allocation) throw new AppError(404, 'ALLOCATION_NOT_FOUND', 'Allocation not found.');
    if (allocation.status === 'RELEASED') throw new AppError(409, 'ALLOCATION_RELEASED', 'Allocation is released.');
    const price = db.prepare('SELECT * FROM provider_prices WHERE id = ?').get(providerPriceId);
    if (!price) throw new AppError(404, 'PRICE_NOT_FOUND', 'Provider price not found.');
    if (!price.verified) {
      throw new AppError(409, 'PRICE_NOT_VERIFIED', 'Data purchases require a recorded verified provider price.');
    }
    const amount = Number(amountCents ?? price.bundle_price_cents);
    if (!Number.isInteger(amount) || amount <= 0) {
      throw new AppError(400, 'INVALID_AMOUNT', 'Purchase amount must be positive.');
    }
    const dataMb = Math.floor((amount / price.bundle_price_cents) * price.bundle_mb);
    if (dataMb <= 0) {
      throw new AppError(400, 'PURCHASE_TOO_SMALL', 'Purchase amount is below the recorded bundle price.');
    }
    const id = uid('purchase');
    const reference = `DATA-${Date.now().toString(36).toUpperCase()}-${id.slice(-5).toUpperCase()}`;
    const row = withImmediateTransaction(db, () => {
      // The affordability check re-reads spent funds INSIDE the serialized
      // transaction: two concurrent admin purchases must not over-spend the
      // allocation by each validating against a stale total.
      const spent = Number(
        db
          .prepare(
            "SELECT COALESCE(SUM(amount_cents), 0) AS c FROM community_data_purchases WHERE allocation_id = ? AND status = 'CONFIRMED'",
          )
          .get(allocationId).c,
      );
      if (spent + amount > allocation.amount_cents) {
        throw new AppError(409, 'ALLOCATION_EXCEEDED', 'Data purchase exceeds the unspent allocation.');
      }
      db.prepare(
        `INSERT INTO community_data_purchases
          (id, reference, allocation_id, campaign_id, provider_price_id, amount_cents, data_mb,
           status, simulated, provider_ref, idempotency_key, created_at, confirmed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'CONFIRMED', 1, ?, ?, ?, ?)`,
      ).run(
        id,
        reference,
        allocationId,
        allocation.campaign_id,
        providerPriceId,
        amount,
        dataMb,
        `sim_data_${id.slice(-8)}`,
        key,
        nowIso(),
        nowIso(),
      );
      recordEvent({
        type: 'DATA_PURCHASE_CONFIRMED',
        referenceId: reference,
        allocationId,
        purchaseId: id,
        amountCents: amount,
        explanation: `Simulated data purchase of ${dataMb} MB using verified provider price ${price.id}. Recorded by ${adminId}. Campaign reward budget credited: +${dataMb} MB.`,
        campaignId: allocation.campaign_id,
      });
      // Close the funding loop: purchased data becomes claimable reward budget.
      // Without this, community money is recorded but can never fund a claim.
      db.prepare('UPDATE campaigns SET budget_mb = budget_mb + ? WHERE id = ?').run(
        dataMb,
        allocation.campaign_id,
      );
      const remaining = allocation.amount_cents - spent - amount;
      if (remaining <= 0) {
        db.prepare("UPDATE community_allocations SET status = 'SPENT' WHERE id = ?").run(allocationId);
      }
      return db.prepare('SELECT * FROM community_data_purchases WHERE id = ?').get(id);
    });
    return { purchase: row, duplicate: false };
  };

  const ledger = (limit = 200) =>
    db
      .prepare('SELECT * FROM community_ledger_events ORDER BY created_at DESC, rowid DESC LIMIT ?')
      .all(limit);

  return {
    summary,
    createContribution,
    confirmContribution,
    failContribution,
    reverseContribution,
    listContributions,
    getContribution,
    allocateFunds,
    releaseAllocation,
    addProviderPrice,
    listProviderPrices,
    recordDataPurchase,
    totalsFromLedger,
    ledger,
  };
}

export { PURPOSES, centsToDisplay };
