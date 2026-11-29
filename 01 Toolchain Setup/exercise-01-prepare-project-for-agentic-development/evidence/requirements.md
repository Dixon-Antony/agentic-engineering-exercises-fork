Requirements questioning for the request: "Add a Needs Attention filter for important cases. Support should see the cases they need to act on first." Produced with `/grill-with-docs`, which composes `grilling` and `domain-modeling`, on 2026-11-30. The learner answered as the engineer. No product owner was available. Grilling ended after round 1 because every remaining branch depends on product decisions. No product term was resolved, so no `docs/GLOSSARY.md` or ADR was created, and nothing was implemented.

Paths are relative to `agent-setup-app/`.

## Known facts

Each fact below is read from the source. None of them is a decision.

**Data model**

- `src/types.ts:1`: case statuses are `new`, `triaged`, `waiting` and `blocked`. There is no closed or resolved status.
- `src/types.ts:5`: severities are `low`, `medium`, `high` and `critical`.
- `src/types.ts:7-18`: `SupportCase` carries `segment`, `severity`, `status`, `ownerTeam`, `lastActivityHours`, `revenueRiskUsd` and `tags`. No field records who holds the next action.
- `src/types.ts:20-25`: `QueuePolicy` has four fields: `staleAfterHours`, `criticalRevenueFloor`, `defaultOwner` and `restrictedTags`.

**Router signals**

- `src/services/caseRouter.ts:11-13`: `getRoutingHint` derives three signals from the policy it is given:
  - `restricted`: the case has a tag listed in `restrictedTags`.
  - `stale`: `lastActivityHours >= staleAfterHours`.
  - `revenueCritical`: `revenueRiskUsd >= criticalRevenueFloor`.
- `src/services/caseRouter.ts:3-8, 14`: `riskScore` is a severity weight plus two optional additions.
  - Severity weights: low 1, medium 2, high 4, critical 7.
  - Add 2 if the case is stale and 3 if it is revenue-critical.
  - `restricted` changes the action but not the score.
- `src/services/caseRouter.ts:16-36`: the action text depends on which branch applies.

  | Condition | Action |
  |---|---|
  | Restricted or revenue-critical, and stale | "Escalate with owner approval" |
  | Restricted or revenue-critical, not stale | "Keep with named owner" |
  | Self-serve and low severity | "Route to lifecycle queue" |
  | Otherwise, stale | "Refresh customer contact" |
  | Otherwise, not stale | "Continue standard triage" |

**Ordering and policy**

- `src/services/caseRouter.ts:39-45, 51-56`: `sortCasesForTriage` sorts by `riskScore` from highest to lowest. It computes that score with a private `defaultPolicyMirror`, not with a policy argument.
- `src/data/cases.ts:3-8`: the configured `queuePolicy` currently holds the same values as the mirror. These are 18 h, $75,000, `support-platform`, and the tags `billing-export` and `vip-contract`.
- **Suspected defect, recorded and not fixed (fixed inputs):** if `queuePolicy` changes, the triage order and the displayed hints will disagree.

**UI**

- `src/App.tsx:6, 9, 11`: the only filter is a single-select status filter. Its options are `all` plus the four statuses.
- `src/App.tsx:12-14`: visible cases are always sorted with `sortCasesForTriage`. So highest-risk-first ordering already exists within any filter.
- `src/App.tsx:27-28`: the header shows a count of visible cases.
- `src/App.tsx:52-64`: case cards show id, customer, severity, owner, action and summary. They don't show `riskScore`, tags, revenue risk or how long the case has been inactive.

**Product notes**

- `docs/support-notes.md:3`: customer support owns the status labels, and engineering teams own the ownership labels.
- `docs/support-notes.md:9`: a new feature request needs its own clarified acceptance criteria. The current UI text doesn't supply them.
- The terms "Needs Attention", "important" and "act on" don't appear anywhere in the source, docs or tests. `docs/GLOSSARY.md` doesn't exist.

**Tests**

- `tests/routing.test.mjs:13-40`: the tests cover these behaviours:
  - routing at the revenue boundary and the stale boundary
  - the default owner
  - the lifecycle queue
  - `sortCasesForTriage` not mutating the caller's array
- Missing coverage: no test checks ordering under a policy that differs from the mirror, and no test checks filtering.

**Sample cases under the configured policy** (`src/data/cases.ts:10-58`)

| Case | Status | Severity | Risk score | Signals | Action |
|---|---|---|---|---|---|
| CASE-1842 | blocked | critical | 12 | restricted, stale, revenue | Escalate with owner approval |
| CASE-1851 | waiting | high | 6 | restricted, stale | Escalate with owner approval |
| CASE-1847 | new | medium | 2 | none | Continue standard triage |
| CASE-1856 | triaged | low | 1 | none | Route to lifecycle queue |

