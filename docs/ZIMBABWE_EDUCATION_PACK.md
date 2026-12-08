# Zimbabwe Education Pack — EduReward

**Phase 1 deliverable** · 8 December 2026
**Scope:** make the existing educational experience genuinely Zimbabwe-centric while preserving the reward engine, accounts, campaign architecture, scoring and database records.

---

## 1. Principles applied

1. **Concept first, context second.** New content teaches the same topic as before (linear equations; cell biology; weather and climate) through Zimbabwean farming, market, household, water and energy contexts.
2. **Topic coherence.** The Combined Science campaign remains cell biology and Geography remains weather/climate, so new items stay within the advertised topic rather than becoming a mixed-subject quiz.
3. **Honest curriculum labelling.** No ZIMSEC syllabus code, paper reference or official objective list is claimed. Lesson metadata says “topic-level mapping only” and “proposed supplementary activity; teacher review pending”.
4. **Honest localisation.** English is the authoring language. Shona and Ndebele are structured drafts marked `DRAFT_REQUIRES_HUMAN_REVIEW`; the learner sees a draft-translation notice. No native-speaker or professional validation is claimed.
5. **Additive change.** Existing learners, progress, attempts, reward transactions, sponsors and community-fund records are preserved. Content reach is handled by a versioned, idempotent data migration for seeded demo campaigns.

---

## 2. What changed

| Area | File | Change |
|---|---|---|
| Lesson content | `server/content/curriculum.js` | Existing three lessons extended in en/sn/nd with Zimbabwe examples, connections and local data. Original sections were retained. |
| Curriculum metadata | `server/content/curriculum.js` | Topic-level references and “proposed supplementary activity” notes for all three campaigns. No syllabus codes. |
| Campaign descriptions | `server/content/curriculum.js` | en/sn/nd descriptions now name local contexts and state that teacher review is pending. |
| Lesson illustrations | `public/lesson-assets/` | Three original SVG diagrams: balance model, plant/animal cell comparison, Zimbabwe altitude/relief-rainfall schematic. No stock photographs. |
| Maths question bank | `server/content/questionBank.js` | 4 new parameterised Zimbabwe context families; 12 → 16 families. Existing families untouched. |
| Science question bank | `server/content/scienceQuestions.js` | 6 new Zimbabwe-context cell-biology items; 12 → 18 questions. Existing questions untouched. |
| Geography question bank | `server/content/geographyQuestions.js` | 7 new Zimbabwe-context weather/climate/water items; 12 → 19 questions. Existing questions untouched. |
| Learner welcome | `src/pages/LearnerHome.tsx` | “Made for Zimbabwe” panel with subject chips and honest review wording; hero description now uses the selected language. |
| Draft-translation disclosure | `src/pages/LessonPage.tsx` | A visible draft notice appears for Shona/Ndebele lessons; a curriculum-review note appears while alignment is pending. |
| Existing database upgrade | `server/database/zimbabwePack.js` | Versioned migration `zimbabwe_education_pack_v1` refreshes only the three seeded demo campaigns/lessons and records itself in `schema_migrations`. |
| Tests | `tests/zimbabwe-content.test.js`, `tests/zimbabwe-migration.test.js` | Pool integrity, language coverage, local context, generated-maths consistency, migration refresh and record preservation. |

### 2.1 Mathematics lesson additions

The existing lesson (golden rule, step-by-step method, Examples 1–4) is retained. Added:

- Worked example: **1,250 kg maize harvest**, 150 kg kept for the household, packed into 50 kg bags → `50b + 150 = 1250`, `b = 22`.
- Worked example: **tomato crates at a market** with transport cost → `8x − 12 = 92`, `x = 13`.
- A note that prepaid electricity units, water-tank levels and commuter fares use the same method; prices in examples are illustrative and assessment questions supply their own values.
- An original balance-scale diagram (`linear-equations-balance.svg`) tied to `4x + 7 = 31`.

The 4 new assessment families use Mazowe maize bags, kombu fares, Gweru rainfall records and a Bulawayo school trip. All generate fresh numbers and full worked explanations.

### 2.2 Combined Science lesson additions

