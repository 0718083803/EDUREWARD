import { CAMPAIGN_LIST, REVIEW_STATUS } from '../content/curriculum.js';
import { nowIso } from '../utils.js';

export const ZIMBABWE_PACK_MIGRATION = 'zimbabwe_education_pack_v1';

/**
 * Versioned content migration for databases seeded before the Zimbabwe
 * education pack. It refreshes only the three seeded demo campaigns and their
 * lessons. Learner progress, attempts, reward transactions, sponsor records and
 * community-fund records are not touched, and campaign ids remain unchanged.
 */
export function applyZimbabweEducationPack(db) {
  const applied = db
    .prepare('SELECT 1 AS found FROM schema_migrations WHERE id = ?')
    .get(ZIMBABWE_PACK_MIGRATION);
  if (applied) return false;

  const now = nowIso();
  db.exec('BEGIN IMMEDIATE');
  try {
    for (const definition of CAMPAIGN_LIST) {
      const campaign = db
        .prepare('SELECT id, is_demo FROM campaigns WHERE id = ?')
        .get(definition.campaignId);
      if (!campaign || !campaign.is_demo) continue;

      const english = definition.localizations.en;
      db.prepare(
        `UPDATE campaigns SET
           title = ?, subject = ?, level = ?, curriculum = ?, topic = ?, description = ?,
           reward_label = ?, subject_key = ?, language_codes = ?, curriculum_reference = ?,
           curriculum_review_status = ?, curriculum_note = ?
         WHERE id = ?`,
      ).run(
        english.title,
        definition.subject,
        definition.level,
        definition.curriculum,
        english.topic,
        english.description,
        english.rewardLabel,
        definition.subjectKey,
        JSON.stringify(definition.languages),
        definition.curriculumReference,
        definition.curriculumReviewStatus,
        definition.curriculumNote,
        definition.campaignId,
      );

      const englishLesson = definition.lessons.en;
      db.prepare(
        `UPDATE lessons SET title = ?, objectives = ?, content = ?, estimated_minutes = ?
         WHERE id = ? AND campaign_id = ?`,
      ).run(
        englishLesson.title,
        JSON.stringify(englishLesson.objectives),
        JSON.stringify(englishLesson.content),
        definition.estimatedMinutes,
        definition.lessonId,
        definition.campaignId,
      );

      for (const language of definition.languages) {
        const copy = definition.localizations[language] || english;
        const reviewStatus = REVIEW_STATUS[language] || 'DRAFT_REQUIRES_HUMAN_REVIEW';
        const existingCampaignCopy = db
          .prepare('SELECT 1 AS found FROM campaign_localizations WHERE campaign_id = ? AND language = ?')
          .get(definition.campaignId, language);
        if (existingCampaignCopy) {
          db.prepare(
            `UPDATE campaign_localizations SET
               title = ?, description = ?, topic = ?, reward_label = ?, review_status = ?, updated_at = ?
             WHERE campaign_id = ? AND language = ?`,
          ).run(
            copy.title,
            copy.description,
            copy.topic,
            copy.rewardLabel,
            reviewStatus,
            now,
            definition.campaignId,
            language,
          );
        } else {
          db.prepare(
            `INSERT INTO campaign_localizations
              (campaign_id, language, title, description, topic, reward_label, review_status, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          ).run(
            definition.campaignId,
            language,
            copy.title,
            copy.description,
            copy.topic,
            copy.rewardLabel,
            reviewStatus,
            now,
          );
        }

        const lessonCopy = definition.lessons[language] || englishLesson;
        const existingLessonCopy = db
          .prepare('SELECT 1 AS found FROM lesson_localizations WHERE lesson_id = ? AND language = ?')
          .get(definition.lessonId, language);
        if (existingLessonCopy) {
          db.prepare(
            `UPDATE lesson_localizations SET
               title = ?, objectives = ?, content = ?, review_status = ?, updated_at = ?
             WHERE lesson_id = ? AND language = ?`,
          ).run(
            lessonCopy.title,
            JSON.stringify(lessonCopy.objectives),
            JSON.stringify(lessonCopy.content),
            reviewStatus,
            now,
            definition.lessonId,
            language,
          );
        } else {
          db.prepare(
            `INSERT INTO lesson_localizations
              (lesson_id, language, title, objectives, content, review_status, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
          ).run(
            definition.lessonId,
            language,
            lessonCopy.title,
            JSON.stringify(lessonCopy.objectives),
            JSON.stringify(lessonCopy.content),
            reviewStatus,
            now,
          );
        }
      }
    }

    db.prepare('INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)').run(
      ZIMBABWE_PACK_MIGRATION,
      now,
    );
    db.exec('COMMIT');
    return true;
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // SQLite may already have rolled the transaction back.
    }
    throw error;
  }
}
