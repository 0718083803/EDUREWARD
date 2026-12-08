import { AppError, nowIso, uid } from '../utils.js';
import { withImmediateTransaction } from '../database/db.js';
import { resolveLanguage, getDefinition, LANGUAGES } from '../content/curriculum.js';

const CAPACITY_STATUSES = "('PENDING', 'ISSUING', 'ISSUED', 'RECONCILIATION', 'RETRY', 'MANUAL_REVIEW')";

export function createCampaignService(db, ledger) {
  const getCampaign = (campaignId) => {
    const campaign = db
      .prepare(
        `SELECT c.*, s.name AS sponsor_name, s.contact_email AS sponsor_email
         FROM campaigns c JOIN sponsors s ON s.id = c.sponsor_id
         WHERE c.id = ?`,
      )
      .get(campaignId);
    if (!campaign) throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Campaign not found.');
    return campaign;
  };

  const localizationFor = (campaignId, language) =>
    db
      .prepare('SELECT * FROM campaign_localizations WHERE campaign_id = ? AND language = ?')
      .get(campaignId, resolveLanguage(language)) || null;

  const lessonLocalizationFor = (lessonId, language) =>
    db
      .prepare('SELECT * FROM lesson_localizations WHERE lesson_id = ? AND language = ?')
      .get(lessonId, resolveLanguage(language)) || null;

  const counts = (campaignId) => {
    const campaign = getCampaign(campaignId);
    const scalar = (sql, ...params) => db.prepare(sql).get(...params).value;
    const enrolledLearners = scalar(
      `SELECT COUNT(DISTINCT learner_id) AS value FROM (
         SELECT learner_id FROM lesson_completions WHERE campaign_id = ?
         UNION
         SELECT learner_id FROM assessment_attempts WHERE campaign_id = ?
       )`,
      campaignId,
      campaignId,
    );
    const lessonsCompleted = scalar(
      'SELECT COUNT(*) AS value FROM lesson_completions WHERE campaign_id = ?',
      campaignId,
    );
    const assessmentsCompleted = scalar(
      "SELECT COUNT(*) AS value FROM assessment_attempts WHERE campaign_id = ? AND phase = 'POST'",
      campaignId,
    );
    const successfulLearners = scalar(
      "SELECT COUNT(*) AS value FROM reward_transactions WHERE campaign_id = ? AND status = 'ISSUED'",
      campaignId,
    );
    const passedLearners = scalar(
      "SELECT COUNT(DISTINCT learner_id) AS value FROM assessment_attempts WHERE campaign_id = ? AND phase = 'POST' AND passed = 1",
      campaignId,
    );
    const rewardsIssued = successfulLearners;
    const rewardsInFlight = scalar(
      `SELECT COUNT(*) AS value FROM reward_transactions
       WHERE campaign_id = ? AND status IN ('PENDING', 'ISSUING', 'RETRY')`,
      campaignId,
    );
    const reconciliationCount = scalar(
      `SELECT COUNT(*) AS value FROM reward_transactions
       WHERE campaign_id = ? AND status IN ('RECONCILIATION', 'MANUAL_REVIEW')`,
      campaignId,
    );
    const failedTransactions = scalar(
      `SELECT COUNT(*) AS value FROM reward_transactions
       WHERE campaign_id = ? AND status IN ('TERMINAL_FAILURE', 'EXPIRED')`,
      campaignId,
    );
    const capacityUsed = scalar(
      `SELECT COUNT(*) AS value FROM reward_transactions
       WHERE campaign_id = ? AND status IN ${CAPACITY_STATUSES}`,
      campaignId,
    );
    return {
      enrolledLearners,
      lessonsCompleted,
      assessmentsCompleted,
      successfulLearners,
      passedLearners,
      rewardsIssued,
      rewardsInFlight,
      reconciliationCount,
      failedTransactions,
      capacityUsed,
      capacityRemaining: Math.max(0, campaign.capacity - capacityUsed),
    };
  };

  const summary = (campaignId, language = 'en') => {
    const campaign = getCampaign(campaignId);
    const lang = resolveLanguage(language);
    const localization = localizationFor(campaignId, lang);
    const ledgerTotals = ledger.totals(campaignId);
    const campaignCounts = counts(campaignId);
    const communityAllocatedCents = Number(
      db
        .prepare(
          `SELECT COALESCE(SUM(amount_cents), 0) AS cents FROM community_allocations
           WHERE campaign_id = ? AND status IN ('ALLOCATED', 'SPENT')`,
        )
        .get(campaignId).cents,
    );
    let languages = ['en'];
    try {
      const parsed = JSON.parse(campaign.language_codes || '["en"]');
      if (Array.isArray(parsed) && parsed.length) languages = parsed;
    } catch {
      // Keep the safe English fallback.
    }
    return {
      id: campaign.id,
      title: localization?.title || campaign.title,
      subject: campaign.subject,
      subjectKey: campaign.subject_key || 'MATHEMATICS',
      level: campaign.level,
      curriculum: campaign.curriculum,
      curriculumReference: campaign.curriculum_reference || null,
      curriculumReviewStatus: campaign.curriculum_review_status || 'PENDING_HUMAN_REVIEW',
      curriculumNote: campaign.curriculum_note || null,
      topic: localization?.topic || campaign.topic,
      description: localization?.description || campaign.description,
      rewardLabel: localization?.reward_label || campaign.reward_label,
      rewardMb: campaign.reward_mb,
      capacity: campaign.capacity,
      budgetMb: campaign.budget_mb,
      passThreshold: campaign.pass_threshold,
      preQuestionCount: campaign.pre_question_count,
      postQuestionCount: campaign.post_question_count,
      assessmentCooldownSeconds: campaign.assessment_cooldown_seconds,
      status: campaign.status,
      isDemo: !!campaign.is_demo,
      fundingSource: campaign.funding_source || 'CORPORATE',
      communityAllocatedCents,
      languages,
      language: lang,
      translationAvailable: Boolean(localization),
      translationReviewStatus: localization?.review_status || null,
      sponsor: { id: campaign.sponsor_id, name: campaign.sponsor_name },
      budget: {
        totalMb: campaign.budget_mb,
        reservedMb: ledgerTotals.reservedActive,
        issuedMb: ledgerTotals.issuedTotal,
        releasedMb: ledgerTotals.releasedTotal,
        availableMb: Math.max(0, campaign.budget_mb - ledgerTotals.reservedActive - ledgerTotals.issuedTotal),
        ledgerEventCount: ledgerTotals.eventCount,
      },
      stats: campaignCounts,
    };
  };

  const list = (sponsorId, language = 'en') => {
    const rows = sponsorId
      ? db.prepare('SELECT id FROM campaigns WHERE sponsor_id = ? ORDER BY created_at').all(sponsorId)
      : db.prepare('SELECT id FROM campaigns ORDER BY created_at').all();
    return rows.map((row) => summary(row.id, language));
  };

  const learnerProgress = (campaignId, learnerId) => {
    if (!learnerId) return null;
    const lessonCompleted = !!db
      .prepare('SELECT 1 AS found FROM lesson_completions WHERE campaign_id = ? AND learner_id = ?')
      .get(campaignId, learnerId);
    const latestAttempt = (phase) =>
      db
        .prepare(
          `SELECT id, score, total, percentage, passed, created_at
           FROM assessment_attempts WHERE campaign_id = ? AND learner_id = ? AND phase = ?
           ORDER BY created_at DESC LIMIT 1`,
        )
        .get(campaignId, learnerId, phase) || null;
    const transaction = db
      .prepare(
        `SELECT id, status, amount_mb AS amountMb, attempt_count AS attemptCount, created_at AS createdAt,
                updated_at AS updatedAt, provider_ref AS providerRef, last_error AS lastError
         FROM reward_transactions WHERE campaign_id = ? AND learner_id = ?`,
      )
      .get(campaignId, learnerId) || null;
    const post = latestAttempt('POST');
    return {
      lessonCompleted,
      preAttempt: latestAttempt('PRE'),
      postAttempt: post,
      transaction,
      eligible: !!post && !!post.passed,
    };
  };

  const detail = (campaignId, learnerId, language = 'en') => {
    const base = summary(campaignId, language);
    const lessonRow = db.prepare('SELECT * FROM lessons WHERE campaign_id = ?').get(campaignId);
    const lessonLocalization = lessonRow ? lessonLocalizationFor(lessonRow.id, language) : null;
    const lesson = lessonRow
      ? {
          id: lessonRow.id,
          title: lessonLocalization?.title || lessonRow.title,
          objectives: JSON.parse(lessonLocalization?.objectives || lessonRow.objectives),
          content: JSON.parse(lessonLocalization?.content || lessonRow.content),
          estimatedMinutes: lessonRow.estimated_minutes,
          language: base.language,
          translationAvailable: Boolean(lessonLocalization),
          translationReviewStatus: lessonLocalization?.review_status || null,
        }
      : null;
    return {
      ...base,
      lesson,
      learnerProgress: learnerProgress(campaignId, learnerId),
    };
  };

  const transactions = (campaignId, limit = 100) => {
    const rows = db
      .prepare(
        `SELECT rt.id, rt.amount_mb AS amountMb, rt.status, rt.provider_ref AS providerRef,
                rt.idempotency_key AS idempotencyKey, rt.attempt_count AS attemptCount,
                rt.last_error AS lastError, rt.created_at AS createdAt, rt.updated_at AS updatedAt,
                l.name AS learnerName
         FROM reward_transactions rt JOIN learners l ON l.id = rt.learner_id
         WHERE rt.campaign_id = ? ORDER BY rt.created_at DESC LIMIT ?`,
      )
      .all(campaignId, limit);
    // Privacy: learner phone numbers are not selected or returned in sponsor views.
    return rows;
  };

  const getCampaignSponsor = (campaignId) => {
    const campaign = getCampaign(campaignId);
    return campaign.sponsor_id;
  };

  const createCampaign = ({
    sponsorId,
    title,
    description,
    subjectKey = 'MATHEMATICS',
    level = 'Form 3',
    curriculum = 'ZIMSEC',
    topic = '',
    rewardMb,
    capacity,
    budgetMb,
    passThreshold = 60,
    preQuestionCount = 6,
    postQuestionCount = 10,
    assessmentCooldownSeconds = 20,
    languages = ['en'],
    lessonTitle = null,
    lessonObjectives = null,
    curriculumReference = null,
  }) => {
    const sponsor = db
      .prepare('SELECT * FROM sponsors WHERE id = ?')
      .get(sponsorId);
    if (!sponsor) throw new AppError(404, 'SPONSOR_NOT_FOUND', 'Sponsor not found.');
    if (sponsor.status !== 'APPROVED') {
      throw new AppError(403, 'SPONSOR_NOT_APPROVED', 'Only approved sponsors can create campaigns.');
    }
    const definition = getDefinition(subjectKey);
    if (!definition) {
      throw new AppError(400, 'INVALID_SUBJECT', 'Subject must be Mathematics, Combined Science or Geography.');
    }
    const cleanTitle = String(title || '').trim();
    const cleanDescription = String(description || '').trim();
    const cleanTopic = String(topic || definition.localizations.en.topic).trim();
    if (cleanTitle.length < 3 || cleanTitle.length > 140) {
      throw new AppError(400, 'INVALID_TITLE', 'Campaign title must be 3–140 characters.');
    }
    if (cleanDescription.length < 10 || cleanDescription.length > 800) {
      throw new AppError(400, 'INVALID_DESCRIPTION', 'Campaign description must be 10–800 characters.');
    }
    const reward = Number(rewardMb);
    const cap = Number(capacity);
    const budget = Number(budgetMb);
    const threshold = Number(passThreshold);
    if (!Number.isInteger(reward) || reward <= 0) {
      throw new AppError(400, 'INVALID_REWARD', 'Reward must be a positive number of MB.');
    }
    if (!Number.isInteger(cap) || cap <= 0) {
      throw new AppError(400, 'INVALID_CAPACITY', 'Capacity must be a positive integer.');
    }
    if (!Number.isInteger(budget) || budget < reward) {
      throw new AppError(400, 'INVALID_BUDGET', 'Budget must be at least the reward amount.');
    }
    if (!Number.isInteger(threshold) || threshold < 1 || threshold > 100) {
      throw new AppError(400, 'INVALID_THRESHOLD', 'Pass threshold must be between 1 and 100.');
    }
    if (!Number.isInteger(Number(preQuestionCount)) || Number(preQuestionCount) < 4 || Number(preQuestionCount) > 12) {
      throw new AppError(400, 'INVALID_QUESTION_COUNT', 'Pre-assessment count must be 4–12 questions.');
    }
    if (!Number.isInteger(Number(postQuestionCount)) || Number(postQuestionCount) < 4 || Number(postQuestionCount) > 12) {
      throw new AppError(400, 'INVALID_QUESTION_COUNT', 'Post-assessment count must be 4–12 questions.');
    }
    const selectedLanguages = Array.isArray(languages) ? languages.filter((lang) => LANGUAGES.includes(lang)) : ['en'];
    if (!selectedLanguages.length) selectedLanguages.push('en');
    const campaignId = `cmp_${uid('new').replace('new_', '')}`;
    const lessonId = `lsn_${uid('lesson').replace('lesson_', '')}`;
    const rewardLabel = `${reward} MB data`;

    withImmediateTransaction(db, () => {
      db.prepare(
        `INSERT INTO campaigns
          (id, sponsor_id, title, subject, level, curriculum, topic, description, reward_label, reward_mb,
           capacity, budget_mb, pass_threshold, pre_question_count, post_question_count,
           assessment_cooldown_seconds, status, is_demo, created_at,
           subject_key, language_codes, funding_source, curriculum_reference,
           curriculum_review_status, curriculum_note, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', 0, ?, ?, ?, 'CORPORATE', ?, 'PENDING_HUMAN_REVIEW', ?, ?)`,
      ).run(
        campaignId,
        sponsorId,
        cleanTitle,
        definition.subject,
        String(level).slice(0, 40),
        String(curriculum).slice(0, 40),
        cleanTopic,
        cleanDescription,
        rewardLabel,
        reward,
        cap,
        budget,
        threshold,
        Number(preQuestionCount),
        Number(postQuestionCount),
        Number(assessmentCooldownSeconds) || 20,
        nowIso(),
        definition.subjectKey,
        JSON.stringify([...new Set(selectedLanguages)]),
        curriculumReference || definition.curriculumReference,
        definition.curriculumNote,
        sponsorId,
      );

      const templateEn = definition.lessons.en;
      db.prepare(
        `INSERT INTO lessons (id, campaign_id, title, objectives, content, estimated_minutes, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        lessonId,
        campaignId,
        String(lessonTitle || templateEn.title).slice(0, 140),
        JSON.stringify(Array.isArray(lessonObjectives) && lessonObjectives.length ? lessonObjectives : templateEn.objectives),
        JSON.stringify(templateEn.content),
        definition.estimatedMinutes,
        nowIso(),
      );

      for (const language of selectedLanguages) {
        const copy = definition.localizations[language] || definition.localizations.en;
        const lessonCopy = definition.lessons[language] || definition.lessons.en;
        db.prepare(
          `INSERT OR IGNORE INTO campaign_localizations
            (campaign_id, language, title, description, topic, reward_label, review_status, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          campaignId,
          language,
          language === 'en' ? cleanTitle : copy.title,
          cleanDescription,
          language === 'en' ? cleanTopic : copy.topic,
          language === 'en' ? rewardLabel : `${reward} MB data`,
          language === 'en' ? 'ENGLISH_DRAFT_REVIEW_PENDING' : 'DRAFT_REQUIRES_HUMAN_REVIEW',
          nowIso(),
        );
        db.prepare(
          `INSERT OR IGNORE INTO lesson_localizations
            (lesson_id, language, title, objectives, content, review_status, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          lessonId,
          language,
          language === 'en' ? String(lessonTitle || templateEn.title).slice(0, 140) : lessonCopy.title,
          JSON.stringify(language === 'en'
            ? (Array.isArray(lessonObjectives) && lessonObjectives.length ? lessonObjectives : templateEn.objectives)
            : lessonCopy.objectives),
          JSON.stringify(lessonCopy.content),
          language === 'en' ? 'ENGLISH_DRAFT_REVIEW_PENDING' : 'DRAFT_REQUIRES_HUMAN_REVIEW',
          nowIso(),
        );
      }
    });
    return summary(campaignId, 'en');
  };

  const csvEscape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;

  const reportCsv = (campaignId, language = 'en') => {
    const campaign = summary(campaignId, language);
    const stats = campaign.stats;
    const txRows = transactions(campaignId);
    const events = ledger.list(campaignId);
    const lines = [];
    lines.push(['Section', 'Field', 'Value'].map(csvEscape).join(','));
    const addRow = (section, field, value) => lines.push([section, field, value].map(csvEscape).join(','));
    addRow('Campaign', 'Title', campaign.title);
    addRow('Campaign', 'Subject', campaign.subject);
    addRow('Campaign', 'Level', campaign.level);
    addRow('Campaign', 'Curriculum reference', campaign.curriculumReference);
    addRow('Campaign', 'Curriculum review status', campaign.curriculumReviewStatus);
    addRow('Campaign', 'Funding source', campaign.fundingSource);
    addRow('Campaign', 'Status', campaign.status);
    addRow('Campaign', 'Supported languages', campaign.languages.join('|'));
    addRow('Budget', 'Total MB', campaign.budget.totalMb);
    addRow('Budget', 'Reserved MB', campaign.budget.reservedMb);
    addRow('Budget', 'Issued MB', campaign.budget.issuedMb);
    addRow('Budget', 'Released MB', campaign.budget.releasedMb);
    addRow('Budget', 'Available MB', campaign.budget.availableMb);
    addRow('Outcomes', 'Learners enrolled', stats.enrolledLearners);
    addRow('Outcomes', 'Passed post-assessment', stats.passedLearners);
    addRow('Outcomes', 'Assessments completed', stats.assessmentsCompleted);
    addRow('Outcomes', 'Successful learners (rewards issued)', stats.successfulLearners);
    addRow('Outcomes', 'Pending / reconciliation', stats.rewardsInFlight + stats.reconciliationCount);
    addRow('Outcomes', 'Failed / expired', stats.failedTransactions);
    for (const event of events) {
      addRow('Ledger', `${event.id} ${event.event_type}`, `${event.amount_mb} MB · ${event.note || ''}`);
    }
    for (const transaction of txRows) {
      addRow('Transactions', transaction.id, `${transaction.status} · ${transaction.amountMb} MB · ${transaction.learnerName}`);
    }
    return lines.join('\r\n');
  };

  return {
    getCampaign,
    summary,
    list,
    detail,
    counts,
    learnerProgress,
    transactions,
    getCampaignSponsor,
    createCampaign,
    reportCsv,
  };
}
