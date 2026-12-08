import express from 'express';
import { AppError } from '../utils.js';

export function createCommunityRoutes({ community }) {
  const router = express.Router();

  router.get('/community/summary', (req, res) => {
    res.json({ summary: community.summary() });
  });

  router.post('/community/contributions', (req, res) => {
    const result = community.createContribution(req.body || {});
    res.status(201).json({
      contribution: result.contribution,
      duplicate: result.duplicate,
      payment: result.payment || {
        simulated: true,
        checkoutLabel: 'SIMULATED PAYMENT — no money is moved',
      },
      label: 'SIMULATED PAYMENT — demo flow only. No real money is transferred.',
    });
  });

  router.get('/community/contributions/:idOrReference', (req, res) => {
    res.json({ contribution: community.getContribution(req.params.idOrReference) });
  });

  router.post('/community/contributions/:id/confirm', (req, res) => {
    const result = community.confirmContribution({
      id: req.params.id,
      paymentRef: req.body?.paymentRef,
    });
    res.json({
      contribution: result.contribution,
      duplicate: result.duplicate,
      payment: result.payment,
      label: 'SIMULATED CONFIRMATION — no real money was received.',
    });
  });

  router.post('/community/contributions/:id/fail', (req, res) => {
    const result = community.failContribution({ id: req.params.id });
    res.json({
      contribution: result.contribution,
      label: 'Simulated failure recorded. No real payment was attempted.',
    });
  });

  router.post('/community/contributions/:id/reverse', (req, res) => {
    const auth = req.auth;
    if (!auth || auth.role !== 'admin') {
      throw new AppError(403, 'ADMIN_REQUIRED', 'Only administrators can reverse confirmed contributions.');
    }
    const result = community.reverseContribution({
      id: req.params.id,
      reason: req.body?.reason,
      adminId: auth.admin.id,
    });
    res.json({
      contribution: result.contribution,
      duplicate: result.duplicate,
      label: 'Simulated reversal recorded in the community ledger.',
    });
  });

  return router;
}
