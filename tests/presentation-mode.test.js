/**
 * Presentation demo mode tests.
 * Verifies the env gate, the designated-account restriction, session rotation,
 * role round-trips and that ordinary sessions are unaffected.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDb } from '../server/database/db.js';
import { createAuthService } from '../server/services/authService.js';

const DEMO_LEARNER = 'lrn_nyasha';
const ORDINARY_LEARNER = 'lrn_tadiwa';
const DEMO_SPONSOR = 'spn_zimconnect_demo';

function withEnv(presentation, nodeEnv, fn) {
  const prevP = process.env.EDUREWARD_PRESENTATION_DEMO;
  const prevN = process.env.NODE_ENV;
  if (presentation === undefined) delete process.env.EDUREWARD_PRESENTATION_DEMO;
  else process.env.EDUREWARD_PRESENTATION_DEMO = presentation;
  if (nodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = nodeEnv;
  try {
    return fn();
  } finally {
    if (prevP === undefined) delete process.env.EDUREWARD_PRESENTATION_DEMO;
    else process.env.EDUREWARD_PRESENTATION_DEMO = prevP;
    if (prevN === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevN;
  }
}

const reqWith = (token) => ({ headers: { cookie: `edu_sid=${token}` } });

test('demo learner session can switch to sponsor, admin and back, rotating the session', () => {
  withEnv('1', 'test', () => {
    const db = createDb(':memory:');
    const auth = createAuthService(db);
    const start = auth.createSession({ role: 'learner', learnerId: DEMO_LEARNER, demoMode: true });
    const startReq = reqWith(start.token);
    assert.equal(auth.resolve(startReq).demoMode, true, 'demo learner session flagged');

    const asSponsor = auth.switchDemoRole(startReq, 'sponsor');
    assert.equal(asSponsor.role, 'sponsor');
    assert.equal(asSponsor.demoMode, true);
    assert.equal(auth.resolve(startReq), null, 'old session invalidated after switch');
    const sponsorSession = auth.resolve(reqWith(asSponsor.token));
    assert.equal(sponsorSession.role, 'sponsor');
    assert.equal(sponsorSession.sponsor.id, DEMO_SPONSOR, 'switches to the seeded demo sponsor only');
    assert.equal(sponsorSession.demoMode, true);

    const asAdmin = auth.switchDemoRole(reqWith(asSponsor.token), 'admin');
    assert.equal(asAdmin.role, 'admin');
    assert.equal(auth.resolve(reqWith(asAdmin.token)).admin.id, 'adm_demo');

    const backToLearner = auth.switchDemoRole(reqWith(asAdmin.token), 'learner');
    assert.equal(backToLearner.role, 'learner');
    assert.equal(auth.resolve(reqWith(backToLearner.token)).learner.id, DEMO_LEARNER);
    db.close();
  });
});

test('ordinary learner session cannot switch roles', () => {
  withEnv('1', 'test', () => {
    const db = createDb(':memory:');
    const auth = createAuthService(db);
    const ordinary = auth.createSession({ role: 'learner', learnerId: ORDINARY_LEARNER });
    assert.throws(
      () => auth.switchDemoRole(reqWith(ordinary.token), 'admin'),
      (error) => error.code === 'DEMO_SWITCH_DENIED',
      'ordinary learner must be refused',
    );
    db.close();
  });
});

test('switch is refused when presentation mode is not enabled', () => {
  withEnv(undefined, 'test', () => {
    const db = createDb(':memory:');
    const auth = createAuthService(db);
    const demo = auth.createSession({ role: 'learner', learnerId: DEMO_LEARNER, demoMode: true });
    assert.throws(
      () => auth.switchDemoRole(reqWith(demo.token), 'sponsor'),
      (error) => error.code === 'DEMO_MODE_DISABLED',
    );
    db.close();
  });
});

test('switch is refused when NODE_ENV is production, even with the env flag', () => {
  withEnv('1', 'production', () => {
    const db = createDb(':memory:');
    const auth = createAuthService(db);
    const demo = auth.createSession({ role: 'learner', learnerId: DEMO_LEARNER, demoMode: true });
    assert.throws(
      () => auth.switchDemoRole(reqWith(demo.token), 'sponsor'),
      (error) => error.code === 'DEMO_MODE_DISABLED',
      'production must never expose the presentation switcher',
    );
    db.close();
  });
});

test('invalid target role is rejected', () => {
  withEnv('1', 'test', () => {
    const db = createDb(':memory:');
    const auth = createAuthService(db);
    const demo = auth.createSession({ role: 'learner', learnerId: DEMO_LEARNER, demoMode: true });
    assert.throws(
      () => auth.switchDemoRole(reqWith(demo.token), 'superuser'),
      (error) => error.code === 'DEMO_ROLE_INVALID',
    );
    db.close();
  });
});

test('switching does not affect other live sessions', () => {
  withEnv('1', 'test', () => {
    const db = createDb(':memory:');
    const auth = createAuthService(db);
    const demo = auth.createSession({ role: 'learner', learnerId: DEMO_LEARNER, demoMode: true });
    const ordinary = auth.createSession({ role: 'learner', learnerId: ORDINARY_LEARNER });
    auth.switchDemoRole(reqWith(demo.token), 'admin');
    const stillThere = auth.resolve(reqWith(ordinary.token));
    assert.equal(stillThere.role, 'learner');
    assert.equal(stillThere.learner.id, ORDINARY_LEARNER);
    assert.equal(stillThere.demoMode, false, 'ordinary session never inherits demo privileges');
    db.close();
  });
});

test('designated admin login carries the demo flag only when enabled', () => {
  withEnv('1', 'test', () => {
    const db = createDb(':memory:');
    const auth = createAuthService(db);
    const login = auth.loginAdmin({ email: 'admin@edureward.demo', accessCode: 'admin-demo' });
    assert.equal(login.demoMode, true);
    assert.equal(auth.resolve(reqWith(login.token)).demoMode, true);
    db.close();
  });
  withEnv('1', 'production', () => {
    const db = createDb(':memory:');
    const auth = createAuthService(db);
    const login = auth.loginAdmin({ email: 'admin@edureward.demo', accessCode: 'admin-demo' });
    assert.equal(login.demoMode, false, 'production admin login is never a demo session');
    db.close();
  });
});

test('designated sponsor login carries the demo flag when enabled', () => {
  withEnv('1', 'test', () => {
    const db = createDb(':memory:');
    const auth = createAuthService(db);
    const login = auth.loginSponsor({ email: 'partnerships@example.org', accessCode: 'sponsor-demo' });
    assert.equal(login.demoMode, true);
    assert.equal(auth.resolve(reqWith(login.token)).sponsor.id, DEMO_SPONSOR);
    db.close();
  });
});
