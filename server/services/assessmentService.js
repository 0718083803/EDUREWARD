import { AppError, nowIso, uid } from '../utils.js';
import { generateQuestions } from '../content/questionBank.js';
import { resolveLanguage } from '../content/curriculum.js';

export function createAssessmentService(db, rewards) {
  const getCampaign = (campaignId) => {
    const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(campaignId);
    if (!campaign) throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Campaign not found.');
    return campaign;
  };

  const getLearner = (learnerId) => {
    const learner = db.prepare('SELECT * FROM learners WHERE id = ?').get(learnerId);
    if (!learner) throw new AppError(404, 'LEARNER_NOT_FOUND', 'Learner not found.');
    return learner;
  };

  const sanitize = (questions) =>
    questions.map((question) => ({
      id: question.id,
      prompt: question.prompt,
      options: question.options,
    }));

  const start = ({ learnerId, campaignId, phase, language = 'en' }) => {
    const campaign = getCampaign(campaignId);
    getLearner(learnerId);
    const selectedLanguage = resolveLanguage(language);
    if (!['PRE', 'POST'].includes(phase)) {
      throw new AppError(400, 'INVALID_PHASE', 'Phase must be PRE or POST.');
    }
    if (campaign.status !== 'ACTIVE') {
      throw new AppError(409, 'CAMPAIGN_NOT_ACTIVE', 'This campaign is not accepting assessments.');
    }

    if (phase === 'POST') {
      const lessonDone = db
        .prepare('SELECT 1 AS ok FROM lesson_completions WHERE campaign_id = ? AND learner_id = ?')
        .get(campaignId, learnerId);
      if (!lessonDone) {
        throw new AppError(403, 'LESSON_REQUIRED', 'Complete the lesson before starting the post-assessment.');
      }
      const preDone = db
        .prepare(
          "SELECT 1 AS ok FROM assessment_attempts WHERE campaign_id = ? AND learner_id = ? AND phase = 'PRE' LIMIT 1",
        )
        .get(campaignId, learnerId);
      if (!preDone) {
        throw new AppError(403, 'PRE_REQUIRED', 'Complete the pre-assessment before starting the post-assessment.');
      }

      const lastPost = db
        .prepare(
          "SELECT created_at FROM assessment_attempts WHERE campaign_id = ? AND learner_id = ? AND phase = 'POST' ORDER BY created_at DESC LIMIT 1",
        )
        .get(campaignId, learnerId);
      if (lastPost) {
        const elapsed = (Date.now() - Date.parse(lastPost.created_at)) / 1000;
        const remaining = Math.ceil(campaign.assessment_cooldown_seconds - elapsed);
        if (remaining > 0) {
          throw new AppError(
            429,
            'ASSESSMENT_COOLDOWN',
            `Please wait ${remaining}s before a new post-assessment attempt.`,
            { retryAfterSeconds: remaining },
          );
        }
      }
    }

    const questions = generateQuestions(
      phase === 'PRE' ? campaign.pre_question_count : campaign.post_question_count,
      {
        subjectKey: campaign.subject_key || 'MATHEMATICS',
        language: selectedLanguage,
      },
    );
    const sessionId = uid('ses');
    db.prepare(
      'INSERT INTO assessment_sessions (id, learner_id, campaign_id, phase, questions, used, created_at, language) VALUES (?, ?, ?, ?, ?, 0, ?, ?)',
    ).run(sessionId, learnerId, campaignId, phase, JSON.stringify(questions), nowIso(), selectedLanguage);

    return {
      sessionId,
      phase,
      language: selectedLanguage,
      questions: sanitize(questions),
      passThreshold: campaign.pass_threshold,
      cooldownSeconds: campaign.assessment_cooldown_seconds,
      note: 'Questions are generated and scored on the server. Answers cannot be edited after submission.',
    };
  };

  const submit = ({ learnerId, sessionId, answers }) => {
    const session = db.prepare('SELECT * FROM assessment_sessions WHERE id = ?').get(sessionId);
    if (!session || session.learner_id !== learnerId) {
      throw new AppError(404, 'SESSION_NOT_FOUND', 'Assessment session not found.');
    }
    if (session.used) {
      throw new AppError(409, 'SESSION_USED', 'This assessment has already been submitted.');
    }
    const campaign = getCampaign(session.campaign_id);
    const questions = JSON.parse(session.questions);
    const submitted = answers && typeof answers === 'object' ? answers : {};

    const review = questions.map((question) => {
      const raw = submitted[question.id];
      const answerIndex = Number.isInteger(Number(raw)) && raw !== null && raw !== '' ? Number(raw) : -1;
      return {
        id: question.id,
        prompt: question.prompt,
        options: question.options,
        yourAnswer: answerIndex >= 0 ? question.options[answerIndex] ?? null : null,
        correctIndex: question.correctIndex,
        correctAnswer: question.options[question.correctIndex],
        isCorrect: answerIndex === question.correctIndex,
        explanation: question.explanation,
      };
    });

    const score = review.filter((item) => item.isCorrect).length;
    const total = review.length;
    const percentage = Math.round((score / total) * 100);
    const passed = percentage >= campaign.pass_threshold;
    const attemptId = uid('att');

    db.prepare(
      `INSERT INTO assessment_attempts
        (id, session_id, learner_id, campaign_id, phase, score, total, percentage, passed, answers, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      attemptId,
      sessionId,
      learnerId,
      session.campaign_id,
      session.phase,
      score,
      total,
      percentage,
      passed ? 1 : 0,
      JSON.stringify(submitted),
      nowIso(),
    );
    db.prepare('UPDATE assessment_sessions SET used = 1 WHERE id = ?').run(sessionId);

    const result = {
      attempt: {
        id: attemptId,
        phase: session.phase,
        score,
        total,
        percentage,
        passed,
        passThreshold: campaign.pass_threshold,
        createdAt: nowIso(),
      },
      review,
      reward: null,
      rewardDuplicate: false,
      rewardError: null,
    };

    // Reward eligibility is decided here, on the server, from the stored attempt.
    if (session.phase === 'POST' && passed) {
      try {
        const claim = rewards.claim({ learnerId, campaignId: session.campaign_id });
        result.reward = claim.transaction;
        result.rewardDuplicate = claim.duplicate;
      } catch (error) {
        if (error instanceof AppError) {
          result.rewardError = { code: error.code, message: error.message };
        } else {
          throw error;
        }
      }
    }

    return result;
  };

  const getAttempt = (attemptId, learnerId) => {
    const attempt = db
      .prepare('SELECT * FROM assessment_attempts WHERE id = ? AND learner_id = ?')
      .get(attemptId, learnerId);
    return attempt || null;
  };

  return { start, submit, getAttempt };
}
