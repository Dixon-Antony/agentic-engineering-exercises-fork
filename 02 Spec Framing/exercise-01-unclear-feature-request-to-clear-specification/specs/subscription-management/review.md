# Fresh Review: Self-Service Subscription Management

**Reviewed inputs**: `evidence/reviewed/spec.md`, `evidence/reviewed/clarifications.md`, `evidence/reviewed/requirements.md`, `evidence/reviewed/spec-review.md` (frozen draft), compared with `subscription-management-app/docs/feature-request.md`, `docs/stakeholder-notes.md`, `docs/billing-constraints.md` and `src/` (`types.ts`, `data/subscriptions.ts`, `services/subscriptionService.ts`, `App.tsx`).
**Reviewer**: fresh agent session, 2026-11-30. No frozen file, spec, ledger, checklist or application code was modified.

## Coverage

All 45 CHK items in `spec-review.md` were evaluated: 20 Satisfied, 25 Gap, 0 Not applicable. Per-item reasons are in `checklist-results.json`. Every Gap points to a REV finding below. Unresolved policy decisions are treated as unresolved. A Satisfied item means the requirement is well formed, or that the uncertainty is honestly recorded with an owner. It never means a provisional assumption (Q1 to Q5, Q12 to Q18) has been approved.

- **Authorization** (CHK001 to CHK006): The role matrix in FR-002, FR-003, FR-004 and FR-011 is mostly explicit, and viewers are read-only (FR-002, SC-004). Gaps:
  - The billing-admin cancellation that waits for owner confirmation has an incomplete lifecycle (REV-001).
  - Permission is re-checked only for FR-003 change types (REV-002).
  - The `ownerRole` interpretation in Q14 is contradicted by the spec's own multi-user scenarios (REV-003).
  - The first-release treatment of Enterprise accounts is undefined (REV-004).
  - The support agent role is undefined (REV-005).
- **Billing** (CHK007 to CHK014): The preview elements (FR-005) and the Finance/Support conflict (FR-007, Q2) are recorded well. Seat decreases are honestly left Open (FR-008, Q9). Gaps:
  - FR-006's "immediately" conflicts with the provider's accept-then-finalize behaviour (REV-006).
  - Preview invalidation is not testable (REV-007).
  - The next renewal date is not defined, and past stored dates also affect first-release proration (REV-008).
  - Proration is neither defined nor explicitly left to the provider (REV-009).
  - FR-009 does not require the no-refund statement (REV-010).
- **Pending changes** (CHK018 to CHK022): The blocked-second-attempt behaviour matches SC-005. The withdrawal rules in FR-011 are explicit and depend on the unverified provider capability in Q6. Gaps:
  - FR-010 depends on Open Q8 but is neither Blocked nor Conditional (REV-011).
  - The legacy free-text pending change (Northstar Clinic) is not addressed (REV-012).
  - A race between two concurrent confirmations, and the provider conflict response, are uncovered (REV-013).
- **Recovery** (CHK015 to CHK017, CHK023 to CHK028): The repeat paths in FR-014, the safe-message criteria in FR-015 and the FR-020 dependency on Open Q7 are recorded correctly. Gaps:
  - The state model has no transition rules, and Rejected vs Failed is undefined (REV-014).
  - It is undefined what makes two submissions the "same" confirmed change (REV-015).
  - Support needs are unspecified (REV-005).
  - The subscription state during retries conflicts with FR-006 (REV-006).
- **Scope** (CHK029 to CHK032): Included, deferred and excluded work is consistent with FR-018 and the story priorities. Nothing in the feature request is left unaddressed. Gap: "directed to support" is not testable (REV-016).
- **Measurability, boundaries, readiness** (CHK033 to CHK045):
  - Every unblocked FR has a scenario.
  - SC-001 is correctly left Open (Q11).
  - The ledger statuses, citations (spot-checked line by line against the sources), Clarifications/Assumptions wording and NEEDS CLARIFICATION markers are consistent.
  - Gaps: SC-004, SC-005 and SC-006 lack a measurement context (REV-017). No criterion covers scheduled-change accuracy (REV-018). Seat-count upper bounds are missing (REV-019). A mismatch between Readiness and the ledger (REV-011).
