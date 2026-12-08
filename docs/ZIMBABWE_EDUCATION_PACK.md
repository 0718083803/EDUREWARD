# Zimbabwe Education Pack — EduReward

**Phase 1 deliverable** · 8 December 2026
**Scope:** make the educational experience genuinely Zimbabwe-centric — authentic contexts, honest curriculum labelling, three-language coverage — without touching the reward engine, accounts, or existing content.

---

## 1. Principles applied

1. **Concept first, context second.** Every new item teaches the same syllabus concept as before (linear equations; cell biology; weather & climate) with a Zimbabwean scenario wrapped around it.
2. **Topic coherence beats keyword matching.** The Science campaign's topic is *cell biology* and Geography's is *weather & climate*, so new items stay inside those topics. Suggested future topics (solar energy, water purification as standalone lessons) are listed in §7 rather than forcing foreign questions into a cells assessment.
3. **Honest labelling.** No invented ZIMSEC codes. English is the authoring language; Shona/Ndebele are structured drafts marked `DRAFT_REQUIRES_HUMAN_REVIEW` (the app already surfaces this notice to learners).
4. **Additive only.** No existing question, lesson or record was modified or deleted. Question banks are generated at runtime, so new items reach every assessment **without a database migration**.

---

## 2. What was added

| Subject | File | Added | Now in pool |
|---|---|---|---|
| Mathematics | `server/content/questionBank.js` | 4 parameterised template families | 9 → **13 families** |
| Combined Science | `server/content/scienceQuestions.js` | 4 questions | 12 → **16 questions** |
| Geography | `server/content/geographyQuestions.js` | 4 questions | 12 → **16 questions** |
| Learner UI | `src/pages/LearnerHome.tsx` + `src/i18n/translations.ts` | 1 welcome strip, translated | — |

Maths assessments draw 10 questions from the 13 families; PRE draws 6; Science/Geography assessments sample 6–10 of 16 — so Zimbabwe-context items now appear regularly in every learner's flow.

---

## 3. Content and curriculum mapping

**Mathematics — topic: linear equations (`ax + b = c`)**

| New family | Zimbabwe context | Concept (unchanged) | Mapping status |
|---|---|---|---|
| `maize bags` | Farmer near Mazowe packs a harvest into 50 kg bags; leftover kg | `50x + r = H` — forming and solving a linear equation from a word problem | Proposed supplementary activity; maps to algebra/word-problems objectives. Not syllabus-code verified. |
| `kombu fares` | Kombu conductor's takings after setting aside fuel money | `2x + b = F` | Proposed supplementary activity |
| `rainfall records` | Weather station near Gweru; monthly mm + one unusual shower | `rx + d = T` | Proposed supplementary activity |
| `school trip` | Bulawayo school collecting $3 per learner with a bus-hire reserve | `3x + b = S` | Proposed supplementary activity |

Each family generates fresh numbers every attempt, has four options with deduplicated distractors, and an explanation that shows the full working (`50x + 30 = 1,230; 50x = 1,200; x = 24`).

**Combined Science — topic: cell biology**

| New item (id) | Zimbabwe context | Concept | Mapping status |
|---|---|---|---|
| `sci_maize_chloroplast` | Green maize leaf | Chloroplast = site of photosynthesis | Proposed supplementary |
| `sci_bread_yeast` | Bread baking | Yeast is a single-celled fungus; CO₂ makes dough rise | Proposed supplementary |
| `sci_boiling_well_water` | Well/borehole water safety | Heat kills harmful micro-organisms (filter first, then boil) | Proposed supplementary |
| `sci_malaria_single_cell` | Malaria in the rainy season | Plasmodium is a single-celled parasite spread by female *Anopheles* mosquitoes | Proposed supplementary |

**Geography — topic: weather, climate and water resources**

| New item (id) | Zimbabwe context | Concept | Mapping status |
|---|---|---|---|
| `geo_drought_response` | Farmer in Masvingo hears a below-normal rainfall forecast | Adapting farm decisions to a seasonal forecast | Proposed supplementary |
| `geo_southern_summer` | Warm, wet Decembers vs cool, dry Junes | Earth's tilt drives the seasons (southern hemisphere) | Proposed supplementary |
| `geo_zambezi_route` | Victoria Falls, Kariba | Course of the Zambezi → Indian Ocean | Proposed supplementary |
| `geo_rainfall_variability` | Year-to-year rainfall swings | An average hides variability; use seasonal forecasts | Proposed supplementary |

**Facts used** (all verifiable, general knowledge): Mazowe/Masvingo/Gweru/Bulawayo as places; the Zambezi forms Zimbabwe's northern border and feeds Victoria Falls, is dammed at Kariba, and reaches the Indian Ocean through Mozambique; Zimbabwe is in the southern hemisphere; maize is the staple crop. **No syllabus codes, paper references or official objective lists were invented.**

---

## 4. Language coverage report

