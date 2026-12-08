import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createDb } from '../server/database/db.js';
import { createApp } from '../server/app.js';

const MATH_ID = 'cmp_form3_maths_demo';
const DEMO_SPONSOR_ID = 'spn_zimconnect_demo';
const COMMUNITY_SPONSOR_ID = 'spn_community_fund_demo';
const DEMO_ADMIN = { email: 'admin@edureward.demo', accessCode: 'admin-demo' };

const previousEnv = {
  demo: process.env.EDUREWARD_PRESENTATION_DEMO,
  nodeEnv: process.env.NODE_ENV,
};

function restoreEnv() {
  if (previousEnv.demo === undefined) delete process.env.EDUREWARD_PRESENTATION_DEMO;
  else process.env.EDUREWARD_PRESENTATION_DEMO = previousEnv.demo;
  if (previousEnv.nodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = previousEnv.nodeEnv;
}

async function start({ demo = true } = {}) {
  if (demo) process.env.EDUREWARD_PRESENTATION_DEMO = '1';
  else delete process.env.EDUREWARD_PRESENTATION_DEMO;
  process.env.NODE_ENV = 'test';
  const db = createDb(':memory:');
  const { app } = createApp({ db });
  const server = await new Promise((resolve) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });
  return {
    db,
    server,
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    close: async () => {
      await new Promise((resolve) => server.close(resolve));
      db.close();
    },
  };
}

async function cookieFrom(response) {
  return (response.headers.get('set-cookie') || '').split(';')[0];
}

async function postJson(url, body, cookie = null) {
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: JSON.stringify(body),
  });
}

async function loginAdmin(baseUrl) {
  const response = await postJson(`${baseUrl}/api/auth/admin/login`, DEMO_ADMIN);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.demoMode, true);
  return cookieFrom(response);
}

async function switchRole(baseUrl, cookie, role) {
  const response = await postJson(`${baseUrl}/api/auth/demo/switch`, { role }, cookie);
  assert.equal(response.status, 200);
  return { body: await response.json(), cookie: await cookieFrom(response) };
}

async function me(baseUrl, cookie) {
  const response = await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: cookie } });
  assert.equal(response.status, 200);
  return response.json();
}

let active = null;
afterEach(async () => {
  if (active) await active.close();
  active = null;
  restoreEnv();
});

