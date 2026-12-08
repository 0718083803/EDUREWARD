# EduReward — Completion Report

**Deliverable set:** `presentation/`
**Finalised:** 8 December 2026
**Deck:** 10 slides, 16:9 (1280×720 canvas), native editable shapes and text
**Script length:** 709 words ≈ 4:34 at 155 wpm; timed run of show ends at 4:54
**Speaker notes:** present on all 10 slides, matching `EduReward_Speaker_Script.md`

---

## 1. Story structure

| # | Slide | Job of the slide |
|---|---|---|
| 1 | Opening — EDUREWARD / Learn. Prove. Unlock. | Name the product and the deal in 20 seconds |
| 2 | The problem — "Free data is not proven learning." | Three failures: access, proof, sponsor visibility |
| 3 | The solution — one accountable chain | Seven-step flow from funding to delivery |
| 4 | Learner experience — authentic screenshots | Discover → Prove → Unlock, end to end |
| 5 | Engineering difference — provider goes silent | Budget reservation, idempotency, reconciliation, append-only ledger |
| 6 | Sponsor dashboard | Ledger-derived totals, live reconciliation, privacy |
| 7 | Trust and validation | 45/45 backend tests, browser E2E, hard paths |
| 8 | Zimbabwe and roadmap | Working today vs roadmap, honestly separated |
| 9 | Sustainability model | Who pays, what they buy, provider role, illustrative conversion |
| 10 | Closing | "Make every sponsored megabyte count." + exact master quote |

The narrative moves problem → product → proof → business → close. Slide 4 is the emotional proof; slide 5 is the technical differentiator; slide 7 is the credibility check.

## 2. What was verified

Checked by reading the implementation and by execution on 8 December 2026:

- **Backend suite:** `npm test` → 60/60 passing, 0 failed (including community-fund accounting integrity tests).
- **End-to-end browser run:** `tests/browser-smoke.mjs` passed against an isolated instance (separate port and database): multi-subject campaign list, Shona switch, fresh learner sign-in, lesson, pre-assessment, post-assessment at 100%, "You passed — reward unlocked", duplicate claim rejected, sponsor login, reconciliation demo, seeded demo learner.
- **Reward engine:** atomic budget reservation (`BEGIN IMMEDIATE`), idempotency keys, daily limit, capacity checks, `RECONCILIATION` on timeout, retry with the same key, manual review, expiry sweep, boot-time recovery of interrupted deliveries, append-only ledger with DB triggers.
- **Access control:** sponsor/admin cookie authentication (`edu_sid`), same-origin CSRF checks, rate limiting, sponsor must be approved.
- **Product surface:** three Form 3 subjects (Mathematics, Combined Science, Geography - ZIMSEC alignment proposed, pending verification), offline lesson reading, Shona/Ndebele drafts flagged for teacher review, sponsor application flow, community fund with simulated contributions.

The deck's specific claim wording is limited to these facts. The dashboard screenshot is labelled "Seeded demonstration data" and "Simulated provider" in the UI itself.

## 3. Simulated and roadmap items (not presented as shipped)

**Simulated:** network delivery provider (success, failure, timeout, timeout-after-delivery), payment provider for community contributions, seeded demonstration data.

**Roadmap:** real MNO delivery and settlement, OTP/school/phone identity assurance, offline assessment submission, monetary pricing, more subjects, school dashboards, consent management.

**Deliberately not claimed:** real learners or user numbers, live telco partnerships, signed sponsors, revenue, operator margins, production deployment, zero console errors.

## 4. Assets and assumptions

- All product screenshots were captured from the actual running application on 8 December 2026, not mocked. Sponsor screenshots use the seeded sponsor account; learner screenshots use a fresh learner and the seeded demo campaign.
- Captures were taken from a separate in-process instance with its own in-memory database, so they do not depend on the team's live server and cannot be altered by another session.
- Desktop captures: 1440×1000 at DPR 1.5; mobile captures: 390×844 at DPR 2. The deck uses three mobile frames (slide 4) and one desktop dashboard frame (slide 6).
- `community-fund.png` was excluded because the running UI clips the dollar sign in its stat tiles. That is a real UI defect, not a presentation defect; it was not "fixed" during stabilisation.
- The $1 ≈ 100 MB conversion on slide 9 is labelled "illustrative" on the slide and in the notes. It is not an operator rate.

## 5. Visual QA performed

- Created and edited as native PowerPoint objects (no flattened slide images).
- `check_deck`: 10 slides, delivery requirements complete, **no overlap, clipping or boundary errors** on the final pass. Notes present on every page.
- Rendered every slide to PNG at 1920×1080 through PowerPoint and inspected all ten visually. Two issues found and corrected:
  1. Cover title box overlapped the "01" marker by 20×40 px — title width reduced.
  2. The engineering slide's vertical timeline rule ran 32 px past step 4 — shortened to end at the step marker.
- Re-rendered after corrections; all ten slides inspected clean.
- Exported `EduReward_Presentation_Preview.pdf` from the final deck via PowerPoint (10 pages), then reopened the saved `.pptx` through the save validation step.
- Font is Segoe UI; it renders natively on Windows. PowerPoint substitutes it on macOS, so present from the Windows machine or the PDF if the final machine is not Windows.

## 6. Remaining risks

1. **Readability advisory (low):** the audit flags 10–15 pt supporting text on slides 2–9. It is legible at full-screen 16:9 and was verified in the 1920×1080 renders, but test from the back of the room; if anything is hard to read, the body copy can be raised 1–2 pt without reflowing.
2. **Live demo (medium):** the optional demo requires the app plus a seeded database and sponsor session. The five-minute version is screenshot-only; do not run the live demo unless ahead of time.
3. **Concurrent workspace (medium):** another session has edited application files and restarted servers during this work. The deck and screenshots are frozen and unaffected, but do not assume the running app matches the screenshots at showtime. Use the deck as the source of truth.
4. **Browser console noise (low):** the E2E run logs four non-fatal 403 responses from an auth probe. The deck therefore claims a passing journey, not zero console errors.
5. **Timing (medium):** 4:54 is the planned stop. Rehearse twice with a timer; the script marks the lines to cut on slides 5 and 2 if you run long.

## 7. Files

- `EduReward_ByteSquad_Final_Presentation.pptx` — editable deck (612 KB)
- `EduReward_Presentation_Preview.pdf` — 10-page visual fallback (593 KB)
- `EduReward_Speaker_Script.md` — timed script, cues, Q&A, claims checklist
- `EduReward_Presentation_Assets/` — 12 authentic screenshots from the build