| Layer | English | Shona | Ndebele | Review status |
|---|---|---|---|---|
| New maths templates (4) | ✔ authored | ✔ structured draft | ✔ structured draft | `DRAFT_REQUIRES_HUMAN_REVIEW` (inherited system label) |
| New science questions (4) | ✔ authored | ✔ structured draft | ✔ structured draft | draft |
| New geography questions (4) | ✔ authored | ✔ structured draft | ✔ structured draft | draft |
| Welcome strip (`home.zwStrip`) | ✔ | ✔ | ✔ | draft |
| Existing UI + lessons | ✔ | unchanged | unchanged | as before |

Notes:
- All new items provide **all three languages** — there is no silent English fallback in the new content. Existing system fallbacks (`prompt[language] || prompt.en`) remain as a safety net.
- Shona/Ndebele text keeps technical terms in brackets where local usage varies (e.g. "Chiloroplasti", "I-cell wall"), following the existing convention documented in `curriculum.js`.
- **No translation is claimed to be professionally validated.** The app's existing draft-review notice (`LANGUAGE_REVIEW_NOTICE`) continues to tell learners this. Human review by Zimbabwean subject teachers remains an open gap (§7).
- Layout safety: the Shona welcome strip and mobile home were checked at 390 px — no horizontal overflow.

---

## 5. What was intentionally NOT done

1. **No new lessons.** Adding a lesson (e.g. "Maize, markets and money") touches `curriculum.js`'s CAMPAIGN_LIST and lesson localisation seeding; it only appears in freshly seeded databases and needs its own review pass. Documented as the next step.
2. **No solar/energy/soil questions** — they belong to future topics, not to a cells assessment. Topic coherence was preserved deliberately.
3. **No changes to**: reward eligibility, scoring, gating, accounts, sponsors, community fund, database schema (zero migrations required — questions generate at runtime).
4. **No country packs for other countries** — the pack structure (`content/curriculum.js` + per-subject banks + `subjectKey` routing in `generateQuestions`) is ready for a parallel country pack later, per the phase brief.

---

## 6. Verification

| Check | Result |
|---|---|
| Full unit suite (`node --test tests/`) | **53/53 pass** (45 pre-existing + 8 new content-integrity tests) |
| New content-integrity tests (`tests/zimbabwe-content.test.js`) | 8/8 pass: unique ids; complete en/sn/nd prompt/options/explanation; correct answer present in every language's options; ZW contexts present; generated maths self-consistent (explanation justifies the correct option across 310 seeded draws); language rendering respected; topic fit preserved |
| Baseline regression | 45/45 pre-existing tests still pass after content changes |
| Build | `npm run build` succeeds (pre-existing chunk-size warning only) |
| Live UI (headless browser) | Welcome strip renders in English and Shona (`zw-1-home-en.png`, `zw-2-home-sn.png`); no overflow in Shona or at 390 px (`zw-3-home-mobile.png`); a Geography assessment served a new Zimbabwe-context item live (`zw-5-geography-pre.png`) |
| Live API | `/api/health` OK; assessments generated for all three subjects after the change |
| Audit P0 fixes (carried over before this phase) | P0-1 public contribution 201 ✔ · P0-2 budget 10,000 → 11,000 MB after purchase ✔ · P0-3 crash → boot recovery ISSUED, no re-send ✔ · P0-4 CSV 200 ✔ (evidence: `audit/logs/p0-verification.json`, `p0-2-verification.json`) |

**Sampling note:** with a 16-item pool sampling 6, a given assessment draws a new Zimbabwe-context science item with ≈88% probability. One recorded draw did not include one (`zw-4-science-pre.png`) — expected variance, not a defect; the unit tests prove the items generate and score.

---

## 7. Remaining gaps / next steps

1. **Human review** of all Shona/Ndebele question and lesson text by Zimbabwean subject teachers (the app labels it as draft; do not remove that label until reviewed).
2. **New lesson(s)** per subject with Zimbabwean worked examples in the lesson body (requires CAMPAIGN_LIST + localisation seeding work).
3. **Future topic campaigns**: Energy (solar home systems), Water & sanitation, Soil & agriculture — the structure supports adding a `subjectKey` + definition per topic.
4. **Illustrations**: educational diagrams (maize bag packing, solar home system, rainfall map) would strengthen lessons; none added in this phase (no stock-photo substitutes were used, per brief).
5. **Curriculum verification**: obtain the official ZIMSEC syllabus documents and replace "proposed supplementary" mappings with verified objective references.
6. Chunk-size warning on build (JS bundle > 500 kB) — pre-existing; consider code-splitting later.

---

## 8. Phase 2 safety statement

Existing functionality is preserved: 45/45 pre-existing unit tests pass unchanged, the reward engine / ledger / auth / community systems were untouched by this phase (content files + one hero section + i18n keys only), the database schema needed **no migration**, and the audit's four P0 fixes are verified green. **The application is safe to proceed to Phase 2**, provided the P0 fixes are not reverted (see `EDUREWARD_FULL_APPLICATION_AUDIT.md` §M for the do-not-disturb list).