The existing cell-structure lesson is retained. Added a “Zimbabwe connections: maize, water and energy” section covering:

- Chloroplasts in maize leaves and root-hair cells absorbing water/minerals.
- Why untreated well/borehole water is boiled (and why cloudy water should be filtered first).
- The difference between a solar panel (light → electrical energy) and a chloroplast (light → chemical energy in food).

Added assessment items: maize-leaf chloroplast, yeast in bread, boiling well water, malaria/Plasmodium, root-hair surface area and solar-panel energy conversion. The plant/animal cell diagram is an original labelled SVG.

### 2.3 Geography lesson additions

The existing weather/climate lesson is retained. Added “Zimbabwe: rainfall, rivers and farming” covering:

- Main rainy season (November–March), uneven rainfall and the Eastern Highlands/Central Highveld/Lowveld contrast.
- Relief rainfall: moist easterly air rises, cools, condenses and falls as rain; leeward areas are drier.
- The Zambezi (northern border, Victoria Falls, Kariba hydroelectricity), Limpopo, Save, irrigation and drought risk.
- A crop-choice example: maize in wetter areas; sorghum/millet and irrigation in drier Lowveld areas; forecasts reduce but do not remove risk.

Added assessment items: Masvingo seasonal-forecast response, southern-hemisphere seasons, Zambezi course, year-to-year rainfall variability, relief rainfall, Lake Kariba/Zambezi and Lowveld irrigation.

---

## 3. Content and curriculum mapping

No official ZIMSEC syllabus document was present in the repository, so **no code-level alignment is asserted**. The mappings below are topic-level and must be checked by a Zimbabwean subject teacher.

| Subject / campaign | Topic | New content focus | Mapping status |
|---|---|---|---|
| Mathematics (`cmp_form3_maths_demo`) | Linear equations | Forming and solving `ax + b = c`; harvest, market, transport, rainfall, school-trip contexts | Proposed supplementary activity; introductory Form 3 algebra topic fit. Syllabus wording/codes unverified. |
| Combined Science (`cmp_form3_science_demo`) | Cells as the basic unit of life | Chloroplasts/photosynthesis, root-hair absorption, micro-organisms and water safety, solar vs chloroplast energy conversion | Proposed supplementary activity; introductory cell-biology fit. Practical requirements unverified. |
| Geography (`cmp_form3_geography_demo`) | Weather and climate | Rainfall seasonality and variability, relief rainfall/Eastern Highlands, rivers/Kariba, drought and crop choice, irrigation | Proposed supplementary activity; introductory weather/climate and water-resource fit. Map detail and local terminology need teacher review. |

**Facts used:** Mazowe, Masvingo, Gweru, Bulawayo, Harare, Chiredzi and the Eastern Highlands are real places; the Zambezi forms Zimbabwe’s northern border and is dammed at Kariba; the Limpopo and Save are real rivers; Zimbabwe lies in the southern hemisphere; maize is a staple crop and sorghum/millet are drought-tolerant options. Approximate altitude bands in the schematic are labelled “approx.” and the diagram is marked “SCHEMATIC, NOT TO SCALE”. No textbook passages were copied.

---

## 4. Language coverage report

| Layer | English | Shona | Ndebele | Status |
|---|---|---|---|---|
| Campaign titles/descriptions | ✔ | ✔ | ✔ | sn/nd drafts; teacher review pending |
| Lesson titles/objectives/content | ✔ | ✔ | ✔ | sn/nd drafts; draft notice shown in UI |
| New maths families | ✔ | ✔ | ✔ | all three languages; draft |
| New science items | ✔ | ✔ | ✔ | all three languages; draft |
| New geography items | ✔ | ✔ | ✔ | all three languages; draft |
| Welcome panel and draft notices | ✔ | ✔ | ✔ | UI strings present in all three |
| Language preference | — | saved in `localStorage` | saved in `localStorage` | verified after reload |

Notes:

