/**
 * Community fund accounting integrity tests.
 * Covers: budget credit-once, idempotent duplicates, allocation over-spend
 * protection under serialised writes, failed-purchase rollback, reversal
 * consistency and independent ledger reconciliation.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDb } from '../server/database/db.js';
import { createCommunityService } from '../server/services/communityService.js';
import { createSimulatedPaymentProvider } from '../server/providers/simulatedPaymentProvider.js';

const SCIENCE = 'cmp_form3_science_demo';
const ADMIN = 'admin_accounting_test';

function setup() {
  const db = createDb(':memory:');
  const community = createCommunityService({ db, paymentProvider: createSimulatedPaymentProvider() });
  const budget = () => db.prepare('SELECT budget_mb FROM campaigns WHERE id = ?').get(SCIENCE).budget_mb;
  const purchases = () => db.prepare('SELECT * FROM community_data_purchases ORDER BY created_at').all();
  const purchaseEvents = () =>
    db
      .prepare("SELECT COUNT(*) c FROM community_ledger_events WHERE event_type = 'DATA_PURCHASE_CONFIRMED' AND campaign_id = ?")
      .get(SCIENCE).c;
  const confirmedFunds = async (cents) => {
    const { contribution } = community.createContribution({ amountCents: cents, purpose: 'GENERAL', contributorName: 'Accounting Test' });
    community.confirmContribution({ id: contribution.id, paymentRef: 'test_receipt' });
    return contribution.id;
  };
  return { db, community, budget, purchases, purchaseEvents, confirmedFunds };
}

function makePrice(community, { bundleMb = 1000, bundlePriceCents = 2000 } = {}) {
  // The service returns the raw price row (the HTTP route adds the { price } wrapper).
  return community.addProviderPrice({
    providerName: 'Accounting Test Telecom',
    bundleMb,
    bundlePriceCents,
    currency: 'USD',
    source: 'accounting-test',
    effectiveDate: new Date().toISOString().slice(0, 10),
    verified: true,
  });
}

test('purchase → budget credit happens once; duplicate idempotency key is ignored', () => {
  const { db, community, budget, purchases, purchaseEvents } = setup();
  const contributionId = community.createContribution({ amountCents: 5000, purpose: 'GENERAL' }).contribution.id;
  community.confirmContribution({ id: contributionId, paymentRef: 'r1' });
  const { allocation } = community.allocateFunds({ campaignId: SCIENCE, amountCents: 4000, adminId: ADMIN });
  const price = makePrice(community);
  const before = budget();

  const first = community.recordDataPurchase({
    allocationId: allocation.id,
    providerPriceId: price.id,
    amountCents: 2000,
    adminId: ADMIN,
    idempotencyKey: 'acc-key-1',
  });
  assert.equal(first.duplicate, false);
  assert.equal(first.purchase.data_mb, 1000);
  assert.equal(budget(), before + 1000, 'budget credited once');
  assert.equal(purchaseEvents(), 1, 'one ledger event');

  const replay = community.recordDataPurchase({
    allocationId: allocation.id,
    providerPriceId: price.id,
    amountCents: 2000,
    adminId: ADMIN,
    idempotencyKey: 'acc-key-1',
  });
  assert.equal(replay.duplicate, true, 'duplicate flagged');
  assert.equal(replay.purchase.id, first.purchase.id, 'same purchase record returned');
  assert.equal(budget(), before + 1000, 'budget NOT credited twice');
  assert.equal(purchaseEvents(), 1, 'still one ledger event');
  assert.equal(purchases().length, 1, 'still one purchase row');
});

test('serialised affordability check prevents two purchases over-spending one allocation', () => {
  const { db, community, budget, purchases, purchaseEvents } = setup();
  const contributionId = community.createContribution({ amountCents: 5000, purpose: 'GENERAL' }).contribution.id;
  community.confirmContribution({ id: contributionId, paymentRef: 'r2' });
  const { allocation } = community.allocateFunds({ campaignId: SCIENCE, amountCents: 2000, adminId: ADMIN });
  const price = makePrice(community);
  const before = budget();

  const first = community.recordDataPurchase({
    allocationId: allocation.id,
    providerPriceId: price.id,
    amountCents: 1500,
    adminId: ADMIN,
    idempotencyKey: 'race-a',
  });
  assert.equal(first.duplicate, false, 'first purchase succeeds (750 MB)');

  // Second purchase of 1500c would take the total to 3000c > 2000c allocation.
  // Its stale pre-check used to pass; the in-transaction re-read must reject it.
  assert.throws(
    () =>
      community.recordDataPurchase({
        allocationId: allocation.id,
        providerPriceId: price.id,
        amountCents: 1500,
        adminId: ADMIN,
        idempotencyKey: 'race-b',
      }),
    (error) => error.code === 'ALLOCATION_EXCEEDED',
    'second purchase must be rejected with ALLOCATION_EXCEEDED',
  );
  assert.equal(budget(), before + 750, 'budget only reflects the first purchase');
  assert.equal(purchases().length, 1, 'only one purchase row');
  assert.equal(purchaseEvents(), 1, 'only one purchase ledger event');
});

test('a rejected purchase leaves no partial accounting changes', () => {
  const { db, community, budget, purchases, purchaseEvents } = setup();
  const contributionId = community.createContribution({ amountCents: 5000, purpose: 'GENERAL' }).contribution.id;
  community.confirmContribution({ id: contributionId, paymentRef: 'r3' });
  const { allocation } = community.allocateFunds({ campaignId: SCIENCE, amountCents: 1000, adminId: ADMIN });
  const price = makePrice(community);
  const before = budget();
  const eventsBefore = purchaseEvents();
  const rowsBefore = purchases().length;

  assert.throws(
    () =>
      community.recordDataPurchase({
        allocationId: allocation.id,
        providerPriceId: price.id,
        amountCents: 2000,
        adminId: ADMIN,
        idempotencyKey: 'fail-1',
      }),
    (error) => error.code === 'ALLOCATION_EXCEEDED',
  );
  assert.equal(budget(), before, 'budget unchanged after failed purchase');
  assert.equal(purchaseEvents(), eventsBefore, 'no ledger event after failed purchase');
  assert.equal(purchases().length, rowsBefore, 'no purchase row after failed purchase');
  const allocationRow = db.prepare('SELECT status FROM community_allocations WHERE id = ?').get(allocation.id);
  assert.equal(allocationRow.status, 'ALLOCATED', 'allocation not marked SPENT by a failed attempt');
});

test('reversals are allocation-aware: allocated funds cannot be reversed out from under a campaign', () => {
  const { db, community } = setup();
  const contributionId = community.createContribution({ amountCents: 3000, purpose: 'GENERAL' }).contribution.id;
  community.confirmContribution({ id: contributionId, paymentRef: 'r4' });
  community.allocateFunds({ campaignId: SCIENCE, amountCents: 3000, adminId: ADMIN });

  assert.throws(
    () => community.reverseContribution({ id: contributionId, reason: 'test', adminId: ADMIN }),
    (error) => error.code === 'FUNDS_ALREADY_ALLOCATED',
    'reversing allocated funds must be rejected',
  );

  // Unallocated confirmed money can still be reversed, and availability reflects it.
  const freeId = community.createContribution({ amountCents: 1000, purpose: 'GENERAL' }).contribution.id;
  community.confirmContribution({ id: freeId, paymentRef: 'r5' });
  const before = community.summary().availableCents;
  community.reverseContribution({ id: freeId, reason: 'test', adminId: ADMIN });
  const after = community.summary().availableCents;
  assert.equal(after, before - 1000, 'available funds drop by the reversed amount');
});

test('independent reconciliation: budget equals seed base plus confirmed purchases; allocation cap holds', () => {
  const { db, community, budget } = setup();
  const baseBudget = budget();

  const contributionId = community.createContribution({ amountCents: 6000, purpose: 'GENERAL' }).contribution.id;
  community.confirmContribution({ id: contributionId, paymentRef: 'r6' });
  const { allocation } = community.allocateFunds({ campaignId: SCIENCE, amountCents: 4000, adminId: ADMIN });
  const price = makePrice(community);

  community.recordDataPurchase({ allocationId: allocation.id, providerPriceId: price.id, amountCents: 1500, adminId: ADMIN, idempotencyKey: 'rec-1' });
  community.recordDataPurchase({ allocationId: allocation.id, providerPriceId: price.id, amountCents: 1000, adminId: ADMIN, idempotencyKey: 'rec-2' });

  const totalPurchased = db
    .prepare("SELECT COALESCE(SUM(data_mb), 0) AS mb FROM community_data_purchases WHERE campaign_id = ? AND status = 'CONFIRMED'")
    .get(SCIENCE).mb;
  assert.equal(budget(), baseBudget + totalPurchased, 'campaign budget == seed base + every confirmed purchase');

  const totalSpentCents = db
    .prepare("SELECT COALESCE(SUM(amount_cents), 0) AS c FROM community_data_purchases WHERE allocation_id = ?")
    .get(allocation.id).c;
  assert.ok(totalSpentCents <= allocation.amount_cents, 'purchases never exceed the allocation');
});
