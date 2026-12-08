# EduReward — Speaker Script

**Event:** Byte Squad · Hackathon Final 2026
**Deck:** `EduReward_ByteSquad_Final_Presentation.pptx` (10 slides, 16:9)
**Target runtime:** 4:54 hard stop, 5:00 limit
**Speaker:** one presenter, high-school team member

This script matches the speaker notes embedded in the deck word for word. Bracketed text is a stage direction, not spoken. The optional live demo is **not** included in the 4:54 timing — skip it unless you are ahead of schedule.

---

## Run of show

| Slide | Section | Start | End | Duration |
|---|---|---|---|---|
| 1 | Opening | 0:00 | 0:24 | 0:24 |
| 2 | The problem | 0:24 | 0:55 | 0:31 |
| 3 | The solution | 0:55 | 1:22 | 0:27 |
| 4 | Learner experience | 1:22 | 1:59 | 0:37 |
| 5 | Engineering difference | 1:59 | 2:47 | 0:48 |
| 6 | Sponsor dashboard | 2:47 | 3:17 | 0:30 |
| 7 | Trust and validation | 3:17 | 3:47 | 0:30 |
| 8 | Zimbabwe and roadmap | 3:47 | 4:15 | 0:28 |
| 9 | Sustainability model | 4:15 | 4:40 | 0:25 |
| 10 | Closing | 4:40 | 4:54 | 0:14 |

**Cue discipline:** advance the slide on the first sentence of each section, not at the end. Never read the slide. The audience reads faster than you speak.

---

## Slide 1 — Opening (0:00–0:24)

> Hi — we're Byte Squad. Every year, sponsors buy data bundles for learners, and then never know what that data did. EduReward changes the deal: sponsored data is released only when a learner proves what they learned. Learn, prove, unlock. In the next five minutes: the problem, the product, and the engine that makes it accountable.

*Stand still. Say "Learn, prove, unlock" as three separate beats, matching the three words on screen. Do not point at the title.*

---

## Slide 2 — The problem (0:24–0:55)

> Three things are broken. One: connectivity is the gate — a learner can have the lesson and still not afford the data to reach it. Two: a free bundle proves nothing — it cannot show who studied, who passed, or what changed. Three: sponsors cannot see outcomes — they can announce an allocation, but cannot trace it to a verified learner and a delivered reward. We are not shipping another giveaway. We are making the link accountable.

*Count the three problems on your fingers. Slow down on "not shipping another giveaway."*

---

## Slide 3 — The solution (0:55–1:22)

> Here is the chain. A sponsor funds a campaign with a fixed budget. The learner studies a Form 3 curriculum lesson — written for the Zimbabwean syllabus context, with formal ZIMSEC alignment still to be verified — then takes an assessment. The server — not the browser — scores it. Only a verified pass reserves budget. Then the reward is processed, and the sponsor sees the outcome. Seven steps, all persisted. The bottom line is the business: sponsors pay for outcomes, not downloads.

*Trace the pipeline left to right with an open hand. Land on the teal node when you say "server — not the browser."*

---

## Slide 4 — Learner experience (1:22–1:59)

> These are real screenshots from the build, not mockups. [Point left to right] A learner discovers a campaign — Form 3 maths, 50 megabytes. They read the lesson, then take ten questions; the pass mark is 60 percent. This learner scored 100 percent, and the reward is already issued: 50 megabytes, one attempt, a transaction ID, and a ledger timeline. Tap 'try claiming again' and the app returns the same transaction instead of paying twice. [Optional: run the claim against the live seeded learner.]

*Point at each phone as you name it: Discover, Prove, Unlock. Leave the last screenshot on screen for two seconds before advancing — it is the proof.*

---

## Slide 5 — The engineering difference (1:59–2:47)

> This is where most giveaway systems fail. When we send the reward to the provider, the response can be uncertain — the bundle may be delivered while the acknowledgement is lost. We never guess. Budget is reserved inside one immediate database transaction, with capacity checked inside that lock. Each claim gets one idempotency key. A timeout does not release budget; it moves to reconciliation with the reservation held. Reconciliation asks the provider what happened. If processed, we mark it issued without sending again. If there is no record, we retry with the same key. Only a confirmed failure releases the money. And the ledger is append-only — the database rejects updates and deletes, so the audit trail cannot be quietly rewritten.

*This is the technical heart. Slow down. Beat on "We never guess." Use the four numbered steps as your outline, not as a script to read. If you are behind, cut "If there is no record, we retry with the same key."*

---

## Slide 6 — Sponsor dashboard (2:47–3:17)

> This is the sponsor's view. Available, reserved, issued and released budget are all derived from the ledger — not typed in. They see learners enrolled, assessments completed, who passed, rewards issued, and what is stuck in reconciliation. Every transaction has a status, an attempt count and a provider reference. Phone numbers never appear. The sponsor buys outcomes and can see exactly what happened to the spend. [Optional: run the reconciliation demo.]

*Point to the big 9.5 GB / 150 MB / 5 of 200 figures. Then point to the reconciliation tile. Do not attempt to read the dashboard text aloud.*

---

## Slide 7 — Trust and validation (3:17–3:47)

> We tested the hard paths, not just the happy path. Forty-five of forty-five backend tests pass, and the browser end-to-end run covers sign-in, lesson, both assessments, issuance, duplicate claim and reconciliation. The suite includes failed assessments producing no reward, budget and capacity exhaustion, timeouts before and after delivery, retry exhaustion, expiry, and ledger totals matching transactions. The provider is simulated; the accounting and failure logic are real and tested.

