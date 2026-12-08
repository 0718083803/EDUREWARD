# EduReward

**Learn. Prove. Unlock.**

EduReward connects educational sponsors with learners by converting **verified learning outcomes** into **sponsored connectivity rewards**. Sponsors fund campaigns; learners complete a lesson and pass a server-scored post-assessment; the reward engine reserves budget, issues a data reward through a provider abstraction, and records every financial movement in an append-only ledger. The three seeded campaigns cover Mathematics, Combined Science and Geography with Zimbabwean contexts; curriculum alignment is topic-level and labelled as a proposed supplementary activity pending teacher review, with no ZIMSEC syllabus code claimed.

> **Prototype disclosure:** This is a hackathon prototype by **Byte Squad**. The connectivity provider is a local **simulation** — there is no real telco, MNO or bundle API connected. All seeded learners and most transaction history are fictional demonstration data and are labelled as such in the UI. No real money or data is transferred.

---

## 1. Quick start

**Requirements:** Node.js **24+** (developed and tested on Node **26.14.0**). SQLite is built into Node (`node:sqlite`), so there is no database server to install.

```bash
npm install
npm run dev
```

- Web app (Vite): **http://localhost:5173**
- API (Express): **http://localhost:4000** (proxied through `/api`)
- Sponsor dashboard: **http://localhost:5173/sponsor**

For a production-style single-server run:

```bash
npm run build
npm start
# app + API on http://localhost:4000
```

`npm start` serves the built `dist/` frontend and the API from the same Express server.

### Demo access

| Role | How to enter |
| --- | --- |
| Learner | Choose a campaign → sign in with any name and a mobile number. No password or OTP is used. |
| Seeded learner (fastest demo) | On the sign-in card click **“Use seeded demo learner (already passed)”** → Nyasha Mupfumi is already eligible and has not claimed a reward. |
| Sponsor | Open `/sponsor` directly. The demo sponsor dashboard has no authentication in this prototype. |

There are no real credentials or external secrets required.

### Reset demonstration data

- **In the UI:** Sponsor dashboard → **Reset demo**.
- **From the CLI:** `npm run seed:reset`

This rebuilds all tables and reseeds the campaign, learners, provider records, reward transactions and ledger. It is destructive to demo data only.

---

## 2. Five-minute demonstration script

1. **Open the learner portal** at `/`. Point out the seeded campaign, 50 MB reward, 200-learner capacity and 10 GB allocation.
2. **Show the fast eligible path:** sign in with the seeded demo learner; open the campaign. The learner is already eligible.
3. **Claim the reward.** Show the transaction move through **Pending → Issuing → Issued**, and the budget move from available → reserved → issued.
4. **Click “Try claiming again.”** The duplicate is rejected; the existing transaction is returned and no second reward is created.
5. **Open `/sponsor`.** Show available/reserved/issued/released budget, capacity, successful learners, rewards issued, pending/reconciliation, failed/expired, transactions, the append-only ledger, and the simulated provider’s own record table.
6. **Run the one-click “Run reconciliation demonstration.”** The provider is forced into *timeout after delivery* for that request:
   - the provider records the bundle as **PROCESSED**,
   - the app receives a timeout and enters **RECONCILIATION** with budget retained,
   - automatic reconciliation queries the provider record,
   - the transaction becomes **ISSUED** without re-sending the reward,
   - the ledger shows RESERVE → ISSUE_ATTEMPT → DELIVERY_CONFIRMED.
7. **Optionally switch provider modes** in the failure-injection panel (no restart/source edit) and show that the selected mode applies to new reward requests.
8. **Optional reset:** Sponsor → Reset demo restores the initial demonstration state.

If time allows, complete the full learner journey: lesson → pre-check → post-assessment (pass mark 60%) → automatic reward claim → result → my rewards timeline. Automated browser testing covers this path.

---

## 3. Architecture

