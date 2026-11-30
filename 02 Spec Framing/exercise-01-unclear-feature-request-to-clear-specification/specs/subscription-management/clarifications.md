# Clarifications

This is the decision ledger for `spec.md`. It adds source evidence and requirement dependencies to
the native `## Clarifications` section in the spec.

**Who answered:** Q1 to Q5 were asked in the 2026-11-30 clarification session. The learner,
acting as the engineer, answered them. The engineer can confirm verified repository facts but
cannot approve product, finance or security policy, so those answers are recorded as
Assumption.

**Status rules used in this ledger:**

- **Assumption:** Q12 to Q18 are drafted from stakeholder notes that do not conflict with each
  other. The notes are evidence, not approval, so these entries are Assumption.
- **Open:** Q6 to Q11 have no answer. They stay Open, and no answer has been invented for them.
- **Confirmed:** Q19 to Q24 rest only on verified repository facts.

## Q1: Who is allowed to cancel an account's subscription: only the account owner, or also any billing admin?

- Category: Authorization
- Requirements: FR-004
- Repository evidence: subscription-management-app/docs/stakeholder-notes.md:26 (Security: unclear whether every billing admin may cancel); subscription-management-app/docs/stakeholder-notes.md:7 (Product: owners and billing admins manage plans); subscription-management-app/src/types.ts:3 (roles account_owner, billing_admin, viewer; no permission rules)
- Status: Assumption
- Answer: A billing admin may request cancellation, but it is not submitted until the account owner confirms it. An account owner may cancel directly.
- Authority: Provisional proposal by the engineer (learner) in the 2026-11-30 session. Not approved by Security or Product.
- Consequence: FR-004 can be written and tested as an owner-confirmation flow. It stays Blocked because Q8 is Open.
- Owner: Security owner, with the Product owner
- Next step: Ask Security and Product to approve or replace the owner-confirmation rule.

## Q2: When should a downgrade or a cancellation take effect: at the next renewal date or immediately, and what happens to unused paid time?

- Category: Billing
- Requirements: FR-007, FR-009
- Repository evidence: subscription-management-app/docs/stakeholder-notes.md:14 (Finance: at next renewal); subscription-management-app/docs/stakeholder-notes.md:19 (Support: some customers expect immediate effect); subscription-management-app/docs/billing-constraints.md:7 (can schedule for end of term); subscription-management-app/docs/billing-constraints.md:8 (no automatic immediate cancellation refunds)
- Status: Assumption
- Answer: Downgrades and cancellations take effect at the next renewal date, with no refunds. This follows the Finance note and the provider's verified scheduling capability.
- Authority: Provisional proposal by the engineer (learner) in the 2026-11-30 session. Not approved by Finance. The Finance/Support conflict is unresolved.
- Consequence: FR-007 and FR-009 become Conditional. Self-service offers no immediate downgrade or cancellation, and customers who expect one may contact support.
- Owner: Finance owner, with the Support lead for the conflicting expectation
- Next step: Ask Finance to approve renewal-date timing with no refunds, and to settle the conflict with the Support note.

## Q3: While an account already has a pending change, can the customer withdraw it or replace it, or must they wait until it finishes?

- Category: Pending
- Requirements: FR-011
- Repository evidence: subscription-management-app/docs/billing-constraints.md:9 (only one pending request; a second returns a conflict); subscription-management-app/docs/stakeholder-notes.md:21 (Support: avoid accidental conflicting second requests); subscription-management-app/src/data/subscriptions.ts:21 (Northstar Clinic already has a free-text pending change)
- Status: Assumption
- Answer: The requester or the account owner may withdraw a scheduled, not-yet-effective change, and a new change can then be requested. There is no one-step replace.
- Authority: Provisional proposal by the engineer (learner) in the 2026-11-30 session. Not approved by Product.
- Consequence: FR-011 has defined policy wording. It stays Blocked because the provider capability in Q6 is unverified.
- Owner: Product owner
- Next step: Ask Product to approve the withdrawal rule after Q6 is verified.

## Q4: When the provider accepts a change but later reports that it failed, should the customer retry, should support follow up, or should the system retry automatically?

- Category: Recovery
- Requirements: FR-020
- Repository evidence: subscription-management-app/docs/billing-constraints.md:10 (accepted before final result via webhook); subscription-management-app/docs/billing-constraints.md:11 (retry without same idempotency key can duplicate a charge); subscription-management-app/docs/stakeholder-notes.md:20 (Support: clear state when a change fails after submission)
- Status: Assumption
- Answer: The system retries automatically, reusing the original request identity (idempotency key), and shows Failed only once retries are exhausted.
- Authority: Provisional proposal by the engineer (learner) in the 2026-11-30 session. Not approved by Product or Support.
- Consequence: FR-020 has defined policy wording. It stays Blocked because the provider retry behaviour in Q7 is unverified.
- Owner: Product owner, with the Support lead
- Next step: Ask Product and Support to approve automatic retry after Q7 is verified.