*Say "forty-five of forty-five" clearly. Do not add a claim about uptime, users, or a live telco. The last sentence is the honesty clause — do not drop it.*

---

## Slide 8 — Zimbabwe and roadmap (3:47–4:15)

> Zimbabwe is the starting point, not a footnote. The prototype already covers three Form 3 subjects — maths, combined science and geography — written for the Zimbabwean curriculum context; formal ZIMSEC alignment is proposed and still needs syllabus verification. Shona and Ndebele copy exist but are labelled drafts pending teacher review. Lessons save for offline reading. Sponsors can apply, and there is a community fund with simulated contributions. Real network delivery, OTP identity checks, offline assessment submission and monetary pricing are roadmap, not claims.

*Left column is real, right column is future. Gesture to separate them. Do not blur "working today" and "roadmap."*

---

## Slide 9 — Sustainability model (4:15–4:40)

> The model is simple. Sponsors and a community fund put money into a campaign budget. That budget buys verified learner rewards. A mobile network delivers the bundle. EduReward is the accountability and reporting layer. In future, revenue could come from campaign management and enterprise reporting. We are not claiming operator rates, partnerships or revenue — the one-dollar-to-100-megabyte figure is an illustration, not a price.

*Follow the five boxes with your hand. Pause before "illustration, not a price." This is the slide judges will probe.*

---

## Slide 10 — Closing (4:40–4:54)

> So that is EduReward. Not free data — accountable data. Every megabyte tied to learning, and every reward accounted for. Make every sponsored megabyte count. Thank you — we are happy to take questions.

*Stop moving. Say the closing line, hold for one second, then invite questions. Do not advance past this slide.*

---

## Before you present

1. Open the file in PowerPoint, start **Presenter View**, and confirm notes are visible.
2. Test the projector at 16:9. The deck is 1280×720; it will scale cleanly.
3. Have the PDF preview open in a second window as a fallback.
4. Keep a clicker in hand. One click per slide, no animation build-ups.
5. Rehearse once with a timer. If you finish after 4:50, cut the lines marked in the script.
6. Do not run the live demo unless you are under 4:20 at slide 6. The screenshots are the evidence.

## If something breaks

- **Projector fails:** present from the PDF preview. Keep the same timing.
- **Live app fails:** skip the optional demo. Say "the screenshots are from the build" and continue.
- **You lose your place:** the footer number and the section eyebrow tell you where you are. Resume at the next section.
- **A judge challenges a claim:** answer only with the checked facts below.

## Questions you may get — honest answers

**"Is this integrated with a real mobile network?"**
No. Delivery uses a simulated provider with success, failure, timeout and timeout-after-delivery modes. The reward engine, ledger and reconciliation are real; the telco connection is the next integration.

**"How do you stop learners from cheating?"**
The server scores every attempt and owns the question keys; the browser never receives the answers. One attempt is recorded per assessment session, and a pass is required before a claim. Identity assurance — OTP plus school or phone ownership — is roadmap, so we do not claim it today.

**"Do sponsors see learner phone numbers?"**
No. Sponsor views exclude phone numbers. The dashboard shows aggregate and transaction-level outcomes, not personal contact data.

**"How do you know the money is not double-spent?"**
Budget is reserved inside one immediate database transaction, every claim has an idempotency key, and the ledger is append-only with database triggers rejecting updates and deletes. Duplicate claims return the existing transaction.

**"What does it cost?"**
We have not set a price. The $1 ≈ 100 MB figure is a planning illustration, not an operator rate or a confirmed margin. Revenue from campaign management and reporting is proposed, not earned.

**"What is actually built?"**
Three Form 3 subjects (maths, combined science and geography — written for the Zimbabwean curriculum context, ZIMSEC alignment proposed and pending verification), the learner journey, server-side assessment, reward issuance and reconciliation, sponsor and admin dashboards with authentication, an application flow, a community fund with simulated contributions, offline lesson reading, and Shona/Ndebele drafts awaiting teacher review.

## Claims checklist — never exceed these

- **Verified:** 60/60 backend tests pass (including community-fund accounting: credit-once purchases, idempotent duplicates, serialised affordability, allocation-aware reversals); end-to-end journey checks passed on 8 December 2026 (learner, sponsor, community fund, issuance + reconciliation); server-side scoring; atomic budget reservation; idempotency; reconciliation with startup recovery; append-only ledger; sponsor/admin authentication; three subjects; offline lesson reading; Shona/Ndebele drafts; sponsor application; community fund (simulated).
- **Proposed, not verified:** ZIMSEC syllabus alignment (content is curriculum-oriented; official syllabus mapping is pending).
- **Simulated:** connectivity provider, payment provider, community contributions, seeded demonstration data.
- **Roadmap:** real MNO delivery, OTP/school identity assurance, offline assessment submission, monetary pricing, more subjects, school dashboards and consent management.
- **Never claim:** live telco partnership, real users, revenue, operator margins, signed sponsors, or production deployment.

## Files

- `EduReward_ByteSquad_Final_Presentation.pptx` — editable deck, speaker notes on every slide
- `EduReward_Presentation_Preview.pdf` — visual fallback and review copy
- `EduReward_Presentation_Assets/` — authentic screenshots captured from the running prototype
