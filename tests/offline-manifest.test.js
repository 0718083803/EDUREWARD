import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createDb } from '../server/database/db.js';
import { createApp } from '../server/app.js';
import { nowIso } from '../server/utils.js';

describe('offline lesson manifest', () => {
  let server;
  let baseUrl;
  let db;

  before(async () => {
    db = createDb(':memory:');
    const { app } = createApp({ db });
    server = await new Promise((resolve) => {
      const created = app.listen(0, '127.0.0.1', () => resolve(created));
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('returns read-only lesson content without assessment answers', async () => {
    const response = await fetch(`${baseUrl}/api/lessons/lsn_linear_equations/offline`);
    assert.equal(response.status, 200);
    const payload = await response.json();
    const lesson = payload.lesson;

    assert.equal(lesson.id, 'lsn_linear_equations');
    assert.equal(lesson.campaignId, 'cmp_form3_maths_demo');
    assert.match(lesson.version, /^[a-f0-9]{12}$/);
    assert.ok(lesson.objectives.length >= 3);
    assert.ok(lesson.content.length > 5);
    assert.ok(lesson.estimatedBytes > 0);
    assert.equal(lesson.assessmentRequiresInternet, true);
    assert.ok(Array.isArray(lesson.resources));

    const serialized = JSON.stringify(payload);
    assert.equal(serialized.includes('correctIndex'), false);
    assert.equal(serialized.includes('correctAnswer'), false);
    assert.equal(serialized.includes('passThreshold'), false);
  });

  it('lists diagram resources, includes their size, and changes version with content', async () => {
    db.prepare(
      `INSERT INTO campaigns
        (id, sponsor_id, title, subject, level, curriculum, topic, description, reward_label, reward_mb,
         capacity, budget_mb, pass_threshold, pre_question_count, post_question_count,
         assessment_cooldown_seconds, status, is_demo, created_at)
       VALUES ('cmp_offline_test', 'spn_zimconnect_demo', 'Offline test', 'Mathematics', 'Form 3', 'ZIMSEC',
         'Diagrams', 'Test campaign', '50 MB', 50, 10, 500, 60, 6, 10, 20, 'ACTIVE', 0, ?)`,
    ).run(nowIso());

    const content = [
      { type: 'heading', text: 'A diagram' },
      {
        type: 'image',
        src: '/lesson-assets/linear-equations-balance.svg',
        alt: 'Balanced scale',
        caption: 'Both sides stay equal.',
      },
    ];
    db.prepare(
      `INSERT INTO lessons (id, campaign_id, title, objectives, content, estimated_minutes, created_at)
       VALUES ('lsn_offline_test', 'cmp_offline_test', 'Offline image lesson', ?, ?, 4, ?)`,
    ).run(JSON.stringify(['Read a diagram']), JSON.stringify(content), nowIso());

    const first = await (await fetch(`${baseUrl}/api/lessons/lsn_offline_test/offline`)).json();
    assert.equal(first.lesson.resources.length, 1);
    assert.equal(first.lesson.resources[0].url, '/lesson-assets/linear-equations-balance.svg');
    assert.ok(first.lesson.resources[0].bytes > 500, 'diagram size should be measured');
    assert.ok(first.lesson.estimatedBytes > first.lesson.resources[0].bytes);

    const updatedContent = [...content, { type: 'paragraph', text: 'An updated explanation.' }];
    db.prepare("UPDATE lessons SET content = ? WHERE id = 'lsn_offline_test'").run(JSON.stringify(updatedContent));

    const second = await (await fetch(`${baseUrl}/api/lessons/lsn_offline_test/offline`)).json();
    assert.notEqual(second.lesson.version, first.lesson.version);
    assert.equal(second.lesson.content.length, 3);
  });

  it('returns a clear 404 for an unknown lesson', async () => {
    const response = await fetch(`${baseUrl}/api/lessons/lsn_missing/offline`);
    assert.equal(response.status, 404);
    const payload = await response.json();
    assert.equal(payload.error.code, 'LESSON_NOT_FOUND');
  });
});
