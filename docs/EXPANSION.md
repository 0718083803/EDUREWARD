# EduReward expansion — implementation report

Scope: multi-subject campaigns, multilingual learning, corporate sponsor applications, community fund accounting and dashboards.

## What was implemented

### 1. Multi-subject campaigns
- Three Form 3 campaigns: Mathematics (linear equations), Combined Science (cells), Geography (weather and climate).
- Shared architecture: one `campaigns` table plus `campaign_localizations` and `lesson_localizations`.
- Subject-aware assessment generator in `server/content/questionBank.js` with subject pools in `server/content/scienceQuestions.js` and `server/content/geographyQuestions.js`.
- Existing Mathematics campaign, lesson, ledger and reward flows preserved.

### 2. Multilingual learning
- Supported languages: English (`en`), Shona (`sn`), Ndebele (`nd`).
- Structured dictionaries in `src/i18n/translations.ts`, `LanguageProvider`/`useI18n` in `src/hooks/useI18n.tsx`, selector in `src/components/LanguageSelector.tsx`.
- Localized campaign copy and lesson content stored in `campaign_localizations` and `lesson_localizations`.
- Assessment questions and feedback localized per language while preserving the same meaning and answer key.
- Learner language preference stored on the learner record and persisted client-side.
- Shona and Ndebele content is marked `DRAFT_REQUIRES_HUMAN_REVIEW`; English is marked `ENGLISH_DRAFT_REVIEW_PENDING`. Missing translations fall back to English and the UI shows a draft-review notice.

### 3. Corporate sponsorship
- Public form at `/become-a-sponsor`.
- Applications stored in `sponsor_applications` with status `SUBMITTED → UNDER_REVIEW → APPROVED | REJECTED`.
- Administrator review at `/admin` using a demo admin account.
- Approval provisions a sponsor account and returns a one-time access code.
- Approved sponsors sign in at `/sponsor` and can create campaigns.
- Sponsor isolation enforced server-side: sponsors can only read their own campaigns, transactions, ledger and reports.

### 4. Community fund
- Public page at `/community-fund` with a clearly labelled simulated contribution flow.
- Separate append-only ledger `community_ledger_events` with event types:
  `CONTRIBUTION_RECORDED`, `CONTRIBUTION_CONFIRMED`, `CONTRIBUTION_REVERSED`,
  `FUNDS_ALLOCATED`, `DATA_PURCHASE_CONFIRMED`, `ALLOCATION_RELEASED`.
- Idempotent contribution creation and confirmation.
- Pending contributions are never counted as available.
- Allocations cannot exceed confirmed funds; reversals respect existing allocations/spend.
- Configurable provider pricing in `provider_prices`; data purchases require a verified price.
- Public impact dashboard figures are derived from the community and reward ledgers.

### 5. Dashboards and navigation
- Learner navigation now includes Campaigns, My rewards, Downloads, Sponsor dashboard, Become a Sponsor, Community Fund, Admin and the language selector.
- Sponsor dashboard supports campaign creation and CSV report export.
- Funding source is visible as Corporate-funded, Community-funded or Mixed-funded.
- Administrator page supports application review, community allocations, provider-price recording and audit history.

## Migrations

Additive SQLite migrations in `server/database/schema.sql` plus `server/database/db.js`:

- New tables:
  - `campaign_localizations`
  - `lesson_localizations`
  - `sponsor_applications`
  - `admin_users`
  - `auth_sessions`
  - `admin_audit_log`
  - `community_contributions`
  - `community_ledger_events`
  - `community_allocations`
  - `provider_prices`
  - `community_data_purchases`
  - `schema_migrations`
- Additive columns on `sponsors`, `learners`, `campaigns` and `assessment_sessions`.
- Append-only triggers on `community_ledger_events`.
- Idempotent seed expansion in `server/database/seed.js` for new campaigns, translations, demo sponsor/admin accounts and demo community-fund data.

## Routes and screens

### Public learner
- `GET /` — multi-subject learner home with language selector.
- `GET /campaigns/:campaignId`
- `GET /campaigns/:campaignId/lesson`
- `GET /campaigns/:campaignId/pre|post|result`
- `GET /my-rewards`
- `GET /downloads`
- `GET /offline/:lessonId`

### New public pages
- `/become-a-sponsor`
- `/community-fund`
- `/admin`

### Sponsor
- `/sponsor`
- `/sponsor/new`

### API highlights
- `GET /api/campaigns?language=`
- `GET /api/campaigns/:id?learnerId=&language=`
- `POST /api/assessments/start` with `language`
- `GET /api/lessons/:lessonId/offline?language=`
- `POST /api/auth/sponsor/login`
- `POST /api/auth/admin/login`
- `POST /api/sponsor/campaigns`
- `GET /api/sponsor/:sponsorId/campaigns/:campaignId/report.csv`
- `POST /api/sponsor-applications`
- `GET /api/sponsor-applications/status`
- `GET /api/community/summary`
- `POST /api/community/contributions`
- `POST /api/community/contributions/:id/confirm`
- `POST /api/admin/applications/:id/review`
- `POST /api/admin/community/allocations`
- `POST /api/admin/provider-prices`
- `POST /api/admin/community/data-purchases`

## Tests

Current automated suite: **45/45 passing**.

New suites in `tests/expansion.test.js` cover:
- Three subjects present.
- Correct lesson and assessment pool per subject.
- Localized campaign copy, lesson content and assessment questions.
- Missing/draft translations do not expose answer keys.
- Sponsor application submission and admin approval.
- Unauthenticated or unapproved users cannot create campaigns.
- Sponsors cannot read another sponsor’s dashboard.
- Community fund pending vs confirmed funds.
- Duplicate payment callbacks do not duplicate contributions.
- Allocations cannot exceed confirmed funds.
- Allocation release and reversal accounting.
- Ledger append-only protection.
- Existing Mathematics reward guardrails.

## Simulated features

- Connectivity provider remains simulated.
- Community contributions and payments are simulated; no real money is collected.
- Sponsor applications are stored locally; organisations are not verified until an administrator approves them.
- Data purchase conversion requires a recorded verified provider price; without one, the UI shows that data equivalence is pending.

## Production startup

```bash
npm start
```

Production app and API: `http://localhost:4000`

New page URLs:
- `http://localhost:4000/become-a-sponsor`
- `http://localhost:4000/community-fund`
- `http://localhost:4000/admin`
- `http://localhost:4000/sponsor`
- `http://localhost:4000/sponsor/new`

## Existing Mathematics journey

The original Mathematics campaign, reward issuance, duplicate prevention, timeout-after-delivery reconciliation, sponsor dashboard and demo reset flows remain functional and are covered by the automated tests.