## Q5: Which subscription actions should the first release offer as self-service?

- Category: Scope
- Requirements: FR-018
- Repository evidence: subscription-management-app/docs/feature-request.md:5 (customers asked for upgrades, downgrades, cancellations and seat changes); subscription-management-app/docs/stakeholder-notes.md:9 (Product: first release should feel complete even if some actions stay out of scope); subscription-management-app/src/App.tsx:10 (management workflow intentionally unspecified)
- Status: Assumption
- Answer: The first release offers self-service upgrades and seat increases only. Customers who want a downgrade, seat decrease or cancellation are sent to support.
- Authority: Provisional proposal by the engineer (learner) in the 2026-11-30 session. Not approved by Product.
- Consequence: Under this proposal, FR-004, FR-007, FR-008 and FR-011 are deferred from the first release. FR-018 stays Blocked because Q11 is Open.
- Owner: Product owner
- Next step: Ask Product to approve the release slice against the support-ticket target from Q11.

## Q6: Can the billing provider withdraw a pending or scheduled plan-change request?

- Category: Pending, Billing
- Requirements: FR-011
- Repository evidence: subscription-management-app/docs/billing-constraints.md:7 (scheduling is verified); subscription-management-app/docs/billing-constraints.md:9 (one pending request; withdrawal is not listed)
- Status: Open
- Answer: Decision still needed. Withdrawal is not among the verified provider capabilities.
- Authority: None yet. Needs verification of the billing provider's capabilities.
- Consequence: FR-011 is Blocked. If withdrawal is unsupported, a scheduled change cannot be undone through self-service.
- Owner: Billing integration owner
- Next step: Verify in the provider documentation or sandbox whether a pending or scheduled request can be cancelled, then update billing-constraints.md.

## Q7: Can a request the provider reports as failed still have charged the customer, and how do retries with the same request identity behave?

- Category: Recovery, Billing
- Requirements: FR-020
- Repository evidence: subscription-management-app/docs/billing-constraints.md:10 (final result arrives later via webhook); subscription-management-app/docs/billing-constraints.md:11 (only retries without the same idempotency key are described)
- Status: Open
- Answer: Decision still needed on three points: can a failed result include a charge, does reusing the key re-attempt the change or return the earlier failure, and what are the retry count and interval?
- Authority: None yet. Needs verification of the billing provider's capabilities.
- Consequence: FR-020 is Blocked. Automatic retry might duplicate a charge or never actually re-attempt the change.
- Owner: Billing integration owner
- Next step: Verify the provider's failure and idempotency behaviour, then propose a retry count and interval for Product/Support approval.

## Q8: Does a cancellation that is awaiting the account owner's confirmation count as the account's one pending change, and can it expire?

- Category: Pending, Authorization
- Requirements: FR-004
- Repository evidence: subscription-management-app/docs/billing-constraints.md:9 (provider limit applies to submitted requests); subscription-management-app/docs/stakeholder-notes.md:21 (avoid conflicting second requests); subscription-management-app/src/types.ts:13 (a single optional pendingChange per account)
- Status: Open
- Answer: Decision still needed. The Q1 assumption creates a state before submission that the sources do not cover.
- Authority: None. No stakeholder has addressed it.
- Consequence: FR-004 is Blocked. It is unclear whether other changes are blocked while the owner has not responded.
- Owner: Product owner, with the Security owner
- Next step: Decide whether the unconfirmed state blocks other changes and whether it expires, then update FR-004.

## Q9: Should a seat decrease take effect immediately or at renewal, and can seats drop below the number in use?

- Category: Billing, Scope
- Requirements: FR-008
- Repository evidence: subscription-management-app/docs/stakeholder-notes.md:13 (Finance covers seat increases only); subscription-management-app/docs/billing-constraints.md:6 (only seat increases are listed as immediate); subscription-management-app/src/types.ts:9 (seats is a single count; no seats-in-use data)
- Status: Open
- Answer: Decision still needed. No source states the timing of seat decreases or a lower limit.
- Authority: None. No stakeholder has addressed it.
- Consequence: FR-008 is Blocked. Seat decreases also cannot follow the FR-007 rule without a decision.
- Owner: Finance owner, with the Product owner
- Next step: Ask Finance whether seat decreases follow downgrade timing, and Product whether seats can drop below the number in use.

## Q10: Do Enterprise accounts need an approval step before a subscription change is submitted, and if so who approves which changes?

