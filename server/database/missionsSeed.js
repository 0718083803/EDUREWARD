import { nowIso } from '../utils.js';
import { MISSION_ENTRIES, MISSION_LANGUAGES, localizedMission, localizedMissionLesson } from '../content/missions.js';

const REVIEW_STATUS = {
  en: 'ENGLISH_DRAFT_REVIEW_PENDING',
  sn: 'DRAFT_REQUIRES_HUMAN_REVIEW',
  nd: 'DRAFT_REQUIRES_HUMAN_REVIEW',
};

/**
 * Seeds Community Learning Missions as ordinary campaigns (plus lessons and
 * localizations) so the existing assessment and reward engine apply unchanged.
 * INSERT OR IGNORE plus metadata updates keep this additive and idempotent.
 */
export function seedMissions(db) {
  const now = nowIso();

  for (const mission of MISSION_ENTRIES) {
    const english = mission.localizations.en;
    const englishLesson = mission.lessons.en;

    db.prepare(
      `INSERT OR IGNORE INTO campaigns
        (id, sponsor_id, title, subject, level, curriculum, topic, description, reward_label, reward_mb,
         capacity, budget_mb, pass_threshold, pre_question_count, post_question_count,
         assessment_cooldown_seconds, status, is_demo, created_at,
         subject_key, language_codes, funding_source, curriculum_reference,
         curriculum_review_status, curriculum_note, created_by, mission_key)
       VALUES (?, ?, ?, 'Community Mission', 'Form 3', 'Zimbabwe community learning', ?, ?, ?, ?,
         ?, ?, ?, ?, ?, ?, 'ACTIVE', 1, ?,
         ?, ?, 'CORPORATE', ?, 'PENDING_HUMAN_REVIEW', ?, ?, ?)`,
    ).run(
      mission.campaignId,
      mission.sponsorId,
      english.title,
      english.theme,
      english.description,
      `${mission.rewardMb} MB data`,
      mission.rewardMb,
      mission.capacity,
      mission.budgetMb,
      mission.passThreshold,
      mission.preQuestionCount,
      mission.postQuestionCount,
      mission.assessmentCooldownSeconds,
      now,
      mission.subjectKey,
      JSON.stringify(mission.languages),
      'Community learning mission. Topic-level community education; no specific syllabus code is claimed. A Zimbabwean teacher or community facilitator should review the content before production use.',
      'Proposed supplementary community-learning activity covering practical water, energy or food topics. Draft Shona and Ndebele copy requires human review.',
      mission.sponsorId,
      mission.key,
    );

    db.prepare(
      `UPDATE campaigns SET
         mission_key = ?, subject_key = ?, language_codes = ?, funding_source = 'CORPORATE',
         curriculum_reference = ?, curriculum_review_status = 'PENDING_HUMAN_REVIEW', curriculum_note = ?
       WHERE id = ?`,
    ).run(
      mission.key,
      mission.subjectKey,
      JSON.stringify(mission.languages),
      'Community learning mission. Topic-level community education; no specific syllabus code is claimed. A Zimbabwean teacher or community facilitator should review the content before production use.',
      'Proposed supplementary community-learning activity covering practical water, energy or food topics. Draft Shona and Ndebele copy requires human review.',
      mission.campaignId,
    );

    db.prepare(
      `INSERT OR IGNORE INTO lessons (id, campaign_id, title, objectives, content, estimated_minutes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      mission.lessonId,
      mission.campaignId,
      englishLesson.title,
      JSON.stringify(englishLesson.objectives),
      JSON.stringify(englishLesson.content),
      mission.estimatedMinutes,
      now,
    );

    for (const language of MISSION_LANGUAGES) {
      const copy = localizedMission(mission, language);
      const lessonCopy = localizedMissionLesson(mission, language);
      const reviewStatus = REVIEW_STATUS[language];

      db.prepare(
        `INSERT OR IGNORE INTO campaign_localizations
          (campaign_id, language, title, description, topic, reward_label, review_status, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        mission.campaignId,
        language,
        copy.title,
        copy.description,
        copy.theme,
        language === 'en' ? `${mission.rewardMb} MB data` : `${mission.rewardMb} MB data`,
        reviewStatus,
        now,
      );

      db.prepare(
        `INSERT OR IGNORE INTO lesson_localizations
          (lesson_id, language, title, objectives, content, review_status, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        mission.lessonId,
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
