import test from 'node:test';
import assert from 'node:assert/strict';
import { createDb } from '../server/database/db.js';
import { applyZimbabweEducationPack, ZIMBABWE_PACK_MIGRATION } from '../server/database/zimbabwePack.js';
import { nowIso } from '../server/utils.js';

const DEMO_CAMPAIGNS = [
  ['cmp_form3_maths_demo', 'lsn_linear_equations', 'Zimbabwe examples'],
  ['cmp_form3_science_demo', 'lsn_cells_intro', 'Zimbabwe connections'],
  ['cmp_form3_geography_demo', 'lsn_weather_climate', 'Zimbabwe: rainfall'],
];

test('content migration refreshes demo lessons while preserving learner and reward records', () => {
  const db = createDb(':memory:');
  db.prepare('DELETE FROM schema_migrations WHERE id = ?').run(ZIMBABWE_PACK_MIGRATION);

  const oldContent = JSON.stringify([{ type: 'paragraph', text: 'LEGACY CONTENT MARKER' }]);
  db.prepare("UPDATE lessons SET content = ? WHERE id = 'lsn_linear_equations'").run(oldContent);
  db.prepare(
    "UPDATE lesson_localizations SET content = ? WHERE lesson_id = 'lsn_linear_equations' AND language = 'en'",
  ).run(oldContent);
  db.prepare(
    "UPDATE campaign_localizations SET description = 'LEGACY DESCRIPTION' WHERE campaign_id = 'cmp_form3_maths_demo' AND language = 'en'",
  ).run();

  const now = nowIso();
  db.prepare(
    "INSERT INTO learners (id, name, phone, verification, created_at) VALUES ('lrn_pack_test', 'Pack Test Learner', '+263770000123', 'SIMULATED', ?)",
  ).run(now);
  db.prepare(
    "INSERT INTO lesson_completions (learner_id, lesson_id, campaign_id, completed_at) VALUES ('lrn_pack_test', 'lsn_linear_equations', 'cmp_form3_maths_demo', ?)",
  ).run(now);
  db.prepare(
    `INSERT INTO reward_transactions
      (id, learner_id, campaign_id, amount_mb, status, provider_ref, idempotency_key, attempt_count, created_at, updated_at)
     VALUES ('rtx_pack_test', 'lrn_pack_test', 'cmp_form3_maths_demo', 50, 'ISSUED', 'sim_pack', 'idem_pack_test', 1, ?, ?)`,
  ).run(now, now);

  const applied = applyZimbabweEducationPack(db);
  assert.equal(applied, true, 'migration should apply to an unmarked database');

  for (const [campaignId, lessonId, marker] of DEMO_CAMPAIGNS) {
    const lesson = db.prepare('SELECT objectives, content FROM lessons WHERE id = ?').get(lessonId);
    const english = db
      .prepare("SELECT title, content, review_status FROM lesson_localizations WHERE lesson_id = ? AND language = 'en'")
      .get(lessonId);
    const content = JSON.parse(lesson.content);
    assert.ok(content.length > 5, `${campaignId}: lesson content present`);
    assert.ok(content.some((block) => JSON.stringify(block).includes(marker)), `${campaignId}: Zimbabwe section present`);
    assert.ok(content.some((block) => block.type === 'image'), `${campaignId}: educational image present`);
    assert.equal(english.review_status, 'ENGLISH_DRAFT_REVIEW_PENDING');

    const shona = db
      .prepare("SELECT content, review_status FROM lesson_localizations WHERE lesson_id = ? AND language = 'sn'")
      .get(lessonId);
    const ndebele = db
      .prepare("SELECT content, review_status FROM lesson_localizations WHERE lesson_id = ? AND language = 'nd'")
      .get(lessonId);
    assert.ok(shona && ndebele, `${campaignId}: sn/nd localizations present`);
    assert.equal(shona.review_status, 'DRAFT_REQUIRES_HUMAN_REVIEW');
    assert.equal(ndebele.review_status, 'DRAFT_REQUIRES_HUMAN_REVIEW');
  }

  const mathContent = JSON.parse(
    db.prepare("SELECT content FROM lesson_localizations WHERE lesson_id = 'lsn_linear_equations' AND language = 'en'").get().content,
  );
  assert.ok(mathContent.some((block) => block.text === 'The golden rule'), 'original Mathematics section retained');
  assert.ok(mathContent.some((block) => block.title === 'Example 1: two-step equation'), 'original Mathematics examples retained');

  assert.equal(
    db.prepare("SELECT COUNT(*) AS n FROM lesson_completions WHERE learner_id = 'lrn_pack_test'").get().n,
    1,
    'learner progress preserved',
  );
  assert.equal(
    db.prepare("SELECT status FROM reward_transactions WHERE id = 'rtx_pack_test'").get().status,
    'ISSUED',
    'reward transaction preserved',
  );
  assert.ok(
    db.prepare('SELECT 1 AS found FROM schema_migrations WHERE id = ?').get(ZIMBABWE_PACK_MIGRATION),
    'migration recorded',
  );
  db.close();
});

test('content migration is idempotent for an already marked database', () => {
  const db = createDb(':memory:');
  assert.ok(db.prepare('SELECT 1 AS found FROM schema_migrations WHERE id = ?').get(ZIMBABWE_PACK_MIGRATION));
  db.prepare("UPDATE lessons SET content = '[\"manual-edit\"]' WHERE id = 'lsn_linear_equations'").run();
  const applied = applyZimbabweEducationPack(db);
  assert.equal(applied, false, 'second run should be a no-op');
  assert.equal(
    db.prepare("SELECT content FROM lessons WHERE id = 'lsn_linear_equations'").get().content,
    '["manual-edit"]',
    'marked database content is not overwritten again',
  );
  db.close();
});
