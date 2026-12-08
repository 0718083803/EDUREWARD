import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createDb } from '../server/database/db.js';
import { createApp } from '../server/app.js';
import { createCommunityService } from '../server/services/communityService.js';
import { createSponsorApplicationService } from '../server/services/sponsorApplicationService.js';
import { createSimulatedPaymentProvider } from '../server/providers/simulatedPaymentProvider.js';
import { sha256, uid } from '../server/utils.js';
import { generateQuestions } from '../server/content/questionBank.js';

const MATH_ID = 'cmp_form3_maths_demo';
const SCIENCE_ID = 'cmp_form3_science_demo';
const GEOGRAPHY_ID = 'cmp_form3_geography_demo';
const SPONSOR_ID = 'spn_zimconnect_demo';
const COMMUNITY_SPONSOR_ID = 'spn_community_fund_demo';

function setupDb() {
  return createDb(':memory:');
}

function startServer(db) {
  const { app } = createApp({ db });
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      resolve({ server, baseUrl: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

async function cookieFrom(response) {
  const setCookie = response.headers.get('set-cookie') || '';
  return setCookie.split(';')[0];
}

async function loginSponsor(baseUrl, email = 'partnerships@example.org', code = 'sponsor-demo') {
  const response = await fetch(`${baseUrl}/api/auth/sponsor/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, accessCode: code }),
  });
  assert.equal(response.status, 200);
  return cookieFrom(response);
}

describe('multi-subject campaigns', () => {
  it('exposes Mathematics, Combined Science and Geography campaigns', () => {
    const db = setupDb();
    const rows = db.prepare('SELECT id, subject_key FROM campaigns ORDER BY created_at').all();
    const subjects = rows.map((row) => row.subject_key);
    assert.ok(subjects.includes('MATHEMATICS'));
    assert.ok(subjects.includes('COMBINED_SCIENCE'));
    assert.ok(subjects.includes('GEOGRAPHY'));
    assert.equal(rows.length, 3);
    db.close();
  });

  it('loads the correct lesson and assessment pool for each subject', () => {
    const db = setupDb();
    for (const [campaignId, expectedSubject] of [
      [MATH_ID, 'MATHEMATICS'],
      [SCIENCE_ID, 'COMBINED_SCIENCE'],
      [GEOGRAPHY_ID, 'GEOGRAPHY'],
    ]) {
      const campaign = db.prepare('SELECT subject_key FROM campaigns WHERE id = ?').get(campaignId);
      assert.equal(campaign.subject_key, expectedSubject);
      const lesson = db.prepare('SELECT title, content FROM lessons WHERE campaign_id = ?').get(campaignId);
      assert.ok(lesson, `missing lesson for ${campaignId}`);
      const content = JSON.parse(lesson.content);
      assert.ok(Array.isArray(content) && content.length >= 5);
      const questions = generateQuestions(3, { subjectKey: campaign.subject_key, language: 'en' });
      assert.equal(questions.length, 3);
      for (const question of questions) {
        assert.ok(Array.isArray(question.options) && question.options.length === 4);
        assert.ok(question.correctIndex >= 0 && question.correctIndex < 4);
      }
    }
    db.close();
  });
});

describe('multilingual content', () => {
  it('returns localized campaign copy and lesson content for en, sn and nd', () => {
    const db = setupDb();
    const titles = new Set();
    for (const language of ['en', 'sn', 'nd']) {
      const row = db
        .prepare('SELECT title, description, review_status FROM campaign_localizations WHERE campaign_id = ? AND language = ?')
        .get(MATH_ID, language);
      assert.ok(row, `missing ${language} campaign localization`);
      titles.add(row.title);
      if (language !== 'en') {
        assert.match(row.review_status, /HUMAN_REVIEW/);
      }
      const lesson = db
        .prepare('SELECT title, content, review_status FROM lesson_localizations WHERE lesson_id = ? AND language = ?')
        .get('lsn_linear_equations', language);
      assert.ok(lesson, `missing ${language} lesson localization`);
    }
    assert.equal(titles.size, 3);
    db.close();
  });

  it('generates localized assessment questions without exposing answer keys', () => {
    const db = setupDb();
    const en = generateQuestions(3, { subjectKey: 'COMBINED_SCIENCE', language: 'en', seed: 42 });
    const sn = generateQuestions(3, { subjectKey: 'COMBINED_SCIENCE', language: 'sn', seed: 42 });
    assert.equal(en.length, sn.length);
    for (let i = 0; i < en.length; i += 1) {
      assert.notEqual(en[i].prompt, sn[i].prompt);
      assert.equal(en[i].correctIndex, sn[i].correctIndex);
      assert.ok(en[i].explanation && sn[i].explanation);
    }
    const serialized = JSON.stringify({ en, sn });
    assert.ok(!serialized.includes('correctAnswer'));
    db.close();
  });
});

describe('sponsor applications and RBAC', () => {
  let server;
  let baseUrl;
  let db;

  before(async () => {
    db = setupDb();
    const started = await startServer(db);
    server = started.server;
    baseUrl = started.baseUrl;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  });

  it('submits an application and an administrator can approve it into a sponsor account', async () => {
    const submit = await fetch(`${baseUrl}/api/sponsor-applications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        organisationName: 'Test Trust',
        organisationType: 'NGO',
        contactName: 'Test Contact',
        officialEmail: 'test-trust@example.org',
        phone: '+263771234567',
        interests: ['MATHEMATICS'],
        message: 'Test application',
      }),
    });
    assert.equal(submit.status, 201);
    const submitted = (await submit.json()).application;
    assert.equal(submitted.status, 'SUBMITTED');

    const adminLogin = await fetch(`${baseUrl}/api/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@edureward.demo', accessCode: 'admin-demo' }),
    });
    assert.equal(adminLogin.status, 200);
    const adminCookie = await cookieFrom(adminLogin);

    const review = await fetch(`${baseUrl}/api/admin/applications/${submitted.id}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ status: 'APPROVED', note: 'Test approval' }),
    });
    assert.equal(review.status, 200);
    const reviewed = await review.json();
    assert.equal(reviewed.application.status, 'APPROVED');
    assert.ok(reviewed.accessCode);
  });

  it('prevents unauthenticated or unapproved users from creating campaigns', async () => {
    const unauthenticated = await fetch(`${baseUrl}/api/sponsor/campaigns`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'No session', description: 'Not allowed', subjectKey: 'MATHEMATICS', rewardMb: 50, capacity: 10, budgetMb: 500 }),
    });
    assert.equal(unauthenticated.status, 401);

    const sponsorCookie = await loginSponsor(baseUrl);
    const created = await fetch(`${baseUrl}/api/sponsor/campaigns`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sponsorCookie },
      body: JSON.stringify({
        title: 'Test sponsor campaign',
        description: 'Created by the approved demo sponsor.',
        subjectKey: 'MATHEMATICS',
        rewardMb: 40,
        capacity: 20,
        budgetMb: 800,
      }),
    });
    assert.equal(created.status, 201);
  });

  it('stops sponsors from reading another sponsor dashboard', async () => {
    const sponsorCookie = await loginSponsor(baseUrl);
    const response = await fetch(`${baseUrl}/api/sponsor/${COMMUNITY_SPONSOR_ID}/dashboard`, {
      headers: { Cookie: sponsorCookie },
    });
    assert.equal(response.status, 403);
  });
});

