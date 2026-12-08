/**
 * Zimbabwe content pack integrity tests.
 * Verifies: pool structure, language completeness, local-context presence,
 * deterministic generation correctness, and cross-language option integrity.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateQuestions } from '../server/content/questionBank.js';
import { SCIENCE_QUESTIONS } from '../server/content/scienceQuestions.js';
import { GEOGRAPHY_QUESTIONS } from '../server/content/geographyQuestions.js';

const LANGS = ['en', 'sn', 'nd'];

function assertQuestionShape(q, label) {
  assert.ok(q.id, `${label}: id present`);
  for (const lang of LANGS) {
    assert.ok(q.prompt && typeof q.prompt[lang] === 'string' && q.prompt[lang].length > 5, `${label}: ${lang} prompt present`);
    const opts = q.options?.[lang];
    assert.ok(Array.isArray(opts) && opts.length >= 2, `${label}: ${lang} options present`);
    assert.equal(
      new Set(opts).size,
      opts.length,
      `${label}: ${lang} options unique`,
    );
    assert.ok(q.explanation && typeof q.explanation[lang] === 'string' && q.explanation[lang].length > 5, `${label}: ${lang} explanation present`);
    const correct = q.options[lang]?.[q.correctIndex];
    assert.ok(correct, `${label}: correct answer exists in ${lang} options`);
  }
  assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3, `${label}: correctIndex in range`);
}

test('science pool: unique ids and complete en/sn/nd structure', () => {
  const ids = SCIENCE_QUESTIONS.map((q) => q.id);
  assert.equal(new Set(ids).size, ids.length, 'science question ids unique');
  SCIENCE_QUESTIONS.forEach((q) => assertQuestionShape(q, `science ${q.id}`));
});

test('geography pool: unique ids and complete en/sn/nd structure', () => {
  const ids = GEOGRAPHY_QUESTIONS.map((q) => q.id);
  assert.equal(new Set(ids).size, ids.length, 'geography question ids unique');
  GEOGRAPHY_QUESTIONS.forEach((q) => assertQuestionShape(q, `geography ${q.id}`));
});

test('science pool includes Zimbabwe-context cell biology items', () => {
  const en = SCIENCE_QUESTIONS.map((q) => q.prompt.en.toLowerCase());
  const zw = en.filter((p) => /maize|bread|well|borehole|malaria/.test(p));
  assert.ok(zw.length >= 3, `expected >=3 Zimbabwe-context science prompts, found ${zw.length}: ${zw.join(' | ')}`);
});

test('geography pool includes Zimbabwe-context weather/climate items', () => {
  const en = GEOGRAPHY_QUESTIONS.map((q) => q.prompt.en);
  const zw = en.filter((p) => /Masvingo|Zambezi|southern hemisphere|from one year to the next/i.test(p));
  assert.ok(zw.length >= 3, `expected >=3 Zimbabwe-context geography prompts, found ${zw.length}`);
});

test('math bank generates Zimbabwe-context word problems', () => {
  const seen = [];
  for (let seed = 1; seed <= 40; seed += 1) {
    const qs = generateQuestions(6, { subjectKey: 'MATHEMATICS', language: 'en', seed });
    seen.push(...qs.map((q) => q.prompt));
  }
  const zw = seen.filter((p) => /Mazowe|kombu|Gweru|Bulawayo/.test(p));
  assert.ok(zw.length >= 4, `expected the Zimbabwe templates to appear across seeds, found ${zw.length}: ${[...new Set(zw)].slice(0, 3).join(' | ')}`);
});

test('generated math questions are self-consistent (correct answer justified by explanation)', () => {
  for (let seed = 100; seed <= 130; seed += 1) {
    const qs = generateQuestions(10, { subjectKey: 'MATHEMATICS', language: 'en', seed });
    for (const q of qs) {
      assert.equal(q.options.length, 4, `seed ${seed}: four options`);
      assert.ok(q.correctIndex >= 0 && q.correctIndex < 4, `seed ${seed}: correctIndex in range`);
      const correct = q.options[q.correctIndex];
      assert.ok(
        q.explanation.includes(correct) || /^\d+$/.test(correct),
        `seed ${seed}: explanation should justify the correct answer "${correct}" — got "${q.explanation}"`,
      );
    }
  }
});

test('generated questions respect the requested language (en/sn/nd)', () => {
  for (const lang of LANGS) {
    const qs = generateQuestions(10, { subjectKey: 'COMBINED_SCIENCE', language: lang, seed: 7 });
    for (const q of qs) {
      assert.ok(q.prompt.length > 5, `${lang}: prompt rendered`);
    }
    if (lang !== 'en') {
      const en = generateQuestions(10, { subjectKey: 'COMBINED_SCIENCE', language: 'en', seed: 7 });
      const differing = qs.filter((q, i) => q.prompt !== en[i]?.prompt).length;
      assert.ok(differing >= 9, `${lang}: expected localized prompts (got ${differing}/10 differing from English)`);
    }
  }
});

test('pool growth preserved topic fit: science stays cell biology, geography stays weather/climate', () => {
  const scienceZw = SCIENCE_QUESTIONS.filter((q) => /maize|bread|well|borehole|malaria/.test(q.prompt.en.toLowerCase()));
  const biologyTerms = /(cell|chloroplast|fungus|organism|parasite|nucleus|photosynthesis)/i;
  scienceZw.forEach((q) => assert.ok(biologyTerms.test(q.prompt.en + ' ' + q.explanation.en), `${q.id} should stay within the cell-biology topic`));
  const geographyZw = GEOGRAPHY_QUESTIONS.filter((q) => /Masvingo|Zambezi|southern hemisphere|one year to the next/i.test(q.prompt.en));
  const climateTerms = /(rain|season|sun|ocean|river|average|forecast|hemisphere)/i;
  geographyZw.forEach((q) => assert.ok(climateTerms.test(q.prompt.en + ' ' + q.explanation.en), `${q.id} should stay within the weather/climate topic`));
});