- **Observation (no finding; outside the Location rules)**: The frozen built-in checklist `requirements.md` has notes that are out of date relative to the frozen spec:
  - It counts 14 scenarios; the spec has 22.
  - It lists markers in Scope, FR-007 and FR-018, which have none.
  - It names FR-007, not FR-020, as Blocked.

  Its checkbox states are not affected. The author should refresh these notes when revising.
- **Readiness**: I agree with `Status: Needs decisions`. Six FRs are Blocked, nine are Conditional, 18 ledger questions are unconfirmed, and markers remain. Nothing in this review should be read as approval of Q1 to Q5 or Q12 to Q18.

## Findings

### REV-001: Billing-admin cancellation awaiting owner confirmation has an incomplete lifecycle
- Severity: Blocking
- Location: FR-004
- Concern: FR-004 introduces a pre-submission "Awaiting owner confirmation" state (Key Entities; US4 scenarios 3 and 4). Several parts of its lifecycle are undefined:
  - Whether it counts as the one pending change (FR-010) and whether it expires. These are recorded as Open in Q8.
  - Whether the requesting billing admin, or another billing admin, may withdraw it before the owner responds. FR-011 covers only submitted, scheduled changes.
  - What the owner sees when confirming: whether the FR-009 effective date, resulting price and no-refund statement apply at the owner's confirmation or the admin's request.
  - What record remains after a decline.

  This touches CHK001, CHK003, CHK018 and CHK020. The provisional Q1 rule is not approved, and Q8 must be decided before FR-004 can be tested end to end.

### REV-002: Permission re-check is required only for FR-003 change types
- Severity: Blocking
- Location: FR-003
- Concern: FR-003 requires permission to be re-checked at confirmation for upgrades, downgrades and seat changes only. No equivalent rule exists for:
  - an owner confirming or declining a billing admin's cancellation (FR-004), including when the requesting admin has lost their role in the meantime
  - a withdrawal (FR-011)
  - an owner's direct cancellation

  Cancellation is the most destructive action, yet it has the weakest re-check rule. The rule should state when authorization is evaluated for every action in the FR-002/FR-003/FR-004/FR-011 matrix (CHK004).

### REV-003: The `ownerRole` interpretation conflicts with the spec's multi-user scenarios
- Severity: Non-blocking
- Location: Q14
- Concern: The spec's requirements need several users with different roles on the same account:
  - FR-004 and US4 scenario 3: a Northstar Clinic billing admin requests and an owner confirms.
  - FR-011 and US4 scenario 8: two different billing admins.
  - FR-013: support agents.

  Q14 and the Assumptions section instead interpret the single `ownerRole` field as "the role of the person viewing" the account. That interpretation cannot represent these scenarios. The requirement should state that roles are held per user per account, and leave the data model to planning, rather than resting authorization on a reading of the source field (CHK002). Q14 stays an Assumption until the code owner confirms it.

### REV-004: First-release behaviour for Enterprise accounts is undefined
- Severity: Blocking
- Location: FR-016
- Concern: FR-016 is Blocked on Open Q10, but Scope and FR-018 do not say whether Enterprise accounts get first-release self-service upgrades and seat increases. Northstar Clinic is Enterprise (`src/data/subscriptions.ts:16`), and its pending change came from procurement. As written, the first release would let Enterprise accounts make immediate charged changes, which is exactly the decision Product says is undecided. The spec also does not relate any Enterprise approval to the FR-004 owner confirmation: is it before, after, or a replacement (CHK005)? Scope should either exclude Enterprise accounts from first-release self-service until Q10 is decided, or state that this exclusion is itself an open decision.

### REV-005: The support agent role and its needs are not defined
- Severity: Non-blocking
- Location: FR-013
- Concern: Several pieces of the support role are missing:
  - FR-013 introduces support agents, but Key Entities lists only account owner, billing admin and viewer.
  - The spec does not say whether agents may act on a change: withdraw it, retry it, or perform the deferred downgrade, seat-decrease and cancellation requests that FR-018 sends to them.
  - Their authority relative to the FR-002 read-only rule is not defined.
  - "History" is not defined. FR-012 describes per-change state only, and the Assumptions say no change history exists today.
  - No detail beyond the customer's safe message (for example a reference to the provider outcome) is specified to help resolve a Failed or Rejected change (CHK006, CHK027).

  Q17 is an unapproved Assumption.