- Category: Authorization, Scope
- Requirements: FR-016
- Repository evidence: subscription-management-app/docs/stakeholder-notes.md:8 (Product: approval workflow may be needed, not decided); subscription-management-app/src/data/subscriptions.ts:16 (Northstar Clinic is on the Enterprise plan); subscription-management-app/src/data/subscriptions.ts:21 (its pending change was "requested by procurement")
- Status: Open
- Answer: Decision still needed. Product states that this has not been decided.
- Authority: None. Product explicitly left it undecided.
- Consequence: FR-016 is Blocked. Self-service for Enterprise accounts cannot be finalized.
- Owner: Product owner
- Next step: Decide whether Enterprise approval is required, and define the approver role and the change types it covers.

## Q11: What reduction in subscription-change support tickets counts as success, over what baseline and measurement window?

- Category: Scope
- Requirements: FR-018
- Repository evidence: subscription-management-app/docs/feature-request.md:5 (goal: reduce support tickets without billing mistakes); subscription-management-app/docs/feature-request.md:7 (no acceptance criteria approved); subscription-management-app/docs/stakeholder-notes.md:9 (first release should feel complete)
- Status: Open
- Answer: Decision still needed. No target, baseline or window has been given.
- Authority: None. No approved acceptance criteria exist.
- Consequence: SC-001 cannot be measured, and FR-018 is Blocked because the release slice cannot be judged against the goal.
- Owner: Product owner, with the Support lead
- Next step: Set a target reduction, a baseline period and a measurement window, then update SC-001.

## Q12: Must users with the viewer role stay strictly read-only?

- Category: Authorization
- Requirements: FR-002
- Repository evidence: subscription-management-app/docs/stakeholder-notes.md:25 (Security: viewers must remain read-only); subscription-management-app/src/services/subscriptionService.ts:10 (viewer currently flagged "permission unclear"); subscription-management-app/src/data/subscriptions.ts:30 (TinyForms has viewer role)
- Status: Assumption
- Answer: Yes. Viewers cannot preview, submit, withdraw or approve changes.
- Authority: Unapproved Security stakeholder note; drafted by the authoring agent. No stakeholder has confirmed it.
- Consequence: FR-002 is Conditional.
- Owner: Security owner
- Next step: Ask Security to confirm the viewer restriction as policy.

## Q13: May both account owners and billing admins request upgrades, downgrades and seat changes?

- Category: Authorization
- Requirements: FR-003
- Repository evidence: subscription-management-app/docs/stakeholder-notes.md:7 (Product: owners and billing admins manage plans); subscription-management-app/src/types.ts:3 (role values)
- Status: Assumption
- Answer: Yes. Permission is re-checked when the change is confirmed.
- Authority: Unapproved Product stakeholder note; drafted by the authoring agent. No stakeholder has confirmed it.
- Consequence: FR-003 is Conditional.
- Owner: Product owner, with the Security owner
- Next step: Ask Product and Security to confirm that both roles may make non-cancellation changes.

## Q14: Does the role stored on each account mean the role of the person currently viewing it?

- Category: Authorization
- Requirements: FR-002, FR-003
- Repository evidence: subscription-management-app/src/types.ts:12 (single ownerRole field per account); subscription-management-app/src/App.tsx:28 (displayed as "Owner role"); subscription-management-app/src/services/subscriptionService.ts:10 (used for the permission check)
- Status: Assumption
- Answer: Yes, as an interpretation. The field name `ownerRole` is ambiguous, and an account can have several users.
- Authority: The authoring agent's reading of the source code. No owner has confirmed it.
- Consequence: FR-002 and FR-003 are Conditional. Per-user roles may need a data model that differs from the current one.
- Owner: Engineering lead
- Next step: Confirm with the code owner what `ownerRole` represents and whether roles are per user.

## Q15: Must customers see the price impact before confirming a charged change, and must the charge equal that preview?

- Category: Billing
- Requirements: FR-005, FR-017
- Repository evidence: subscription-management-app/docs/stakeholder-notes.md:15 (Finance: customers must see price impact first); subscription-management-app/docs/billing-constraints.md:5 (provider can preview price and proration)
- Status: Assumption
- Answer: Yes. A stale preview requires a new preview and a fresh confirmation.
- Authority: Unapproved Finance stakeholder note plus a verified provider capability; the stale-preview rule was drafted by the authoring agent.
- Consequence: FR-005 and FR-017 are Conditional.
- Owner: Finance owner
- Next step: Ask Finance to confirm the preview rule and the stale-preview rule.

## Q16: Should upgrades and seat increases take effect immediately with a prorated charge?

- Category: Billing
- Requirements: FR-006
- Repository evidence: subscription-management-app/docs/stakeholder-notes.md:13 (Finance: charge immediately with proration); subscription-management-app/docs/billing-constraints.md:6 (can be applied immediately)
- Status: Assumption
- Answer: Yes.
- Authority: Unapproved Finance stakeholder note; provider capability verified but capability is not policy.
- Consequence: FR-006 is Conditional.
- Owner: Finance owner
- Next step: Ask Finance to approve immediate prorated charging.