```
EduReward/
├─ src/                          React 18 + TypeScript + Vite + Tailwind
│  ├─ pages/                     LearnerHome, CampaignDetail, LessonPage,
│  │                            AssessmentPage, ResultPage, RewardsPage,
│  │                            SponsorDashboard
│  ├─ features/learner/          SignInCard
│  ├─ features/rewards/          RewardTimeline
│  ├─ features/sponsor/          FailureInjection
│  ├─ components/                Navbar, Footer, UI primitives
│  ├─ hooks/                     Learner context, polling
│  ├─ services/api.ts            Typed API client
│  ├─ utils/                     Status metadata, formatting
│  └─ types/                     Shared frontend types
├─ server/
│  ├─ database/
│  │  ├─ schema.sql              Tables, constraints, triggers
│  │  ├─ db.js                   SQLite open, schema init, reset
│  │  └─ seed.js                 Demo campaign/learner/ledger seed
│  ├─ services/
│  │  ├─ rewardService.js        Reward engine: eligibility, reservation,
│  │  │                          issuance, reconciliation, retry, expiry
│  │  ├─ ledgerService.js        Append-only ledger + financial totals
│  │  ├─ assessmentService.js    Server-side generation/scoring
│  │  ├─ questionBank.js         Parameterised linear-equation questions
│  │  ├─ campaignService.js      Campaign summaries, progress, sponsor rows
│  │  └─ learnerService.js       Demo learner identity
│  ├─ providers/
│  │  └─ simulatedProvider.js    ConnectivityProvider abstraction + simulation
│  ├─ routes/                    Public, sponsor, demo endpoints
│  ├─ middleware/errors.js       Consistent JSON errors
│  ├─ app.js                     Express composition
│  └─ index.js                   Listener + expiry sweep
├─ tests/
│  ├─ engine-invariants.test.js  15 required reward-engine invariants
│  ├─ reward-engine.test.js      API-facing engine/assessment/ledger suites
│  └─ browser-smoke.mjs          Playwright full journey (mobile + sponsor)
├─ data/                         SQLite database (git-ignored)
├─ public/                       Static assets currently unused by Vite
└─ package.json
```

### Request flow

```
React learner UI
  → POST /api/assessments/start      (server generates parameterised questions)
  → POST /api/assessments/:id/submit (server scores answers, stores attempt)
  → server re-checks POST pass threshold
  → rewardService.claim()
       → BEGIN IMMEDIATE
       → duplicate + eligibility + daily limit + capacity + budget checks
       → INSERT reward_transactions (unique learner/campaign)
       → ledger RESERVE
       → COMMIT
       → provider.issueReward(idempotency key)
       → DELIVERY_CONFIRMED / RELEASE / RECONCILIATION
```

### Transaction lifecycle

```
ELIGIBLE → PENDING → ISSUING → ISSUED
                     ↘ RECONCILIATION → ISSUED        (provider confirms delivery)
                                      → RETRY → …      (confirmed non-delivery)
                                      → MANUAL_REVIEW   (retries exhausted)
                                      → EXPIRED         (processing window elapsed)
                     ↘ TERMINAL_FAILURE                (confirmed provider rejection)
```

A timeout **never** releases budget. A reservation is released only on confirmed terminal failure, expiry, or authorised manual review of non-delivery. Reconciliation keeps the reservation while the outcome is uncertain.

---

## 4. Implemented features

### Learner portal
- Responsive, mobile-first campaign browser.
- Three seeded lessons with Zimbabwean contexts: Mathematics (**linear equations** — maize harvests, market prices, transport), Combined Science (**cells and energy** — maize leaves, water safety, solar power) and Geography (**weather and climate** — rainfall, relief rainfall, rivers and drought). All lessons include objectives, explanations, worked examples and original SVG illustrations.
- Curriculum notes describe these as proposed supplementary activities with topic-level mapping only; no ZIMSEC syllabus code or official alignment is claimed and teacher review is marked pending.
- Pre-assessment (6 parameterised questions) used only to measure starting point.
- Post-assessment (10 parameterised questions), generated server-side from a 16-template Mathematics bank with shuffled options; science and geography use fixed 18- and 19-question pools.
- Server-side scoring and pass decision (60% threshold); answers never sent with the questions.
- One reward per learner/phone per campaign enforced by DB uniqueness.
- Automatic reward claim on a passing post-assessment; manual/duplicate claim path too.
- Reward status tracking with transaction timeline and provider reference.
- “My rewards” wallet view.
- Learning progress and attempt history.

