# Revisions

These are the author's dispositions for the fresh review in `review.md`. Revision date: 2026-11-30.

**How dispositions were chosen**

- **Addressed**: The requirements-quality problem was fixed in the spec or ledger without choosing product policy. `Change` names the one final FR, SC, Q identifier or Scope whose content changed relative to `evidence/reviewed/`.
- **Deferred**: A real fix needs a stakeholder decision or provider verification that the author cannot supply. The dependency was still made explicit, by adding or sharpening an Open ledger question and Blocking the affected FR, without inventing an answer.

No finding was Rejected. The reviewer's original assessment in `review.md`, `reviewed-checklist.md` and `checklist-results.json` is preserved. Gap items gained only a `resolution` field.

The frozen built-in checklist `checklists/requirements.md` has out-of-date notes, as the reviewer observed. The revision instructions place that file out of bounds, so it is left unchanged for now.

## REV-001: Billing-admin cancellation awaiting owner confirmation has an incomplete lifecycle

- Disposition: Deferred
- Reason: Two parts of the lifecycle could be written without a policy choice. FR-004 now requires the owner to see the FR-009 details (effective date and no-refund statement) before confirming, and a decline now ends in a recorded Declined state. A new acceptance scenario covers the confirmation view. The remaining parts are product and security decisions: whether the awaiting request blocks other changes, whether it expires, who may withdraw it before the owner responds, and whether it survives the requester losing their role. They are gathered in Open Q8, and FR-004 stays Blocked with a sharpened marker. This is a Blocking finding left deferred, so readiness stays Needs decisions.
- Owner: Product owner, with the Security owner
- Next step: Answer the four lifecycle points in Q8, then complete FR-004 and, if needed, FR-010.

## REV-002: Permission re-check is required only for FR-003 change types

- Disposition: Addressed
- Reason: FR-003 now requires permission to be evaluated at the moment every action in the spec is taken, against the role the user then holds. This covers requesting, confirming, an owner confirming or declining, a direct cancellation and a withdrawal. A user who no longer holds an eligible role is refused, with nothing submitted or charged. US3 scenario 4 tests it. This fixes when authorization is evaluated without changing who is authorized. Whether a billing admin's request survives their loss of role is a policy question, now recorded in Q8.
- Change: FR-003

## REV-003: The `ownerRole` interpretation conflicts with the spec's multi-user scenarios

- Disposition: Addressed
- Reason: Q14 now states the requirement the scenarios need: roles are held per user per account, and storage is left to planning. It also records that the meaning of the current single `ownerRole` field is unconfirmed. The User role entity and the Assumptions section were aligned. Q14 remains an Assumption pending confirmation from the code owner and Security.
- Change: Q14

## REV-004: First-release behaviour for Enterprise accounts is undefined

- Disposition: Addressed
- Reason: The reviewer gave two acceptable fixes; the author used the second. Scope now states explicitly that the first-release treatment of Enterprise accounts is an open Product decision, and that the slice is Blocked for those accounts until it is decided. Choosing to include or exclude Enterprise accounts would have been policy. Q10 was sharpened to cover first-release inclusion and the relation of any approval to the FR-004 owner confirmation. Q10 now also references FR-018, which stays Blocked.
- Change: Scope

## REV-005: The support agent role and its needs are not defined

- Disposition: Deferred
- Reason: The writing gaps were closed:
  - A Support agent entity was added.
  - FR-013 now defines the "history" agents see: every change request with its state, requested change, requester, and submission and final-state times.

  Whether agents may act on changes, how that relates to the viewer read-only rule, and what diagnostic detail they may see are Support and Security decisions. They are recorded in the new Open Q27, and FR-013 moves to Blocked.
- Owner: Support lead, with the Security owner
- Next step: Answer Q27, then complete FR-013.

## REV-006: "Takes effect immediately" conflicts with Pending-until-final-result and with failure recovery

- Disposition: Deferred
- Reason: The parts that were contradictions in the writing were fixed:
  - FR-006 now says the change is submitted as soon as it is confirmed, rather than that it takes effect immediately.
  - FR-012 now defines Pending to include changes under automatic retry and defines Failed as final only when no further retry will be made, which removes the conflict with FR-020.
  - US1 scenario 2 was reworded to match.

  When the customer actually gets the new plan or seats while a change is Pending, and what is reversed on failure, is a Product and Finance decision. It is recorded in the new Open Q26, and FR-006 moves to Blocked. This is a Blocking finding left deferred, so readiness stays Needs decisions.
- Owner: Product owner, with the Finance owner
- Next step: Answer Q26, then complete FR-006 and FR-020.

## REV-007: Preview invalidation conditions are not testable

- Disposition: Addressed
- Reason: FR-017 now gives a testable rule without inventing a time-based expiry. At confirmation, and before anything is submitted, the amount, charge date and resulting recurring price are obtained again. The preview is invalid if any of them differ, or if the plan, seat count, pending change or the user's role has changed since the preview. Day-to-day proration drift is caught because the re-obtained amount differs. US1 scenario 5 was added, and the Price preview entity now points to FR-017.
- Change: FR-017

## REV-008: "Next renewal date" is undefined, and past stored dates also affect first-release charges

