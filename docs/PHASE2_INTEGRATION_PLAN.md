# Phase 2 Integration Plan — Community Learning Missions

**Status:** plan only (no implementation — per checkpoint directive)
**Goal:** time-boxed, community-funded learning challenges ("Missions") that reuse the existing systems rather than introducing a parallel product.

---

## 1. What a Mission is, in existing terms

A Mission is **a campaign with a community-fund sponsor, a start/end window, and an existing lesson + assessment sequence**. Nothing else.

| Mission concept | Existing system it reuses | Change required |
|---|---|---|
| Mission container | `campaigns` (sponsor_id = community fund, `funding_source='COMMUNITY'`) | Additive columns `starts_at`, `ends_at` via `migrateColumns` (same pattern as `subject_key`) |
| Mission curriculum | `lessons` + `lesson_localizations` (already localised en/sn/nd) | None — missions reference existing lessons |
| Proof of learning | `assessment_sessions` / `assessment_attempts` (server-side scoring, PRE/POST gating, cooldown) | None |
| Learner progress | `lesson_completions` + attempts | None — mission progress is an aggregation, not new state |
| Prize budget | `community_allocations` → data purchase → `campaigns.budget_mb` credit (Phase 1 fix) | None — allocation already references `campaign_id` |
| Reward eligibility | Reward engine (pass POST + capacity + budget + daily limit + idempotent issuance) | Additive window check only: claim/assessment-start additionally require `now` within `[starts_at, ends_at]` |
| Sponsor association | Community fund sponsor owns the mission; corporate co-funding via `MIXED` funding source + allocation rows | None |

**Key rule: every Mission check is an additional AND-condition on existing eligibility. Nothing that qualified before Phase 2 qualifies differently after it.**

## 2. New surface (small, additive)

1. **Data:** `campaigns.starts_at`, `campaigns.ends_at` (nullable TEXT ISO — NULL = not a time-boxed mission, preserving all existing campaigns).
2. **Backend:** window validation in `assessments.start` + `rewards.claim` (reuse `AppError` codes `MISSION_NOT_STARTED` / `MISSION_ENDED`); a `is_mission` derived flag or `missions` filter on the public campaigns list (query param, no new table).
3. **Admin/sponsor UI:** mission creation reuses the existing campaign-creation form with two date fields (community-fund sponsor role can already create campaigns).
4. **Learner UI:** a "Missions" section on the home page filtering the existing campaigns list; mission cards reuse the existing campaign card.
5. **Optional read-only leaderboard:** aggregate `assessment_attempts WHERE phase='POST' AND passed=1` per campaign — no new writes.

## 3. What must NOT change

- The reward state machine, idempotency keys, reconciliation and sweep behaviour (audit §M list).
- Server-side scoring and answer-key secrecy.
- Budget accounting invariants fixed in this checkpoint (credit-once, serialised affordability, allocation cap).
- Existing campaigns with `NULL` windows behave exactly as today.

## 4. Suggested sequence

1. Migration + window fields + window checks (+ tests for before/during/after boundaries).
2. Public missions listing (filter of existing list endpoint).
3. Mission creation in the admin/sponsor UI.
4. Learner "Missions" section + leaderboard (read-only aggregation).
5. Community-fund allocation flow to a mission (already works end-to-end — verified in this checkpoint).