describe('presentation demo mode', () => {
  it('designated admin can switch between learner, sponsor and admin sessions', async () => {
    active = await start();
    const { baseUrl } = active;
    const adminCookie = await loginAdmin(baseUrl);
    assert.equal((await me(baseUrl, adminCookie)).demoMode, true);

    const learner = await switchRole(baseUrl, adminCookie, 'learner');
    assert.equal(learner.body.role, 'learner');
    assert.equal(learner.body.demoMode, true);
    const learnerMe = await me(baseUrl, learner.cookie);
    assert.equal(learnerMe.role, 'learner');
    assert.equal(learnerMe.demoMode, true);
    assert.equal(learnerMe.learner.id, 'lrn_nyasha');

    const sponsor = await switchRole(baseUrl, learner.cookie, 'sponsor');
    assert.equal(sponsor.body.role, 'sponsor');
    const sponsorMe = await me(baseUrl, sponsor.cookie);
    assert.equal(sponsorMe.role, 'sponsor');
    assert.equal(sponsorMe.sponsor.id, DEMO_SPONSOR_ID);

    const admin = await switchRole(baseUrl, sponsor.cookie, 'admin');
    assert.equal(admin.body.role, 'admin');
    assert.equal((await me(baseUrl, admin.cookie)).role, 'admin');
  });

  it('demo sessions can exercise learner, sponsor, community and admin workflows', async () => {
    active = await start();
    const { baseUrl } = active;
    const adminCookie = await loginAdmin(baseUrl);
    const learnerCookie = (await switchRole(baseUrl, adminCookie, 'learner')).cookie;

    const campaign = await fetch(`${baseUrl}/api/campaigns/${MATH_ID}?learnerId=lrn_nyasha`, {
      headers: { Cookie: learnerCookie },
    });
    assert.equal(campaign.status, 200);
    const rewards = await fetch(`${baseUrl}/api/learners/lrn_nyasha/rewards`, { headers: { Cookie: learnerCookie } });
    assert.equal(rewards.status, 200);

    const sponsorCookie = (await switchRole(baseUrl, learnerCookie, 'sponsor')).cookie;
    const dashboard = await fetch(`${baseUrl}/api/sponsor/${DEMO_SPONSOR_ID}/dashboard`, {
      headers: { Cookie: sponsorCookie },
    });
    assert.equal(dashboard.status, 200);
    const report = await fetch(`${baseUrl}/api/sponsor/${DEMO_SPONSOR_ID}/campaigns/${MATH_ID}/report.csv`, {
      headers: { Cookie: sponsorCookie },
    });
    assert.equal(report.status, 200);
    assert.match(report.headers.get('content-type') || '', /text\/csv/);

    const createdCampaign = await postJson(
      `${baseUrl}/api/sponsor/campaigns`,
      {
        title: 'Presentation demo campaign',
        description: 'Created by the designated presentation demo account.',
        subjectKey: 'MATHEMATICS',
        rewardMb: 40,
        capacity: 20,
        budgetMb: 800,
      },
      sponsorCookie,
    );
    assert.equal(createdCampaign.status, 201);

    const contribution = await postJson(`${baseUrl}/api/community/contributions`, {
      amountCents: 500,
      contributorName: 'Presentation demo',
      purpose: 'GENERAL',
    });
    assert.equal(contribution.status, 201);
    const contributionBody = await contribution.json();
    const confirmed = await postJson(
      `${baseUrl}/api/community/contributions/${contributionBody.contribution.id}/confirm`,
      {},
    );
    assert.equal(confirmed.status, 200);

    const adminCookie2 = (await switchRole(baseUrl, sponsorCookie, 'admin')).cookie;
    const overview = await fetch(`${baseUrl}/api/admin/overview`, { headers: { Cookie: adminCookie2 } });
    assert.equal(overview.status, 200);
    const allocation = await postJson(
      `${baseUrl}/api/admin/community/allocations`,
      { campaignId: MATH_ID, amountCents: 100, note: 'Presentation demo allocation' },
      adminCookie2,
    );
    assert.equal(allocation.status, 201);
    const allocationBody = await allocation.json();

    const price = await postJson(
      `${baseUrl}/api/admin/provider-prices`,
      {
        providerName: 'Presentation simulated provider',
        bundleMb: 100,
        bundlePriceCents: 100,
        source: 'Presentation demo record',
        effectiveDate: new Date().toISOString().slice(0, 10),
        verified: true,
      },
      adminCookie2,
    );
    assert.equal(price.status, 201);
    const priceBody = await price.json();

    const purchase = await postJson(
      `${baseUrl}/api/admin/community/data-purchases`,
      {
        allocationId: allocationBody.allocation.id,
        providerPriceId: priceBody.price.id,
        amountCents: 100,
        idempotencyKey: 'presentation-purchase-test',
      },
      adminCookie2,
    );
    assert.equal(purchase.status, 201);
    const purchaseBody = await purchase.json();
    assert.equal(purchaseBody.purchase.data_mb, 100);

    const replay = await postJson(
      `${baseUrl}/api/admin/community/data-purchases`,
      {
        allocationId: allocationBody.allocation.id,
        providerPriceId: priceBody.price.id,
        amountCents: 100,
        idempotencyKey: 'presentation-purchase-test',
      },
      adminCookie2,
    );
    assert.equal(replay.status, 200);
    assert.equal((await replay.json()).duplicate, true);

    const audit = await fetch(`${baseUrl}/api/admin/audit`, { headers: { Cookie: adminCookie2 } });
    assert.equal(audit.status, 200);
    assert.ok((await audit.json()).audit.length >= 2);
  });

  it('ordinary accounts and unauthenticated requests cannot use demo privileges', async () => {
    active = await start();
    const { baseUrl } = active;

    const unauthSwitch = await postJson(`${baseUrl}/api/auth/demo/switch`, { role: 'admin' });
    assert.equal(unauthSwitch.status, 401);
    const unauthAdmin = await fetch(`${baseUrl}/api/admin/overview`);
    assert.equal(unauthAdmin.status, 401);

    const learnerLogin = await postJson(`${baseUrl}/api/learners/login`, {
      name: 'Ordinary Learner',
      phone: '+263771119999',
    });
    assert.equal(learnerLogin.status, 200);
    const learnerCookie = await cookieFrom(learnerLogin);
    assert.equal((await me(baseUrl, learnerCookie)).demoMode, false);

    const deniedSwitch = await postJson(`${baseUrl}/api/auth/demo/switch`, { role: 'admin' }, learnerCookie);
    assert.equal(deniedSwitch.status, 403);
    const deniedAdmin = await fetch(`${baseUrl}/api/admin/overview`, { headers: { Cookie: learnerCookie } });
    assert.equal(deniedAdmin.status, 403);

    const sponsorLogin = await postJson(`${baseUrl}/api/auth/sponsor/login`, {
      email: 'partnerships@example.org',
      accessCode: 'sponsor-demo',
    });
    assert.equal(sponsorLogin.status, 200);
    const sponsorCookie = await cookieFrom(sponsorLogin);
    const otherSponsorDashboard = await fetch(`${baseUrl}/api/sponsor/${COMMUNITY_SPONSOR_ID}/dashboard`, {
      headers: { Cookie: sponsorCookie },
    });
    assert.equal(otherSponsorDashboard.status, 403);
  });

  it('is disabled unless explicitly enabled outside production', async () => {
    active = await start({ demo: false });
    const { baseUrl } = active;
    const login = await postJson(`${baseUrl}/api/auth/admin/login`, DEMO_ADMIN);
    assert.equal(login.status, 200);
    assert.equal((await login.json()).demoMode, false);
    const cookie = await cookieFrom(login);
    const denied = await postJson(`${baseUrl}/api/auth/demo/switch`, { role: 'learner' }, cookie);
    assert.equal(denied.status, 403);
    assert.equal((await denied.json()).error.code, 'DEMO_MODE_DISABLED');
  });

  it('demo reset reseeds data and keeps the presenter signed in', async () => {
    active = await start();
    const { baseUrl } = active;
    const adminCookie = await loginAdmin(baseUrl);
    const learnerCookie = (await switchRole(baseUrl, adminCookie, 'learner')).cookie;

    const reset = await postJson(`${baseUrl}/api/demo/reset`, {}, learnerCookie);
    assert.equal(reset.status, 200);
    const resetBody = await reset.json();
    assert.equal(resetBody.demoMode, true);
    assert.equal(resetBody.role, 'learner');
    const nextCookie = await cookieFrom(reset);
    const nextMe = await me(baseUrl, nextCookie);
    assert.equal(nextMe.role, 'learner');
    assert.equal(nextMe.demoMode, true);

    const oldSession = await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: learnerCookie } });
    assert.equal((await oldSession.json()).authenticated, false);
  });
});