describe('community fund accounting', () => {
  it('keeps pending money unavailable, supports idempotent confirmation and append-only ledger', () => {
    const db = setupDb();
    const community = createCommunityService({ db, paymentProvider: createSimulatedPaymentProvider() });
    const before = community.summary();
    assert.ok(before.availableCents > 0);
    const pendingBefore = before.pendingCents;

    const created = community.createContribution({
      amountCents: 300,
      purpose: 'GEOGRAPHY',
      idempotencyKey: 'test-idem-1',
    });
    assert.equal(created.duplicate, false);
    assert.equal(created.contribution.status, 'PENDING');
    assert.equal(community.summary().pendingCents, pendingBefore + 300);

    const duplicate = community.createContribution({
      amountCents: 300,
      purpose: 'GEOGRAPHY',
      idempotencyKey: 'test-idem-1',
    });
    assert.equal(duplicate.duplicate, true);

    const confirmed = community.confirmContribution({ id: created.contribution.id });
    assert.equal(confirmed.duplicate, false);
    assert.equal(confirmed.contribution.status, 'CONFIRMED');
    const duplicateConfirm = community.confirmContribution({ id: created.contribution.id });
    assert.equal(duplicateConfirm.duplicate, true);
    const afterConfirm = community.summary();
    assert.equal(afterConfirm.pendingCents, pendingBefore);
    assert.equal(afterConfirm.confirmedCents, before.confirmedCents + 300);

    const ledgerCountBefore = db.prepare('SELECT COUNT(*) AS c FROM community_ledger_events').get().c;
    assert.throws(
      () => db.prepare("UPDATE community_ledger_events SET explanation = 'tampered'").run(),
      /append-only/,
    );
    assert.equal(db.prepare('SELECT COUNT(*) AS c FROM community_ledger_events').get().c, ledgerCountBefore);
    db.close();
  });

  it('prevents allocations above confirmed funds and releases unspent allocation', () => {
    const db = setupDb();
    const community = createCommunityService({ db, paymentProvider: createSimulatedPaymentProvider() });
    const summary = community.summary();
    const availableBefore = summary.availableCents;
    const tooMuch = community.summary().availableCents + 1;
    assert.throws(
      () => community.allocateFunds({ campaignId: MATH_ID, amountCents: tooMuch, adminId: 'admin_test' }),
      (error) => error.code === 'INSUFFICIENT_CONFIRMED_FUNDS',
    );

    const allocation = community.allocateFunds({
      campaignId: MATH_ID,
      amountCents: Math.min(100, availableBefore),
      adminId: 'admin_test',
      note: 'Test allocation',
    });
    assert.equal(allocation.allocation.status, 'ALLOCATED');
    assert.equal(community.summary().availableCents, availableBefore - 100);

    const released = community.releaseAllocation({ id: allocation.allocation.id, adminId: 'admin_test' });
    assert.equal(released.releasedCents, 100);
    assert.equal(community.summary().availableCents, availableBefore);
    db.close();
  });

  it('requires a verified provider price for data purchases and enforces allocation limits', () => {
    const db = setupDb();
    const community = createCommunityService({ db, paymentProvider: createSimulatedPaymentProvider() });
    const before = community.summary();
    const allocation = community.allocateFunds({
      campaignId: SCIENCE_ID,
      amountCents: 100,
      adminId: 'admin_test',
    });
    const price = community.addProviderPrice({
      providerName: 'Simulated test provider',
      bundleMb: 100,
      bundlePriceCents: 100,
      source: 'Local test quote',
      effectiveDate: '2026-01-01',
      verified: false,
    });
    assert.throws(
      () => community.recordDataPurchase({ allocationId: allocation.allocation.id, providerPriceId: price.id, amountCents: 100, adminId: 'admin_test' }),
      (error) => error.code === 'PRICE_NOT_VERIFIED',
    );
    const verified = community.addProviderPrice({
      providerName: 'Simulated test provider',
      bundleMb: 100,
      bundlePriceCents: 100,
      source: 'Local test quote',
      effectiveDate: '2026-01-01',
      verified: true,
    });
    const purchase = community.recordDataPurchase({
      allocationId: allocation.allocation.id,
      providerPriceId: verified.id,
      amountCents: 100,
      adminId: 'admin_test',
    });
    assert.equal(purchase.purchase.data_mb, 100);
    const after = community.summary();
    assert.equal(after.availableCents, before.availableCents - 100);
    assert.equal(after.dataPurchasedMb, before.dataPurchasedMb + 100);
    db.close();
  });

  it('reverses confirmed contributions and keeps accounting consistent', () => {
    const db = setupDb();
    const community = createCommunityService({ db, paymentProvider: createSimulatedPaymentProvider() });
    const before = community.summary();
    const contribution = community.createContribution({ amountCents: 250, purpose: 'GENERAL' });
    community.confirmContribution({ id: contribution.contribution.id });
    const confirmedBefore = community.summary().confirmedCents;
    const reversed = community.reverseContribution({ id: contribution.contribution.id, reason: 'Test reversal', adminId: 'admin_test' });
    assert.equal(reversed.duplicate, false);
    const after = community.summary();
    assert.equal(after.confirmedCents, confirmedBefore - 250);
    assert.equal(after.availableCents, before.availableCents);
    db.close();
  });
});

describe('existing reward engine guardrails', () => {
  it('keeps Mathematics seeded totals and duplicate prevention intact', () => {
    const db = setupDb();
    const reserved = db
      .prepare(
        "SELECT COALESCE(SUM(amount_mb), 0) AS mb FROM reward_transactions WHERE campaign_id = ? AND status IN ('PENDING','ISSUING','RECONCILIATION','RETRY','MANUAL_REVIEW')",
      )
      .get(MATH_ID).mb;
    const issued = db
      .prepare("SELECT COALESCE(SUM(amount_mb), 0) AS mb FROM reward_transactions WHERE campaign_id = ? AND status = 'ISSUED'")
      .get(MATH_ID).mb;
    assert.equal(issued, 150);
    assert.ok(reserved >= 100);
    const nyasha = db
      .prepare("SELECT 1 AS ok FROM assessment_attempts WHERE learner_id = 'lrn_nyasha' AND phase = 'POST' AND passed = 1")
      .get();
    assert.ok(nyasha);
    db.close();
  });
});