- No silent machine translation is presented as reviewed content. Non-English lessons show: “This lesson is a draft translation and has not been reviewed by a subject teacher. The English version is the reference if any wording is unclear.”
- Review statuses remain `ENGLISH_DRAFT_REVIEW_PENDING`, `DRAFT_REQUIRES_HUMAN_REVIEW` and are returned by the API/offline manifest.
- The Shona/Ndebele nav labels were shortened (for example “Mibairo”, “Dasibhoro”, “Nharaunda”) to reduce header wrapping from longer translations.
- **No translation is claimed to be professionally validated.** Human review by Zimbabwean subject teachers remains an open gap.

---

## 5. Database migration and preservation

`applyZimbabweEducationPack(db)` (in `server/database/zimbabwePack.js`) runs after seeding in both `createDb` and `resetDb`:

1. If `schema_migrations.id = 'zimbabwe_education_pack_v1'` exists, it is a no-op.
2. Otherwise it updates only campaigns/lessons whose ids are in the seeded `CAMPAIGN_LIST` **and** whose `campaigns.is_demo = 1`.
3. It updates descriptive content and localisations; it does **not** change reward amount, capacity, budget, pass threshold, question counts, sponsor, status or ids.
4. Learner rows, lesson completions, assessment sessions/attempts, reward transactions, ledger rows, sponsor accounts and community-fund rows are untouched.
5. Sponsor-created campaigns keep their own template snapshot; no live sponsor campaign is rewritten.
6. A migration test proves learner progress and an `ISSUED` reward transaction survive, the original Mathematics sections remain in the refreshed lesson, and a second run is idempotent.

For a brand-new database, seeding already writes the current pack and the migration simply records the version.

---

## 6. Verification

All checks below were executed on 8 December 2026 against this working tree.

| Check | Result |
|---|---|
| Existing + new unit/integration suite (`npm test`) | **60/60 pass** (50 pre-existing engine/expansion/offline tests + 8 content-integrity + 2 migration tests) |
| Frontend production build (`npm run build`) | **Pass**; only the pre-existing >500 kB chunk-size warning |
| Browser journey, isolated server + temp DB (`audit/zimbabwe-pack/verify.mjs`) | **14/14 checks pass** |
| All three subject lessons | Zimbabwe section found; lesson image loaded (`naturalWidth > 0`); no horizontal overflow at 1440 px |
| Mobile 390 × 844 | All three lessons no horizontal overflow |
| Mobile 320 × 568 | Mathematics lesson no horizontal overflow |
| Language switching | Shona selection persists after reload; Shona lesson shows draft notice; Ndebele geography lesson shows draft notice and local context |
| Expected auth guard | Unauthenticated sponsor dashboard requests returned 403; no learner-journey console/page errors |
| Screenshots | `audit/zimbabwe-pack/screenshots/` (`01`–`06`) |
| Evidence JSON | `audit/zimbabwe-pack/results.json` |

Browser checks cover content/layout/language. Server-side scoring, eligibility, duplicate-claim protection, budget/capacity limits, reconciliation, RBAC and community-fund accounting are covered by the existing 45 tests plus the audit evidence already in the repository; they were not re-implemented for this phase and the reward engine was not modified.

---

## 7. Remaining gaps / next steps

1. **Human review** of all Shona/Ndebele lesson and question text by Zimbabwean subject teachers; remove no draft labels until then.
2. **Official syllabus verification**: obtain current ZIMSEC documents and replace topic-level “proposed supplementary” notes with verified objective references. Do not invent codes in the meantime.
3. **Deeper topics**: solar home systems, water purification and soil/agriculture are introduced as connections inside cells/geography lessons, not as standalone campaigns. Separate campaigns would need new topic definitions and review.
4. **More illustrations** (maize bag packing, solar home system, river map) could strengthen the examples; only three diagrams were added.
5. **Sponsor-created campaigns** use the content snapshot at creation time; they do not receive this pack automatically.
6. **Build chunk size** remains above Vite’s warning threshold; pre-existing and unrelated to this phase.

---

## 8. Phase 2 safety statement

The reward engine, scoring, eligibility rules, transaction/reconciliation flow, auth, sponsor scope and community-fund accounting were not modified. Existing records are preserved, the content migration is additive and idempotent, and all 60 tests plus the 14 browser checks pass. The application is safe to proceed to Phase 2, provided the draft-translation labels and “teacher review pending” wording remain until human review actually happens.