- Disposition: Deferred
- Reason: Q24's consequence now covers first-release proration and charge dates (FR-005, FR-006), not only FR-009. FR-007 defines "next renewal date" as the end of the current billing term. Which source is authoritative for the current term end, and how stale stored dates are handled, needs provider verification and a Finance decision. Choosing one of the options (derive from cadence, refuse, or send to support) would be policy. These are recorded in the new Open Q25, and FR-005, FR-006, FR-007 and FR-009 move to Blocked, with a marker in FR-009. This is a Blocking finding left deferred, so readiness stays Needs decisions.
- Owner: Billing integration owner, with the Finance owner
- Next step: Verify whether the provider reports the current term end, and get Finance's rule for stale renewal dates (Q25).

## REV-009: Proration is neither defined nor explicitly left to the provider

- Disposition: Addressed
- Reason: FR-005 now states that the prorated amount and charge date are the billing provider's quoted values, which billing-constraints.md lists as a verified capability. It also states that the spec defines no proration formula of its own, and FR-017 makes the quote binding. This applies to monthly and annual cadence alike. The Finance approval in Q16 is still pending, and FR-005 is Blocked by Q25 for the term-end question.
- Change: FR-005

## REV-010: FR-009 does not require the no-refund statement that scenarios expect

- Disposition: Addressed
- Reason: FR-009 now requires a no-refund or no-credit statement for both downgrades and cancellations. US4 scenario 5 now also checks that the downgrade preview states it. Q2 remains an unapproved Finance assumption.
- Change: FR-009

## REV-011: FR-010 depends on Open Q8 but is neither Blocked nor Conditional

- Disposition: Addressed
- Reason: The reviewer's first option was applied. FR-010 is now scoped to submitted and scheduled changes. It states that whether an awaiting-confirmation cancellation also counts is decided under FR-004. Q8's consequence and next step record this dependency, and the edge case no longer implies that FR-010 depends on Q8. FR-010 therefore rests only on the Confirmed Q20, and Readiness is consistent with the ledger.
- Change: Q8

## REV-012: The existing free-text pending change is not addressed

- Disposition: Deferred
- Reason: The repository shows the record but not what it means. Whether it is a provider-side request or an internal note needs to be checked against the provider. How it is shown, resolved and owned is a Support decision. The new FR-021 makes the requirement explicit with a clarification marker, the new Open Q28 records the decision, FR-021 is Blocked, and the edge case was updated.
- Owner: Support lead, with the Billing integration owner
- Next step: Check the provider for a matching pending request, and decide how existing free-text records are migrated or resolved (Q28).

## REV-013: Concurrent confirmations and the provider conflict response are not covered

- Disposition: Addressed
- Reason: FR-010 now covers both cases using only the verified one-pending limit. If two confirmations arrive at nearly the same time, at most one is submitted; the other is blocked, with nothing charged, and that user sees the now-pending change. A provider conflict response is recorded as Rejected and shown with a safe message alongside the existing pending change. US2 scenarios 9 and 10 test both cases.
- Change: FR-010

## REV-014: Change states lack transition rules, and Rejected vs Failed is undefined

- Disposition: Addressed
- Reason: FR-012 now defines entry conditions for Pending, Completed, Rejected and Failed. Rejected means refused without acceptance, including the conflict response. Failed means accepted but unsuccessful, with no further retry. A scheduled change is Pending until its effective date and then Completed. The allowed transitions and final states are listed, and every Rejected or Failed change must give a next step. Declined and Withdrawn are now recorded outcomes in FR-004 and FR-011. US2 scenario 7 tests the Rejected case.
- Change: FR-012

## REV-015: What counts as the "same" confirmed change is undefined

- Disposition: Addressed
- Reason: FR-014 now defines request identity: one identity per confirmation of a specific preview, stable across double confirmation, reloads, resubmission after a timeout and automatic retries. A later identical change needs a new preview and confirmation, so it gets a new identity. The Change request entity records the identity. US2 scenarios 3 and 4 test both the repeat and the new-change cases.
- Change: FR-014

## REV-016: "Directed to support" is not testable

- Disposition: Addressed
- Reason: FR-018 now defines what the customer sees: a message that the action is handled by support, with a way to contact support, no self-service control, and nothing submitted or charged. US4 scenario 9 was updated to test this. Whether the customer's intent is captured for support is a Product decision, recorded in the new Open Q30. FR-018 stays Blocked.
- Change: FR-018

## REV-017: SC-004, SC-005 and SC-006 lack a measurement context

- Disposition: Addressed
- Reason: SC-005 is now bounded to acceptance testing of sequential and simultaneous attempts. SC-004 and SC-006 now name acceptance testing and the cases covered. SC-007 names its participant group: account owners and billing admins in moderated usability sessions who have not used the feature before. No sample size was invented. Each SC now cites the FRs it verifies.
- Change: SC-005

## REV-018: No success criterion covers scheduled-change accuracy

- Disposition: Addressed
- Reason: A new SC-008 measures whether the effective date, resulting plan or seat count, and resulting recurring price shown for scheduled changes match what the provider applies on the effective date. All SCs now cite their FRs, which addresses the traceability part of the finding.
- Change: SC-008

## REV-019: Seat-count bounds are incomplete

- Disposition: Deferred
- Reason: Setting an upper bound or plan-specific limits would be product policy, and no repository source gives them. The new Open Q29 records the decision, and FR-019 now carries a marker for plan minimums and maximums. FR-019 moves from Conditional to Blocked. Seat decreases below the number in use remain Open under Q9 and FR-008.
- Owner: Product owner
- Next step: Provide the minimum and maximum seats per plan, and the rule for upgrades whose seat count is outside the new plan's limits (Q29).