### REV-006: "Takes effect immediately" conflicts with Pending-until-final-result and with failure recovery
- Severity: Blocking
- Location: FR-006
- Concern: The requirements disagree about when an upgrade takes effect:
  - FR-006 and US1 scenario 2 say upgrades and seat increases take effect and are charged immediately once confirmed.
  - The provider can accept a request and report the final result later (`billing-constraints.md:10`). FR-012 therefore shows such a change as Pending.
  - FR-020 and US2 scenario 5 require the subscription to remain in its previous state ("seat count unchanged") when the change ends as Failed.

  The spec never says whether new seats or plan features are available while the change is Pending, or whether an applied change is reverted on failure. FR-012 ("Pending until the provider reports a final result, then ... Failed") also contradicts FR-020, which keeps a change Pending after the provider has reported failure while retries run. The charge outcome on failure is Open (Q7). Without the subscription state during and after retries, neither CHK025 nor SC-002 can be tested.

### REV-007: Preview invalidation conditions are not testable
- Severity: Blocking
- Location: FR-017
- Concern: FR-017 depends on a preview being "no longer valid", but Key Entities defines this only as "the underlying price or account changes". The following are unspecified:
  - which account changes count (seats, plan, role, renewal date, another user's change)
  - whether a preview expires with time, even though a prorated amount depends on the charge date and drifts day to day
  - whether the price check happens before the provider is called

  Because SC-002 (charged amount equals preview in 100% of cases) is a first-release billing-safety criterion, the invalidation triggers must be explicit enough to write tests for (CHK008).

### REV-008: "Next renewal date" is undefined, and past stored dates also affect first-release charges
- Severity: Blocking
- Location: Q24
- Concern: Q24 confirms that all sample renewal dates (July to September 2026) are in the past. Its consequence, though, is limited to FR-009 ("cannot use a past effective date"). The spec does not define:
  - how the next renewal date is derived for monthly and annual cadence
  - what happens when the stored date is stale: compute the next term from cadence, refuse the change, or route to support

  It also misses that FR-005 and FR-006 proration and charge date for first-release upgrades depend on the current term end. A prorated quote against a term that "ended" on 2026-09-15 (Helio Works) is undefined. The edge case is narrative only (CHK010, CHK039).

### REV-009: Proration is neither defined nor explicitly left to the provider
- Severity: Non-blocking
- Location: FR-006
- Concern: FR-005 and FR-006 require a "prorated amount" but never say how it is determined, or that it is deliberately the provider's quoted calculation (`billing-constraints.md:5`), with FR-017 then making the quote binding. Stating that the provider's quoted proration is authoritative would remove the ambiguity, for both monthly and annual cadence (CHK009). Finance approval (Q16) is still pending.

### REV-010: FR-009 does not require the no-refund statement that scenarios expect
- Severity: Non-blocking
- Location: FR-009
- Concern: The no-refund rule is required in some places but not others:
  - FR-007 states that no refund or credit is issued for scheduled downgrades and cancellations.
  - FR-009 lists only the effective date, resulting plan or seat count, and resulting recurring price.
  - US4 scenario 6 expects a "statement that no refund is issued" for cancellation and cites FR-009.
  - US4 scenario 5 (downgrade) checks only that nothing is refunded, not that the customer is told.

  The customer-facing communication of the no-refund rule should be a requirement for both downgrades and cancellations, or explicitly limited (CHK011). Q2 remains an unapproved Finance assumption.

### REV-011: FR-010 depends on Open Q8 but is neither Blocked nor Conditional
- Severity: Blocking
- Location: Q8
- Concern: The spec's own edge case says that whether an awaiting-confirmation cancellation "counts as the account's one pending change, and so blocks other changes, is unresolved (FR-004, FR-010)". Q8's Requirements field lists only FR-004, and Readiness treats FR-010 as ready. Under the contract, a requirement supported by an unanswered question must be Blocked. Either FR-010 must be scoped to submitted and scheduled changes only, with the Q8 dependency stated, or Q8 must reference FR-010 and FR-010 must be Blocked (CHK041).

### REV-012: The existing free-text pending change is not addressed
- Severity: Non-blocking
- Location: FR-010
- Concern: Northstar Clinic already has `pendingChange: "seat increase requested by procurement"` (`src/data/subscriptions.ts:21`). The record has no requester, submission time, status or effective date. So:
  - FR-012 cannot be satisfied for it: each state must include the requested change and the submission time.
  - It is unknown whether it is a provider-side request or an internal note.
  - Nothing says how it leaves the pending state. Under FR-010 it would block Northstar indefinitely, with no withdrawal path (FR-011 deferred) and no owner for resolving it (CHK021).

### REV-013: Concurrent confirmations and the provider conflict response are not covered
- Severity: Non-blocking
- Location: FR-010
- Concern: FR-010 blocks a new change "before it is submitted" only once a change is already pending. Two cases are not specified:
  - Two authorized users preview and confirm at nearly the same time.
  - The provider's conflict response (`billing-constraints.md:9`) still reaches the customer.

  For example, it is unspecified whether the second user sees the first user's change, whether nothing is charged, and which state is recorded (CHK038).

### REV-014: Change states lack transition rules, and Rejected vs Failed is undefined
- Severity: Non-blocking
- Location: FR-012
- Concern: FR-012 names Pending, Completed, Rejected and Failed (plus Awaiting owner confirmation in Key Entities), but it does not define:
  - the entry condition for each state
  - the allowed transitions
  - whether a scheduled change becomes Completed when the provider accepts the schedule or when it takes effect at renewal
  - what is recorded for a withdrawn change or a declined cancellation
  - how Rejected (for example, the provider refuses the request) differs from Failed (accepted, then failed), and what next step each gives the customer

  Without these, customers and support agents may read the same state differently (CHK023, CHK024).

### REV-015: What counts as the "same" confirmed change is undefined
- Severity: Non-blocking
- Location: FR-014
- Concern: The term "request identity" is not used consistently or defined:
  - FR-014 requires at most one change and charge per confirmed change, even when "retried, resubmitted or confirmed twice".
  - FR-020 relies on the "original request identity".
  - The term is explained only parenthetically, as "idempotency key", in the Clarifications section. Key Entities (Change request) does not define it.

  The spec should say what makes a later submission the same confirmed change, as opposed to a new, legitimate identical change after the first Completed. For example: tied to one confirmed preview, or stable across page reloads. Otherwise FR-014 and SC-003 cannot be tested deterministically (CHK016).

### REV-016: "Directed to support" is not testable
- Severity: Non-blocking
- Location: FR-018
- Concern: FR-018 and US4 scenario 9 require customers who want a deferred action to be "directed to support", but the spec does not say what they must see. It could be a contact route, a message about what support will do, or whether the intended change is captured. A tester cannot tell pass from fail (CHK031). FR-018 itself remains Blocked on Q11, and the slice is unapproved (Q5).

### REV-017: SC-004, SC-005 and SC-006 lack a measurement context
- Severity: Non-blocking
- Location: SC-005
- Concern: Several success criteria have no measurement context:
  - SC-005: "No account ever has more than one pending change" is unbounded in time and population, and names no test or monitoring context.
  - SC-004: no context is stated.
  - SC-006: the first clause ("every submitted change shows one of ...") has no context.

  SC-002, SC-003 and SC-007 do name acceptance, retry or usability testing. SC-007 does not define the participant sample (CHK035).

### REV-018: No success criterion covers scheduled-change accuracy
- Severity: Non-blocking
- Location: FR-009
- Concern: No SC measures whether the effective date, resulting plan or seats, and resulting recurring price shown for a scheduled change (FR-009) match what the provider applies at renewal. The SCs also do not cite the FRs they verify, so traceability has to be inferred (CHK036). This matters before the deferred FR-007, FR-008 and FR-011 actions are released.

### REV-019: Seat-count bounds are incomplete
- Severity: Non-blocking
- Location: FR-019
- Concern: FR-019 covers non-whole, below-1 and unchanged counts. It sets no upper bound and no plan-specific minimum or maximum, both of which apply to first-release seat increases and to upgrades between plans. Q18 records the plan limits as unknown but gives no interim rule. Decreases below the seats in use remain Open (Q9, FR-008) (CHK037).