### Reward engine and ledger
- Atomic budget reservation inside `BEGIN IMMEDIATE`.
- Capacity and budget checks repeated inside the transaction.
- Database triggers also reject inserts that would exceed campaign capacity or budget.
- Unique transaction ID and unique idempotency key.
- Duplicate claims return the existing transaction; no second logical transaction.
- Daily reward limit, assessment cooldown, attempt limits.
- Transaction states constrained by SQLite `CHECK`.
- Append-only ledger; database triggers reject `UPDATE`/`DELETE`.
- Ledger event types: `RESERVE`, `ISSUE_ATTEMPT`, `DELIVERY_CONFIRMED`, `RELEASE`, `MANUAL_REVIEW`.
- Financial totals calculated from ledger events, not from mutable counters.
- Expiry sweep for overdue processing; releases reservation exactly once.
- Automatic reconciliation after a simulated timeout (about 2.2 seconds) and manual reconciliation controls.
- Manual-review resolution: confirm delivery or confirm non-delivery and release.

### Provider abstraction
- `issueReward()` / `checkTransactionStatus()` contract designed for a future real telco adapter.
- Provider-side idempotency on the request key; the simulator keeps its own records.
- Four runtime-switchable modes: **Normal**, **Timeout before delivery**, **Timeout after delivery**, **Hard rejection**.
- Provider record table visible in the sponsor dashboard (“provider truth table”).
- Clear “SIMULATED” labels in navigation, dashboard, provider panel and footer.

### Sponsor dashboard
- Campaign, sponsor, budget and capacity overview.
- Learners enrolled, learners who passed the post-assessment, assessments completed.
- Rewards issued, pending, reconciliation/manual review, failed/expired.
- Available, reserved, issued and released budget, all derived from the ledger.
- Transaction table with learner names, statuses, attempts, provider refs and idempotency keys (no phone numbers).
- Transaction inspection with lifecycle actions: reconcile, retry, manual review.
- Append-only audit ledger with event-level detail.
- Cost-per-successful-learner panel: **monetary cost not configured** (provider pricing TBD); data volume is shown honestly.
- Seeded-data badge and one-click reset.

---

## 5. Simulated integrations and seed data

| Integration | Status |
| --- | --- |
| Connectivity/bundle provider | **Simulated** locally; no telco API or credentials. |
| OTP / phone ownership | **Not implemented.** Sign-in accepts a phone string; no code is sent. |
| Sponsor authentication | **Not implemented.** `/sponsor` is open for the demo. |
| Payments / monetary pricing | **Not implemented.** Campaign accounting is in MB; cost per learner is marked TBD. |
| AI tutoring/hints | **Not implemented**; left as a future integration point. |
| SMS/WhatsApp notifications | **Not implemented.** |

Seeded demonstration data:
- Sponsor: *Zimbabwe Connectivity Foundation (demo)* — fictional.
- Campaigns: Mathematics (linear equations), Combined Science (cells) and Geography (weather and climate), each with a 50 MB reward, capacity 200, pass mark 60% and a demo sponsor allocation. Curriculum status is proposed supplementary activity pending teacher review; no syllabus code is claimed.
- 9 fictional learners with mixed outcomes (issued, reconciliation, manual review, terminal failure, eligible-but-unclaimed, in-progress).
- Real generated assessment attempts and a consistent seeded ledger (17 events).
- Seeded eligible learner: **Nyasha Mupfumi**, `+263770000007`, or use the quick demo button.

The dashboard’s seeded figures are stored application data, not hardcoded UI values. Each campaign is marked `is_demo` and the UI displays “Seeded demonstration data.”

---

## 6. Tests

Run the backend/invariant suite:

```bash
npm test
```

**Result (verified on 8 December 2026): 55/55 tests passing.** The suite covers:

1. Successful reward issuance and exactly-once ledger events.
2. Failing the post-assessment → no reward.
3. Passing post-assessment → issuance; duplicate claim returns the same transaction.
4. Campaign budget exhaustion.
5. Campaign capacity exhaustion.
6. Timeout before delivery → reconciliation.
7. Timeout after delivery → confirmed delivery.
8. Reconciliation finding an already-delivered reward, without re-issue.
9. Retry reusing the same logical transaction and idempotency key.
10. Maximum retries → manual review with reservation retained.
11. Confirmed terminal failure releases reserved budget.
12. Expired transaction releases budget exactly once.
13. Unresolved reconciliation retains reserved budget.
14. Ledger totals matching transaction records across mixed outcomes.
15. Database-level append-only ledger protection.
16. Additional assessment eligibility variants and manual-review release.
17. Local/international phone normalisation preventing duplicate identities.
18. English/Shona/Ndebele coverage and Zimbabwean context in all three question pools.
19. Generated Mathematics question self-consistency and answer explanations.
20. Versioned `zimbabwe_education_pack_v1` migration: refreshes only seeded demo content, preserves learner progress, lesson completions and `ISSUED` reward transactions, keeps original Mathematics sections, and is idempotent on a second run.

Browser journey (requires a running production server and Chrome/Edge):

```powershell
# Terminal 1 — separate demo DB on port 4200
$env:PORT='4200'
$env:EDUREWARD_DB="$env:TEMP\caimex\edureward-e2e.db"
npm start

# Terminal 2
$env:E2E_BASE_URL='http://localhost:4200'
$env:E2E_DB_PATH="$env:TEMP\caimex\edureward-e2e.db"
npm run test:e2e
```

**Result:** passed. It exercises the mobile learner journey (sign-in → lesson → pre-assessment → 100% post-assessment → reward issued → duplicate claim rejected), then the desktop sponsor dashboard and the one-click timeout-after-delivery reconciliation demonstration, then the fast seeded-demo-learner claim and duplicate path. Screenshots are written to `%TEMP%\caimex` (or `E2E_ARTIFACTS`); copies of the final run are in [`docs/screenshots/`](docs/screenshots/). Set `CHROME_PATH` if Chrome is not at the default Windows path.

Zimbabwe content/layout verification runs against an isolated server and temp DB (`audit/zimbabwe-pack/verify.mjs`, port 4511 by default); evidence is written to `audit/zimbabwe-pack/results.json` with screenshots in `audit/zimbabwe-pack/screenshots/`. **Result (8 December 2026): 14/14 checks pass** — all three lessons show Zimbabwe sections and load their SVG illustrations, no horizontal overflow at 1440/390/320 px, Shona and Ndebele preferences persist, and draft-translation notices appear. See [`docs/ZIMBABWE_EDUCATION_PACK.md`](docs/ZIMBABWE_EDUCATION_PACK.md) for the full report.

**Fallback demo assets** (captured from the final browser run):
`docs/screenshots/home-mobile.png`, `lesson-mobile.png`, `reward-issued-mobile.png`, `demo-learner-mobile.png`, `sponsor-dashboard-desktop.png`, `reconciliation-demo-desktop.png`.

### Manual checks performed
- `npm run build` succeeds (Vite production build).
- `npm start` serves the SPA and API from port 4000.
- `GET /api/health`, campaign summary, learner login, assessment start/submit, claim, transaction, sponsor dashboard, provider mode and demo endpoints all return consistent data.
- Budget totals checked against ledger-derived values.
- Mobile layout checked at 390×844; desktop at 1440×1000.

---

## 7. Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | API/static server port. |
| `EDUREWARD_DB` | `data/edureward.db` | SQLite database file path. |
| `EDUREWARD_MAX_ATTEMPTS` | `3` | Maximum issuance/retry attempts. |
| `EDUREWARD_EXPIRY_MS` | `1800000` (30 min) | Processing window before expiry. |
| `EDUREWARD_DAILY_LIMIT` | `5` | Reward claims per learner per UTC day. |
| `EDUREWARD_AUTO_RECONCILE` | `true` | Set `false` to require manual reconciliation. |
| `E2E_BASE_URL` | `http://localhost:4200` | Browser-test target. |
| `E2E_DB_PATH` | — | SQLite path used by the browser test to read generated question keys. |
| `CHROME_PATH` | Windows Chrome path | Browser executable for the E2E script. |

---

