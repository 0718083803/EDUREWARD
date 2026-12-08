import { nowIso, providerRef, sha256, uid } from '../utils.js';
import { CAMPAIGN_LIST } from '../content/curriculum.js';

export const SPONSOR_ID = 'spn_zimconnect_demo';
export const CAMPAIGN_ID = 'cmp_form3_maths_demo';
export const LESSON_ID = 'lsn_linear_equations';
export const DEMO_SPONSOR_CODE = 'demo-sponsor';

const iso = (minutesAgo = 0) => new Date(Date.now() - minutesAgo * 60_000).toISOString();

const insertLearner = (db, id, name, phone) => {
  db.prepare(
    'INSERT INTO learners (id, name, phone, verification, created_at) VALUES (?, ?, ?, ?, ?)',
  ).run(id, name, phone, 'SIMULATED', iso(4000));
};

const insertAttempt = (db, { learnerId, phase, score, total, passed, minutesAgo }) => {
  const sessionId = uid('ses');
  db.prepare(
    'INSERT INTO assessment_sessions (id, learner_id, campaign_id, phase, questions, used, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)',
  ).run(sessionId, learnerId, CAMPAIGN_ID, phase, '[]', iso(minutesAgo + 2));
  db.prepare(
    `INSERT INTO assessment_attempts
      (id, session_id, learner_id, campaign_id, phase, score, total, percentage, passed, answers, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    uid('att'),
    sessionId,
    learnerId,
    CAMPAIGN_ID,
    phase,
    score,
    total,
    (score / total) * 100,
    passed ? 1 : 0,
    '{}',
    iso(minutesAgo),
  );
};

const insertTransaction = (db, {
  id,
  learnerId,
  status,
  attemptCount,
  providerReference = null,
  lastError = null,
  minutesAgo,
  idempotencyKey = null,
}) => {
  const key = idempotencyKey || `idem_${id}`;
  db.prepare(
    `INSERT INTO reward_transactions
      (id, learner_id, campaign_id, amount_mb, status, provider_ref, idempotency_key, attempt_count, last_error, created_at, updated_at)
     VALUES (?, ?, ?, 50, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(id, learnerId, CAMPAIGN_ID, status, providerReference, key, attemptCount, lastError, iso(minutesAgo), iso(minutesAgo - 2));
  return key;
};

const ledger = (db, transactionId, type, note, minutesAgo, providerReference = null, amount = 50) => {
  db.prepare(
    `INSERT INTO ledger_events (id, transaction_id, campaign_id, event_type, amount_mb, note, provider_ref, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(uid('evt'), transactionId, CAMPAIGN_ID, type, amount, note, providerReference, iso(minutesAgo));
};

const providerRow = (db, { requestKey, learnerId, status, mode, reference, reason = null, minutesAgo }) => {
  db.prepare(
    `INSERT INTO provider_transactions
      (id, provider, request_key, learner_id, campaign_id, amount_mb, status, mode, provider_ref, failure_reason, created_at)
     VALUES (?, 'simulated', ?, ?, ?, 50, ?, ?, ?, ?, ?)`,
  ).run(uid('ptx'), requestKey, learnerId, CAMPAIGN_ID, status, mode, reference, reason, iso(minutesAgo));
};

export function seedDatabase(db) {
  db.prepare(
    'INSERT INTO sponsors (id, name, contact_email, is_demo, created_at) VALUES (?, ?, ?, 1, ?)',
  ).run(SPONSOR_ID, 'Zimbabwe Connectivity Foundation (demo)', 'partnerships@example.org', iso(6000));

  db.prepare(
    `INSERT INTO campaigns
      (id, sponsor_id, title, subject, level, curriculum, topic, description, reward_label, reward_mb,
       capacity, budget_mb, pass_threshold, pre_question_count, post_question_count,
       assessment_cooldown_seconds, status, is_demo, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', 1, ?)`,
  ).run(
    CAMPAIGN_ID,
    SPONSOR_ID,
    'Form 3 Mathematics Learning Programme',
    'Mathematics',
    'Form 3',
    'ZIMSEC',
    'Linear Equations',
    'Earn 50 MB of sponsored data by completing a short linear equations lesson and passing the post-assessment at 60% or higher. Sponsored by the Zimbabwe Connectivity Foundation.',
    '50 MB data',
    50,
    200,
    10000,
    60,
    6,
    10,
    20,
    iso(6000),
  );

  const lessonContent = [
    { type: 'paragraph', text: 'A linear equation is an equation where the unknown (usually x) appears to the first power only. Solving it means finding the value of x that makes the equation true.' },
    { type: 'heading', text: 'The golden rule' },
    { type: 'paragraph', text: 'Whatever you do to one side of an equation, you must do to the other side. This keeps the two sides balanced, like a scale.' },
    { type: 'formula', text: 'If a = b, then a + c = b + c and a Ã— c = b Ã— c (c â‰  0).' },
    { type: 'heading', text: 'Step-by-step method' },
    { type: 'list', items: [
      'Expand any brackets.',
      'Collect the x-terms on one side of the equation.',
      'Collect the ordinary numbers on the other side.',
      'Divide both sides by the coefficient of x.',
      'Check your answer by substituting it back into the original equation.',
    ] },
    { type: 'example', title: 'Example 1: two-step equation', steps: [
      'Solve 4x + 7 = 31.',
      'Subtract 7 from both sides: 4x = 24.',
      'Divide both sides by 4: x = 6.',
      'Check: 4(6) + 7 = 24 + 7 = 31 âœ“',
    ], answer: 'x = 6' },
    { type: 'example', title: 'Example 2: brackets on both sides', steps: [
      'Solve 3(x + 2) = 2x + 11.',
      'Expand the bracket: 3x + 6 = 2x + 11.',
      'Subtract 2x from both sides: x + 6 = 11.',
      'Subtract 6: x = 5.',
      'Check: 3(5 + 2) = 21 and 2(5) + 11 = 21 âœ“',
    ], answer: 'x = 5' },
    { type: 'example', title: 'Example 3: fractions', steps: [
      'Solve x/3 + 2 = 7.',
      'Subtract 2 from both sides: x/3 = 5.',
      'Multiply both sides by 3: x = 15.',
      'Check: 15/3 + 2 = 5 + 2 = 7 âœ“',
    ], answer: 'x = 15' },
    { type: 'tip', text: 'Exam tip: when a term crosses the equals sign, its sign changes. Adding becomes subtracting, and multiplying becomes dividing.' },
    { type: 'paragraph', text: 'When a word problem is given, first define the unknown with a letter, then translate each sentence into an equation before solving.' },
    { type: 'example', title: 'Example 4: word problem', steps: [
      'Rudo buys x exercise books at $4 each and pays with $40. She gets $8 change.',
      'Equation: 4x + 8 = 40 (or 4x = 40 âˆ’ 8).',
      'So 4x = 32 and x = 8.',
    ], answer: '8 exercise books' },
  ];

  db.prepare(
    `INSERT INTO lessons (id, campaign_id, title, objectives, content, estimated_minutes, created_at)
     VALUES (?, ?, ?, ?, ?, 12, ?)`,
  ).run(
    LESSON_ID,
    CAMPAIGN_ID,
    'Solving Linear Equations',
    JSON.stringify([
      'Solve one-variable linear equations using inverse operations.',
      'Expand and solve equations with brackets on one or both sides.',
      'Translate a short word problem into a linear equation.',
      'Check a solution by substitution.',
    ]),
    JSON.stringify(lessonContent),
    iso(6000),
  );

  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run('provider_mode', 'NORMAL');

  // --- Seeded demo learners (fictional identities) ---
  const learners = [
    ['lrn_tadiwa', 'Tadiwa Moyo', '+263770000001'],
    ['lrn_rudo', 'Rudo Chari', '+263770000002'],
    ['lrn_kudzai', 'Kudzai Ncube', '+263770000003'],
    ['lrn_tino', 'Tino Banda', '+263770000004'],
    ['lrn_chiedza', 'Chiedza Dube', '+263770000005'],
    ['lrn_farai', 'Farai Sibanda', '+263770000006'],
    ['lrn_nyasha', 'Nyasha Mupfumi', '+263770000007'],
    ['lrn_ropafadzo', 'Ropafadzo Mlambo', '+263770000008'],
    ['lrn_simba', 'Simbarashe Zhou', '+263770000009'],
  ];
  for (const [id, name, phone] of learners) insertLearner(db, id, name, phone);

  // Rewards already issued (delivery confirmed).
  const issued = [
    ['tx_demo_tadiwa', 'lrn_tadiwa', 1400],
    ['tx_demo_rudo', 'lrn_rudo', 980],
    ['tx_demo_kudzai', 'lrn_kudzai', 520],
  ];
  for (const [txId, learnerId, minutesAgo] of issued) {
    const ref = providerRef();
    const key = insertTransaction(db, {
      id: txId, learnerId, status: 'ISSUED', attemptCount: 1, providerReference: ref, minutesAgo,
    });
    insertAttempt(db, { learnerId, phase: 'PRE', score: 4, total: 6, passed: 1, minutesAgo: minutesAgo + 14 });
    insertAttempt(db, { learnerId, phase: 'POST', score: 8, total: 10, passed: 1, minutesAgo });
    ledger(db, txId, 'RESERVE', 'Campaign budget reserved when learner became eligible.', minutesAgo + 1);
    ledger(db, txId, 'ISSUE_ATTEMPT', 'Reward request sent to simulated provider.', minutesAgo + 1, ref);
    ledger(db, txId, 'DELIVERY_CONFIRMED', 'Simulated provider confirmed delivery.', minutesAgo, ref);
    providerRow(db, { requestKey: key, learnerId, status: 'PROCESSED', mode: 'NORMAL', reference: ref, minutesAgo: minutesAgo + 1 });
    db.prepare(
      'INSERT INTO lesson_completions (learner_id, lesson_id, campaign_id, completed_at) VALUES (?, ?, ?, ?)',
    ).run(learnerId, LESSON_ID, CAMPAIGN_ID, iso(minutesAgo + 20));
  }

  // Terminal provider failure: budget released.
  {
    const count = 70;
    const key = insertTransaction(db, {
      id: 'tx_demo_tino', learnerId: 'lrn_tino', status: 'TERMINAL_FAILURE', attemptCount: 1,
      lastError: 'Simulated provider rejected the request: wallet not eligible for this bundle.',
      minutesAgo: count,
    });
    insertAttempt(db, { learnerId: 'lrn_tino', phase: 'POST', score: 7, total: 10, passed: 1, minutesAgo: count + 2 });
    ledger(db, 'tx_demo_tino', 'RESERVE', 'Campaign budget reserved when learner became eligible.', count + 1);
    ledger(db, 'tx_demo_tino', 'ISSUE_ATTEMPT', 'Reward request sent to simulated provider.', count + 1);
    ledger(db, 'tx_demo_tino', 'RELEASE', 'Confirmed terminal provider rejection. Reserved budget released.', count);
    providerRow(db, {
      requestKey: key, learnerId: 'lrn_tino', status: 'REJECTED', mode: 'HARD_REJECT', reference: null,
      reason: 'wallet not eligible for this bundle', minutesAgo: count + 1,
    });
  }

  // Unresolved case kept in manual review (budget stays reserved).
  {
    const count = 160;
    const key = insertTransaction(db, {
      id: 'tx_demo_chiedza', learnerId: 'lrn_chiedza', status: 'MANUAL_REVIEW', attemptCount: 3,
      lastError: 'Provider has no delivery record after 3 attempts. Requires manual review.',
      minutesAgo: count,
    });
    insertAttempt(db, { learnerId: 'lrn_chiedza', phase: 'POST', score: 9, total: 10, passed: 1, minutesAgo: count + 3 });
    ledger(db, 'tx_demo_chiedza', 'RESERVE', 'Campaign budget reserved when learner became eligible.', count + 2);
    ledger(db, 'tx_demo_chiedza', 'ISSUE_ATTEMPT', 'Reward request sent to simulated provider (attempt 1).', count + 2);
    ledger(db, 'tx_demo_chiedza', 'MANUAL_REVIEW', 'Retry attempts exhausted; reservation retained pending manual review.', count, null, 50);
    providerRow(db, {
      requestKey: key, learnerId: 'lrn_chiedza', status: 'REJECTED', mode: 'HARD_REJECT', reference: null,
      reason: 'status not found after retries', minutesAgo: count,
    });
  }

  // Reconciliation still in flight (budget stays reserved).
  {
    // Recent enough that the 30-minute expiry window leaves the seeded
    // reconciliation visible throughout a demo session.
    const count = 3;
    insertTransaction(db, {
      id: 'tx_demo_farai', learnerId: 'lrn_farai', status: 'RECONCILIATION', attemptCount: 1,
      lastError: 'Provider response timed out. Awaiting reconciliation.', minutesAgo: count,
    });
    insertAttempt(db, { learnerId: 'lrn_farai', phase: 'POST', score: 6, total: 10, passed: 1, minutesAgo: count + 2 });
    ledger(db, 'tx_demo_farai', 'RESERVE', 'Campaign budget reserved when learner became eligible.', count + 1);
    ledger(db, 'tx_demo_farai', 'ISSUE_ATTEMPT', 'Reward request sent to simulated provider (attempt 1).', count + 1);
  }

  // Eligible learner who has not claimed yet: used for the duplicate-claim demo.
  insertAttempt(db, { learnerId: 'lrn_nyasha', phase: 'PRE', score: 3, total: 6, passed: 0, minutesAgo: 46 });
  insertAttempt(db, { learnerId: 'lrn_nyasha', phase: 'POST', score: 7, total: 10, passed: 1, minutesAgo: 40 });
  db.prepare(
    'INSERT INTO lesson_completions (learner_id, lesson_id, campaign_id, completed_at) VALUES (?, ?, ?, ?)',
  ).run('lrn_nyasha', LESSON_ID, CAMPAIGN_ID, iso(50));

  // Learners still in progress.
  insertAttempt(db, { learnerId: 'lrn_ropafadzo', phase: 'PRE', score: 2, total: 6, passed: 0, minutesAgo: 75 });
  db.prepare(
    'INSERT INTO lesson_completions (learner_id, lesson_id, campaign_id, completed_at) VALUES (?, ?, ?, ?)',
  ).run('lrn_simba', LESSON_ID, CAMPAIGN_ID, iso(90));

  return db;
}

// ============================================================
// Expansion seed: three subjects, translations, sponsor/admin demo data,
// and a separate, clearly simulated community-fund ledger.
// ============================================================

export const COMMUNITY_SPONSOR_ID = 'spn_community_fund_demo';
export const DEMO_ADMIN_ID = 'adm_demo';
export const DEMO_ADMIN_EMAIL = 'admin@edureward.demo';
export const DEMO_ADMIN_CODE = 'admin-demo';
export const DEMO_SPONSOR_EMAIL = 'partnerships@example.org';
export const DEMO_SPONSOR_ACCESS_CODE = 'sponsor-demo';

const LANGUAGE_REVIEW = {
  en: 'ENGLISH_DRAFT_REVIEW_PENDING',
  sn: 'DRAFT_REQUIRES_HUMAN_REVIEW',
  nd: 'DRAFT_REQUIRES_HUMAN_REVIEW',
};

export function seedExpansion(db) {
  const now = nowIso();
  const sponsors = db.prepare('SELECT id FROM sponsors WHERE id = ?');
  if (!sponsors.get(SPONSOR_ID)) {
    db.prepare(
      'INSERT INTO sponsors (id, name, contact_email, is_demo, created_at) VALUES (?, ?, ?, 1, ?)',
    ).run(SPONSOR_ID, 'Zimbabwe Connectivity Foundation (demo)', DEMO_SPONSOR_EMAIL, now);
  }
  db.prepare(
    `UPDATE sponsors SET
       organization_type = COALESCE(organization_type, 'Foundation'),
       industry = COALESCE(industry, 'Connectivity and education'),
       contact_person = COALESCE(contact_person, 'Demo Partnerships Team'),
       phone = COALESCE(phone, '+263770000000'),
       website = COALESCE(website, 'https://example.org'),
       access_code_hash = COALESCE(access_code_hash, ?),
       status = 'APPROVED',
       approved_at = COALESCE(approved_at, ?)
     WHERE id = ?`,
  ).run(sha256(DEMO_SPONSOR_ACCESS_CODE), now, SPONSOR_ID);

  db.prepare(
    `INSERT OR IGNORE INTO sponsors
      (id, name, contact_email, is_demo, created_at, organization_type, industry, contact_person, phone, website, status, approved_at, is_community_fund)
     VALUES (?, ?, ?, 1, ?, 'Community fund', 'Education', 'EduReward Community Team', '+263770000000', NULL, 'APPROVED', ?, 1)`,
  ).run(
    COMMUNITY_SPONSOR_ID,
    'EduReward Community Fund (demo)',
    'community@edureward.demo',
    now,
    now,
  );

  db.prepare(
    'INSERT OR IGNORE INTO admin_users (id, name, email, access_code_hash, created_at) VALUES (?, ?, ?, ?, ?)',
  ).run(DEMO_ADMIN_ID, 'Demo Administrator', DEMO_ADMIN_EMAIL, sha256(DEMO_ADMIN_CODE), now);

  // Add localizations and the two new subject campaigns. Math remains untouched
  // except for additive metadata and localizations.
  for (const definition of CAMPAIGN_LIST) {
    const existing = db.prepare('SELECT id FROM campaigns WHERE id = ?').get(definition.campaignId);
    if (!existing) {
      db.prepare(
        `INSERT INTO campaigns
          (id, sponsor_id, title, subject, level, curriculum, topic, description, reward_label, reward_mb,
           capacity, budget_mb, pass_threshold, pre_question_count, post_question_count,
           assessment_cooldown_seconds, status, is_demo, created_at,
           subject_key, language_codes, funding_source, curriculum_reference,
           curriculum_review_status, curriculum_note, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        definition.campaignId,
        definition.sponsorId,
        definition.localizations.en.title,
        definition.subject,
        definition.level,
        definition.curriculum,
        definition.localizations.en.topic,
        definition.localizations.en.description,
        definition.localizations.en.rewardLabel,
        definition.rewardMb,
        definition.capacity,
        definition.budgetMb,
        definition.passThreshold,
        definition.preQuestionCount,
        definition.postQuestionCount,
        definition.assessmentCooldownSeconds,
        definition.isDemo ? 1 : 0,
        now,
        definition.subjectKey,
        JSON.stringify(definition.languages),
        definition.fundingSource,
        definition.curriculumReference,
        definition.curriculumReviewStatus,
        definition.curriculumNote,
        definition.sponsorId,
      );
    } else {
      db.prepare(
        `UPDATE campaigns SET
           subject_key = ?, language_codes = ?, funding_source = ?,
           curriculum_reference = ?, curriculum_review_status = ?, curriculum_note = ?
         WHERE id = ?`,
      ).run(
        definition.subjectKey,
        JSON.stringify(definition.languages),
        definition.fundingSource,
        definition.curriculumReference,
        definition.curriculumReviewStatus,
        definition.curriculumNote,
        definition.campaignId,
      );
    }

    const lesson = db.prepare('SELECT id FROM lessons WHERE id = ?').get(definition.lessonId);
    if (!lesson) {
      const englishLesson = definition.lessons.en;
      db.prepare(
        `INSERT INTO lessons (id, campaign_id, title, objectives, content, estimated_minutes, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        definition.lessonId,
        definition.campaignId,
        englishLesson.title,
        JSON.stringify(englishLesson.objectives),
        JSON.stringify(englishLesson.content),
        definition.estimatedMinutes,
        now,
      );
    }

    for (const language of definition.languages) {
      const copy = definition.localizations[language] || definition.localizations.en;
      db.prepare(
        `INSERT OR IGNORE INTO campaign_localizations
          (campaign_id, language, title, description, topic, reward_label, review_status, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        definition.campaignId,
        language,
        copy.title,
        copy.description,
        copy.topic,
        copy.rewardLabel,
        LANGUAGE_REVIEW[language] || 'DRAFT_REQUIRES_HUMAN_REVIEW',
        now,
      );
      const lessonCopy = definition.lessons[language] || definition.lessons.en;
      db.prepare(
        `INSERT OR IGNORE INTO lesson_localizations
          (lesson_id, language, title, objectives, content, review_status, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        definition.lessonId,
        language,
        lessonCopy.title,
        JSON.stringify(lessonCopy.objectives),
        JSON.stringify(lessonCopy.content),
        LANGUAGE_REVIEW[language] || 'DRAFT_REQUIRES_HUMAN_REVIEW',
        now,
      );
    }
  }

  // Demonstration sponsor application for the administrator review workflow.
  db.prepare(
    `INSERT OR IGNORE INTO sponsor_applications
      (id, reference, organisation_name, organisation_type, industry, contact_name, official_email,
       phone, website, interests_json, funding_capacity_cents, message, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'SUBMITTED', ?, ?)`,
  ).run(
    'app_demo_001',
    'APP-DEMO-001',
    'Mavambo Schools Trust (demo)',
    'School network',
    'Education',
    'Tendai Demo',
    'schools@example.org',
    '+263771111111',
    'https://example.org',
    JSON.stringify(['MATHEMATICS', 'COMBINED_SCIENCE', 'GEOGRAPHY', 'SCHOOLS', 'DATA_REWARDS']),
    500000,
    'We would like to support Form 3 learners in three rural schools.',
    now,
    now,
  );

  // Community fund demo data. Money is simulated and clearly labelled in the UI.
  const contributions = [
    ['con_demo_001', 'CF-DEMO-001', 'Demo contributor', 'Keep learning going.', 0, 1000, 'GENERAL', 'CONFIRMED', 600],
    ['con_demo_002', 'CF-DEMO-002', null, null, 1, 500, 'MATHEMATICS', 'CONFIRMED', 500],
    ['con_demo_003', 'CF-DEMO-003', 'Mavambo alumni', 'For science learners.', 0, 500, 'COMBINED_SCIENCE', 'CONFIRMED', 400],
    ['con_demo_004', 'CF-DEMO-004', 'Demo supporter', 'Reversed demonstration contribution.', 0, 200, 'GENERAL', 'REVERSED', 300],
    ['con_demo_005', 'CF-DEMO-005', 'Pending demo contributor', 'Awaiting simulated confirmation.', 0, 500, 'GENERAL', 'PENDING', 20],
  ];
  for (const [id, reference, name, message, anonymous, amount, purpose, status, minutesAgo] of contributions) {
    const createdAt = iso(minutesAgo);
    db.prepare(
      `INSERT OR IGNORE INTO community_contributions
        (id, reference, contributor_name, contributor_message, is_anonymous, amount_cents, currency,
         purpose, status, simulated, payment_provider, payment_ref, idempotency_key, created_at, updated_at, confirmed_at, reversed_at)
       VALUES (?, ?, ?, ?, ?, ?, 'USD', ?, ?, 1, 'simulated', ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      reference,
      name,
      message,
      anonymous,
      amount,
      purpose,
      status,
      status === 'PENDING' ? null : `sim_pay_${id}`,
      `seed_${id}`,
      createdAt,
      createdAt,
      status === 'CONFIRMED' || status === 'REVERSED' ? iso(minutesAgo - 1) : null,
      status === 'REVERSED' ? iso(minutesAgo - 2) : null,
    );

    const event = (eventId, type, amountCents, explanation, at) =>
      db.prepare(
        `INSERT OR IGNORE INTO community_ledger_events
          (id, event_type, reference_id, contribution_id, amount_cents, currency, explanation, created_at)
         VALUES (?, ?, ?, ?, ?, 'USD', ?, ?)`,
      ).run(eventId, type, reference, id, amountCents, explanation, at);

    event(`cev_${id}_recorded`, 'CONTRIBUTION_RECORDED', amount, 'Simulated contribution recorded; not yet available until confirmed.', createdAt);
    if (status === 'CONFIRMED' || status === 'REVERSED') {
      event(`cev_${id}_confirmed`, 'CONTRIBUTION_CONFIRMED', amount, 'Simulated payment confirmed.', iso(minutesAgo - 1));
    }
    if (status === 'REVERSED') {
      event(`cev_${id}_reversed`, 'CONTRIBUTION_REVERSED', amount, 'Simulated contribution reversed.', iso(minutesAgo - 2));
      db.prepare(
        "UPDATE community_contributions SET status = 'REVERSED', reversed_at = ? WHERE id = ?",
      ).run(iso(minutesAgo - 2), id);
    }
  }

  const allocations = [
    ['alloc_demo_science', 'ALLOC-DEMO-001', 'cmp_form3_science_demo', 600, 'Seed allocation: Combined Science campaign.'],
    ['alloc_demo_geography', 'ALLOC-DEMO-002', 'cmp_form3_geography_demo', 700, 'Seed allocation: Geography campaign.'],
  ];
  for (const [id, reference, campaignId, amount, note] of allocations) {
    db.prepare(
      `INSERT OR IGNORE INTO community_allocations
        (id, reference, campaign_id, amount_cents, status, note, allocated_by, created_at)
       VALUES (?, ?, ?, ?, 'ALLOCATED', ?, ?, ?)`,
    ).run(id, reference, campaignId, amount, note, DEMO_ADMIN_ID, iso(250));
    db.prepare(
      `INSERT OR IGNORE INTO community_ledger_events
        (id, event_type, reference_id, allocation_id, amount_cents, currency, explanation, campaign_id, created_at)
       VALUES (?, 'FUNDS_ALLOCATED', ?, ?, ?, 'USD', ?, ?, ?)`,
    ).run(
      `cev_${id}_allocated`,
      reference,
      id,
      amount,
      'Community funds allocated to a campaign. Data conversion awaits verified provider pricing.',
      campaignId,
      iso(250),
    );
  }

  db.prepare("UPDATE campaigns SET funding_source = 'MIXED' WHERE id = 'cmp_form3_science_demo'").run();
  db.prepare("UPDATE campaigns SET funding_source = 'COMMUNITY' WHERE id = 'cmp_form3_geography_demo'").run();
  db.prepare("UPDATE campaigns SET funding_source = 'CORPORATE' WHERE id = 'cmp_form3_maths_demo'").run();

  db.prepare(
    "INSERT OR IGNORE INTO schema_migrations (id, applied_at) VALUES ('expanded_seed_v1', ?)",
  ).run(now);
  return db;
}