## Questions

Round 1. "Type" says whether the product owner or the engineer owns the decision.

| # | Question | Type | Answer received |
|---|---|---|---|
| Q1 | Should product-meaning questions (Q2–Q5) be recorded as unresolved and owned by the support operations product owner, without being settled in this session? | Process | **Yes.** The engineer answers engineering questions only. |
| Q2 | What does "Needs Attention" mean? Are "Needs Attention", "important cases" and "cases they need to act on first" the same concept? Which rule qualifies a case? | Product | **Unanswered.** No product owner was available. Recorded as D1. |
| Q3 | Should the feature be a filter that hides other cases, an ordering that brings these cases to the top, or both? | Product | **Unanswered.** Recorded as D2. |
| Q4 | Who is "support" in "cases they need to act on"? Is it cases where the support agent holds the next action, or urgent cases regardless of the owning engineering team? | Product | **Unanswered.** Recorded as D3. |
| Q5 | Are any statuses excluded from Needs Attention regardless of signals? For example, does `waiting` CASE-1851 qualify? | Product | **Unanswered.** Recorded as D4. |
| Q6 | Should any Needs Attention rule read the `QueuePolicy` passed in, never `defaultPolicyMirror`? Should the mirror drift be recorded as a suspected defect and left unfixed? | Implementation | **Yes** to both. |
| Q7 | Should the rule live in `caseRouter.ts` as a public, pure function of `(item, policy)`, tested through the public router API rather than inline in `App.tsx`? | Implementation | **Accepted provisionally.** The exact seam is to be confirmed under the `tdd` workflow before any test is written. |

These questions were deferred to later rounds because they depend on D1 and D2:

- Whether the filter combines with the status filter or replaces it.
- What the visible-case count and the empty state show.
- Whether cards show why a case qualifies.
- Which thresholds apply, if the rule is a risk-score threshold.

## Unresolved decisions

**Product decisions.** The owner of each is the **support operations product owner**. The options listed are candidates only. None of them is a decision.

**D1: Meaning of "Needs Attention" (from Q2)**

- **Candidate options:**
  - (a) Any existing policy signal: stale, revenue-critical or restricted. This selects CASE-1842 and CASE-1851.
  - (b) Severity is `high` or `critical`. This selects the same two cases for a different reason.
  - (c) `riskScore` reaches a threshold that hasn't been chosen. This ignores restricted tags.
  - (d) Status-driven, for example `new` or `blocked`. This selects CASE-1842 and CASE-1847.
  - (e) A combination of these.
  - Also to decide: whether the three phrases in the request are one term.
- **Edge case to put to the owner:** CASE-1847 is `new` and nobody has touched it, but it has no risk signal.
- **Why it blocks:** without the qualifying rule, there is nothing to filter on and nothing to write an acceptance test against. Each candidate selects different cases.

**D2: Filter or ordering (from Q3)**

- **Candidate options:**
  - (i) A filter that hides cases that don't qualify.
  - (ii) An ordering that puts qualifying cases first and still shows the rest.
  - (iii) Both.
- **Note:** risk-ordering already exists (`src/App.tsx:12`). Under (ii), the change could be small, or nothing may need to change.
- **Why it blocks:** it decides whether the change is to the toolbar, to the sort order or to both, and it decides which follow-up questions apply.

**D3: Whose action "act on" refers to (from Q4)**

- **Candidate options:**
  - Urgent regardless of the owning team.
  - Only cases where support holds the next action. This would need data that doesn't exist today (`src/types.ts:7-18`).
- **Why it blocks:** the second option can't be computed from current fields and would need new data. The first can be built from existing signals.

**D4: Status exclusions (from Q5)**

- **Candidate options:**
  - No status is excluded.
  - Exclude `waiting`.
  - Exclude another set of statuses.
- **Note:** support owns the meaning of the status labels (`docs/support-notes.md:3`).
- **Why it blocks:** it changes which cases qualify, for example CASE-1851, so acceptance criteria can't be written until it's settled.

**Implementation decisions.** The engineer owns these.

- **I1: Policy source.** Resolved (Q6). The rule reads the passed `QueuePolicy`. The `defaultPolicyMirror` drift stays a recorded suspected defect.
- **I2: Seam.** Provisional (Q7). The direction is a public router function in `caseRouter.ts`. The exact seam is still open and will be confirmed with the engineer under `tdd` before any test. It also depends on D1 and D2 for its shape.
