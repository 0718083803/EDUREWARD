import { createApp } from './app.js';

const port = Number(process.env.PORT || 4000);
const { app, services } = createApp();

const server = app.listen(port, () => {
  console.log(`[edureward] API listening on http://localhost:${port}`);
  console.log('[edureward] Connectivity provider: SIMULATED (no real telco network contacted)');
  console.log(`[edureward] Reward engine: maxAttempts=${services.rewards.config.maxAttempts}, expiry=${Math.round(services.rewards.config.expiryMs / 60000)}min, dailyLimit=${services.rewards.config.dailyLimit}`);
});

// Startup recovery: auto-reconcile timers die with the process, so transactions
// left in RECONCILIATION/RETRY by a crash are resolved against the provider here.
// The provider is queried, never re-sent (idempotency keys are reused).
try {
  const recovered = services.rewards.recoverUnresolved();
  if (recovered.total > 0) {
    console.log(
      `[edureward] startup recovery: ${recovered.confirmed} confirmed, ${recovered.rejected} rejected, ${recovered.unresolved} still unresolved (of ${recovered.total})`,
    );
  }
} catch (error) {
  console.error('[edureward] startup recovery failed:', error.message);
}

// Expiry sweep: releases reservations only for genuinely overdue transactions.
const sweepTimer = setInterval(() => {
  try {
    const count = services.rewards.sweepExpired();
    if (count > 0) console.log(`[edureward] expired ${count} overdue reward transaction(s)`);
  } catch (error) {
    console.error('[edureward] expiry sweep error:', error.message);
  }
}, 60_000);
sweepTimer.unref();

const shutdown = () => {
  clearInterval(sweepTimer);
  server.close(() => process.exit(0));
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
