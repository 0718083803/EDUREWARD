import express from 'express';

export function createSponsorApplicationRoutes({ sponsorApplications }) {
  const router = express.Router();

  router.post('/sponsor-applications', (req, res) => {
    const { application } = sponsorApplications.submit(req.body || {});
    res.status(201).json({
      application,
      note:
        'Application received. This prototype stores the application locally and does not verify an organisation until an administrator approves it.',
    });
  });

  router.get('/sponsor-applications/status', (req, res) => {
    const { reference, email } = req.query || {};
    const result = sponsorApplications.statusLookup({ reference, email });
    res.json(result);
  });

  return router;
}
