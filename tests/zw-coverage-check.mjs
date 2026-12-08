/* Verify every Zimbabwe-pack pool item is reachable through the learner
   assessment generator (the same code path the learner journey uses). */
import { generateQuestions } from '../server/content/questionBank.js';
import { SCIENCE_QUESTIONS } from '../server/content/scienceQuestions.js';
import { GEOGRAPHY_QUESTIONS } from '../server/content/geographyQuestions.js';

const NEW_SCIENCE = ['sci_maize_chloroplast', 'sci_bread_yeast', 'sci_boiling_well_water', 'sci_malaria_single_cell'];
const NEW_GEO = ['geo_drought_response', 'geo_southern_summer', 'geo_zambezi_route', 'geo_rainfall_variability'];

// Pool items are drawn by seed; map generated prompts back to pool ids per language.
const idByPrompt = new Map();
for (const q of SCIENCE_QUESTIONS) idByPrompt.set(`S:${q.prompt.en}`, q.id);
for (const q of GEOGRAPHY_QUESTIONS) idByPrompt.set(`G:${q.prompt.en}`, q.id);

const seen = new Set();
for (let seed = 1; seed <= 120; seed += 1) {
  for (const [subject, prefix] of [['COMBINED_SCIENCE', 'S'], ['GEOGRAPHY', 'G']]) {
    for (const q of generateQuestions(10, { subjectKey: subject, language: 'en', seed })) {
      const id = idByPrompt.get(`${prefix}:${q.prompt}`);
      if (id) seen.add(id);
    }
  }
}

const missingScience = NEW_SCIENCE.filter((id) => !seen.has(id));
const missingGeo = NEW_GEO.filter((id) => !seen.has(id));
console.log('distinct pool items served across 240 seeded draws:', seen.size);
console.log('new science items never served:', missingScience.length ? missingScience : 'none');
console.log('new geography items never served:', missingGeo.length ? missingGeo : 'none');
console.log(missingScience.length + missingGeo.length === 0 ? 'COVERAGE: PASS — every new Zimbabwe item is reachable in the learner journey' : 'COVERAGE: FAIL');