## Q17: Should support agents see the same change state and history as the customer?

- Category: Recovery
- Requirements: FR-013
- Repository evidence: subscription-management-app/docs/stakeholder-notes.md:20 (Support: agents need a clear state for pending, rejected or failed changes); subscription-management-app/src/services/subscriptionService.ts:9 (pending change currently only flagged "needs review")
- Status: Assumption
- Answer: Yes.
- Authority: Unapproved Support stakeholder note; drafted by the authoring agent.
- Consequence: FR-013 is Conditional.
- Owner: Support lead
- Next step: Ask Support to confirm what agents must see and where.

## Q18: What seat counts may a customer request?

- Category: Billing
- Requirements: FR-019
- Repository evidence: subscription-management-app/src/types.ts:9 (seats is a number with no constraints); subscription-management-app/src/data/subscriptions.ts:27 (smallest sample account has 5 seats)
- Status: Assumption
- Answer: A whole number, at least 1, and different from the current count. Plan-specific minimums and maximums are unknown.
- Authority: Validation default drafted by the authoring agent. No stakeholder or provider source covers it.
- Consequence: FR-019 is Conditional. Plan limits may change it.
- Owner: Product owner
- Next step: Ask Product for minimum and maximum seats per plan.

## Q19: What does the subscription workspace show today?

- Category: Scope
- Requirements: FR-001
- Repository evidence: subscription-management-app/src/App.tsx:10 (shows subscription data only); subscription-management-app/src/types.ts:5 (account fields: plan, seats, cadence, renewal date, role, optional pending change); subscription-management-app/src/services/subscriptionService.ts:4 (summary includes pending change)
- Status: Confirmed
- Answer: A read-only overview of plan, seats, cadence, renewal date, role, renewal risk and any free-text pending change. There is no management workflow.
- Authority: Verified repository fact (source code).
- Consequence: FR-001 restates and keeps the existing visibility. Prices and change history are not modelled today.

## Q20: How many plan-change requests may be pending for one account at a time?

- Category: Pending
- Requirements: FR-010
- Repository evidence: subscription-management-app/docs/billing-constraints.md:9 (only one pending; a second returns a conflict); subscription-management-app/src/types.ts:13 (one optional pendingChange)
- Status: Confirmed
- Answer: One. The provider rejects a second request with a conflict response.
- Authority: Verified repository fact (billing-constraints.md lists verified provider limitations).
- Consequence: FR-010 blocks a second change before it is submitted, rather than relying on the provider's conflict response.

## Q21: Can a submitted change be accepted before its final result is known?

- Category: Recovery, Pending
- Requirements: FR-012
- Repository evidence: subscription-management-app/docs/billing-constraints.md:10 (accepted before the final result arrives via webhook); subscription-management-app/docs/stakeholder-notes.md:20 (Support needs pending, rejected and failed states)
- Status: Confirmed
- Answer: Yes. A change can sit accepted-but-unfinished and must be shown as Pending until its final result arrives.
- Authority: Verified repository fact (billing-constraints.md).
- Consequence: FR-012 requires a Pending state followed by Completed, Rejected or Failed.

## Q22: Can retrying a request create a duplicate charge?

- Category: Recovery, Billing
- Requirements: FR-014
- Repository evidence: subscription-management-app/docs/billing-constraints.md:11 (retry without the same idempotency key can duplicate a charge)
- Status: Confirmed
- Answer: Yes, unless the retry reuses the same request identity.
- Authority: Verified repository fact (billing-constraints.md).
- Consequence: FR-014 requires at most one change and one charge per confirmed change.

## Q23: Can provider error details be shown to customers?

- Category: Recovery, Authorization
- Requirements: FR-015
- Repository evidence: subscription-management-app/docs/billing-constraints.md:12 (errors contain internal details that must be translated); subscription-management-app/docs/stakeholder-notes.md:27 (Security: sensitive provider errors not shown)
- Status: Confirmed
- Answer: No. Provider errors must be translated into a safe customer message.
- Authority: Verified repository fact (billing-constraints.md); the Security note agrees with it.
- Consequence: FR-015 requires a safe message that states a next step.

## Q24: Are the renewal dates stored for the sample accounts still in the future?

- Category: Billing
- Requirements: FR-009
- Repository evidence: subscription-management-app/src/data/subscriptions.ts:10 (2026-09-15); subscription-management-app/src/data/subscriptions.ts:19 (2026-08-01); subscription-management-app/src/data/subscriptions.ts:29 (2026-07-22)
- Status: Confirmed
- Answer: No. All three are before 2026-11-30.
- Authority: Verified repository fact (sample data compared with the current date).
- Consequence: FR-009 rejects past effective dates. Scheduled changes need a current renewal date.
