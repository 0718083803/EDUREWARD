import express from 'express';
import { AppError, nowIso, uid } from '../utils.js';
import { resetDb } from '../database/db.js';

const randomPhone = () => `+26377${String(Math.floor(Math.random() * 10_000_000)).padStart(7, '0')}`;

export function createDemoRoutes({ db, rewards, learners, campaigns, auth }) {
  const router = express.Router();
  const requireDemoRole = (req) => auth.requireRole(req, ['sponsor', 'admin']);

  router.post('/reset', (req, res) => {
    requireDemoRole(req);
    resetDb(db);
    res.json({
      reset: true,
      message: 'Demonstration data restored. All simulated learners, transactions and ledger events were reseeded.',
      campaigns: campaigns.list(),
    });
  });

  /**
   * One-click TIMEOUT AFTER DELIVERY demonstration.
   * Creates a genuinely eligible learner, then sends one reward request while the
   * provider is forced into "delivered but acknowledgement lost" mode.
   */
  router.post('/timeout-after-delivery', (req, res) => {
    requireDemoRole(req);
    const campaign = db
      .prepare("SELECT * FROM campaigns WHERE status = 'ACTIVE' ORDER BY created_at LIMIT 1")
      .get();
    if (!campaign) throw new AppError(409, 'NO_CAMPAIGN', 'No active campaign is available.');
    const lesson = db.prepare('SELECT id FROM lessons WHERE campaign_id = ?').get(campaign.id);
    if (!lesson) throw new AppError(409, 'NO_LESSON', 'The campaign has no lesson configured.');

    let learnerId = null;
    for (let attempt = 0; attempt < 5 && !learnerId; attempt += 1) {
      const candidate = uid('lrn');
      try {
        db.prepare(
          'INSERT INTO learners (id, name, phone, verification, created_at) VALUES (?, ?, ?, ?, ?)',
        ).run(candidate, 'Reconciliation Demo Learner', randomPhone(), 'SIMULATED', nowIso());
        learnerId = candidate;
      } catch (error) {
        if (!String(error.message).includes('UNIQUE')) throw error;
      }
    }
    if (!learnerId) throw new AppError(500, 'DEMO_LEARNER_FAILED', 'Could not create a demo learner.');

    db.prepare(
      'INSERT OR IGNORE INTO lesson_completions (learner_id, lesson_id, campaign_id, completed_at) VALUES (?, ?, ?, ?)',
    ).run(learnerId, lesson.id, campaign.id, nowIso());

    const sessionId = uid('ses');
    db.prepare(
      'INSERT INTO assessment_sessions (id, learner_id, campaign_id, phase, questions, used, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)',
    ).run(sessionId, learnerId, campaign.id, 'POST', '[]', nowIso());
    db.prepare(
      `INSERT INTO assessment_attempts
        (id, session_id, learner_id, campaign_id, phase, score, total, percentage, passed, answers, created_at)
       VALUES (?, ?, ?, ?, 'POST', ?, ?, 100, 1, '{}', ?)`,
    ).run(uid('att'), sessionId, learnerId, campaign.id, campaign.post_question_count, campaign.post_question_count, nowIso());

    const claim = rewards.claim({ learnerId, campaignId: campaign.id, modeOverride: 'TIMEOUT_AFTER' });

    res.json({
      simulation: true,
      learner: learners.getById(learnerId),
      transaction: claim.transaction,
      steps: [
        'Eligible learner created (passing post-assessment stored server-side).',
        'Budget reserved and one reward request sent to the simulated provider.',
        'Provider delivered the bundle but the acknowledgement timed out.',
        'Transaction entered RECONCILIATION with budget retained.',
        'Automatic reconciliation will query the provider and confirm delivery without re-sending.',
      ],
    });
  });

  router.post('/sweep-expired', (req, res) => {
    requireDemoRole(req);
    const count = rewards.sweepExpired();
    res.json({ expired: count, message: `${count} overdue transaction(s) expired and their reservations released.` });
  });

  return router;
}
