import express from 'express';
import { createApp } from '../server/app.js';

const delayMs = Number(process.env.OFFLINE_TEST_ASSET_DELAY_MS || 2500);
const { app: appCore } = createApp();
const app = express();
let abortNextVersionedAsset = false;

app.post('/__test/abort-next-versioned-asset', (req, res) => {
  abortNextVersionedAsset = true;
  res.json({ armed: true });
});

app.post('/__test/allow-versioned-assets', (req, res) => {
  abortNextVersionedAsset = false;
  res.json({ armed: false });
});

app.use((req, res, next) => {
  if (req.path.startsWith('/lesson-assets/')) {
    console.log(`[offline-test] asset ${req.query.edureward_version ? 'versioned' : 'plain'} armed=${abortNextVersionedAsset} ${req.originalUrl}`);
  }
  if (req.path.startsWith('/lesson-assets/') && req.query.edureward_version && abortNextVersionedAsset) {
    console.log('[offline-test] dropping asset connection');
    setTimeout(() => res.destroy(), 150);
    return;
  }
  if (req.path.startsWith('/lesson-assets/')) {
    setTimeout(next, delayMs);
    return;
  }
  next();
});
app.use(appCore);

const port = Number(process.env.PORT || 4400);
app.listen(port, () => {
  console.log(`[offline-test] listening on http://localhost:${port} with ${delayMs}ms lesson-asset delay`);
});
