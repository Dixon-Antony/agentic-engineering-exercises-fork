# Comparison: unclear request vs. reviewed specification

This compares the starting state ([before.md](before.md)) with the revised specification ([after.md](after.md)). It isn't a matched experiment. It records what the Spec Kit workflow and the fresh review changed.

## Changes

| Area | Before | After |
|---|---|---|
| Request | One sentence, "Allow users to manage their subscriptions", with no acceptance criteria | A native Spec Kit spec with 4 prioritized stories, 21 FRs, 8 SCs, Given/When/Then scenarios citing FRs, edge cases, Scope and Readiness |
| Decisions | Conflicting, unapproved stakeholder notes; nothing recorded | A ledger of 30 questions across all five categories. Each has its source lines, a status (6 Confirmed facts, 12 Assumptions, 12 Open), its authority and consequence, and an owner and next step for anything unconfirmed |
| Authorization | Who may cancel is unclear | A two-step flow is recorded as the learner's assumption (admin requests, owner confirms). The flow's lifecycle (Q8) and support-agent scope (Q27) are explicitly Open |
| Billing | Finance and Support conflict on timing | Renewal-date timing with no refunds is recorded as an assumption. Proration is defined as quoted by the provider. The source of truth for the term end (Q25) and the meaning of "Pending" for immediate changes (Q26) are Open |
| Pending changes | One-pending limit known only as a provider fact | FR-010 covers submitted and scheduled changes, near-simultaneous confirmations and the conflict response. Withdrawal is an assumption, and the provider capability is unverified (Q6) |
| Recovery | No defined failure states | FR-012 defines Pending, Completed, Rejected and Failed, with their transitions. One request identity per confirmed preview (FR-014). Automatic retry is an assumption, and the provider's retry behaviour is Open (Q7) |
| Scope | All four actions requested, first release undefined | The first release is limited to upgrades and seat increases, as the learner's assumption. "Directed to support" is defined. Enterprise eligibility is Open |
| Review trail | None | A frozen draft, a fresh review of all 45 items with 19 findings, and a disposition for every finding |

## Verified

These are listed separately: installation, actual stage use, and independent review.

- **Installation:** Spec Kit 1.0.6 is installed project-locally. The 31 files are inventoried with hashes. The one documented change is the checklist prerequisite adapter. The local adjustments are listed in `workflow.json`.
- **Actual stage use:** each of the three stages was invoked as a Claude skill in the author session (transcript lines 234, 604 and 1184) and captured right afterwards. The clarified spec and the generated checklist match their frozen copies.
- **Independent review:** a separate session evaluated every CHK item and did more than generate items. It checked 20 items, marked 25 as Gaps, and raised 19 findings, 7 of them Blocking. All 19 have dispositions.
- **Honesty about readiness:** the spec is **not** Ready. Three Blocking findings (REV-001, REV-006 and REV-008) are deferred to stakeholders. 13 FRs are Blocked and 3 are Conditional. Every clarify answer is the learner's provisional proposal, not stakeholder approval.
- **What already worked before:** the repository already listed the billing provider's verified capabilities and limits (`billing-constraints.md`). The spec relies on them as Confirmed facts but doesn't extend them.

## Remaining questions

- **Stakeholder decisions:**
  - Product: Q3 withdrawal, Q5 first-release scope, Q8 owner-confirmation lifecycle, Q10 Enterprise approval, Q11 support-ticket target, Q26 Pending semantics
  - Finance: Q2 timing and refunds, Q9 seat-decrease timing and minimum, Q25 stale renewal dates
  - Security: Q1 who may cancel
  - Support: Q27 agent role, Q28 the existing free-text pending change
- **Provider verification, for the billing integration owner:**
  - Q6: can a pending request be withdrawn?
  - Q7: can a failed request still have charged the customer, and how do retries behave?
  - Q25: which source is authoritative for the term end?
- **About the process:**
  - The author session also wrote the ledger and the revisions, so the reviewer is the only independent check. A second fresh review of the revised spec wasn't run.
  - Elapsed time (about 90 minutes) went well over the 45-minute target, mainly because of the interactive clarification.