## 8. Key API endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Health and engine configuration. |
| `GET` | `/api/campaigns` | Campaign summaries and live ledger-derived totals. |
| `GET` | `/api/campaigns/:id?learnerId=` | Campaign, lesson, learner progress. |
| `POST` | `/api/learners/login` | Demo learner identity. |
| `POST` | `/api/lessons/:id/complete` | Record lesson completion. |
| `POST` | `/api/assessments/start` | Generate a server-side assessment session. |
| `POST` | `/api/assessments/:sessionId/submit` | Score answers, decide eligibility. |
| `POST` | `/api/rewards/claim` | Idempotent reward claim. |
| `GET` | `/api/rewards/:id` | Transaction, events and provider record. |
| `POST` | `/api/rewards/:id/reconcile` | Query provider state without re-issuing. |
| `POST` | `/api/rewards/:id/retry` | Retry using the same idempotency key. |
| `POST` | `/api/rewards/:id/manual-review` | Confirm delivery or non-delivery. |
| `GET` | `/api/sponsor/:sponsorId/dashboard` | Sponsor metrics, transactions, ledger, provider log. |
| `PUT` | `/api/provider/mode` | Switch simulated provider mode at runtime. |
| `POST` | `/api/demo/timeout-after-delivery` | One-click flagship reconciliation demo. |
| `POST` | `/api/demo/reset` | Reset and reseed demonstration data. |

---

## 9. Deployment notes

This is a single-process Node application with a local SQLite file. It is suitable for a hackathon demo or a small pilot, not for horizontally scaled production without moving to a server database.

1. Use a Node host with a **persistent disk** (Render/Railway/Fly/VPS/VM). Serverless platforms with ephemeral filesystems are not suitable unless `EDUREWARD_DB` points to persistent storage.
2. Set `PORT` and `EDUREWARD_DB` (for example `/var/data/edureward.db`).
3. Build and run:
   ```bash
   npm ci
   npm run build
   npm start
   ```
4. Put HTTPS/reverse proxy in front. If exposing the demo publicly, restrict access to the sponsor route and demo/reset endpoints; they are intentionally open for the hackathon.

---

## 10. Privacy and known limitations

**Privacy measures implemented**
- Learner phone numbers are not selected or returned in sponsor transaction views; the dashboard shows only learner display names and status.
- Ledger/transaction views avoid phone numbers.
- Seeded identities are fictional.
- Assessment answers are generated and scored server-side; the browser cannot set a score.
- Only the minimum learner fields are stored (name, phone, verification label).

**Known limitations / honest disclosures**
- **No real telco integration.** Everything provider-related is a local simulation.
- **No OTP or phone-ownership verification.** The app calls the identity “demo” and does not claim a verified person. One reward is enforced per normalised phone number per campaign, not per human.
- **No learner session/auth token.** Learner actions carry a learner ID supplied by the client after demo sign-in. Eligibility and scoring are still server-side, but a production system must bind requests to authenticated sessions and add OTP/school verification.
- **Sponsor dashboard is unauthenticated** in the prototype; it is a demo login-less dashboard, not production access control.
- **Monetary pricing is TBD.** The business model and provider pricing are not configured. No wholesale prices, revenue shares or telco agreements are claimed.
- **Three demo subjects, partial localisation.** Mathematics, Combined Science and Geography campaigns exist; Shona and Ndebele lesson/question translations are unreviewed drafts marked `DRAFT_REQUIRES_HUMAN_REVIEW`, not professionally validated. School administration and additional country packs are out of scope for this phase.
- **SQLite single-process limits.** No horizontal scaling, and the in-process auto-reconciler needs manual reconciliation after a restart if it was interrupted.
- **Seeded/ledger data is demonstration data**, labelled in the UI. It is not a real sponsor or real learner history.
- **No AI tutor/hints, SMS, offline assessment submission or downloadable lessons.**
- **No production rate limiting, audit authorization or consent management.** Parent/guardian/school consent would be required for real deployment with minors.
- Browser bundle is ~197 KB gzipped; acceptable for the demo but could be code-split further for very low-end devices.
- The demonstration countdown/expiry window is intentionally short (30 minutes) for observability; adjust with `EDUREWARD_EXPIRY_MS`.

---

## 11. Product statement

> **Sponsors pay for outcomes, not downloads — and every reward is accounted for from campaign budget to delivery confirmation.**

EduReward is not another quiz app. Its core is the reward infrastructure connecting educational participation, server-verified assessment outcomes, budget reservation, sponsored connectivity, reconciliation, and an immutable financial audit trail.
