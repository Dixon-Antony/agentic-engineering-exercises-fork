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
- **Open (added in revision):** Q25 to Q30 were added on 2026-11-30 in response to the fresh review (see `revisions.md`). They are also Open, with no invented answers.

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

## Q8: What is the lifecycle of a cancellation that is awaiting the account owner's confirmation: does it count as the one pending change, can it expire, who may withdraw it, and does it survive the requester losing their role?

- Category: Pending, Authorization
- Requirements: FR-004
- Repository evidence: subscription-management-app/docs/billing-constraints.md:9 (provider limit applies to submitted requests); subscription-management-app/docs/stakeholder-notes.md:21 (avoid conflicting second requests); subscription-management-app/docs/stakeholder-notes.md:26 (cancellation authority unclear); subscription-management-app/src/types.ts:13 (a single optional pendingChange per account)
- Status: Open
- Answer: Decision still needed on four points. Does the awaiting-confirmation request block other changes? Can it expire, and after how long? May the requesting billing admin or another billing admin withdraw it before the owner responds? Does it stay valid if the requester loses the billing admin role? The Q1 assumption creates this pre-submission state, which the sources do not cover.
- Authority: None. No stakeholder has addressed it.
- Consequence: FR-004 is Blocked. FR-010 is scoped to submitted and scheduled changes, so it does not depend on this answer. Whether the awaiting state also blocks other changes is decided here and recorded in FR-004. The owner's confirmation view (FR-009 details) and the Declined outcome are now specified in FR-004, so only these four points remain open.
- Owner: Product owner, with the Security owner
- Next step: Decide all four points, then update FR-004 and, if the awaiting state blocks other changes, FR-010.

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
- Requirements: FR-016, FR-018
- Repository evidence: subscription-management-app/docs/stakeholder-notes.md:8 (Product: approval workflow may be needed, not decided); subscription-management-app/src/data/subscriptions.ts:16 (Northstar Clinic is on the Enterprise plan); subscription-management-app/src/data/subscriptions.ts:21 (its pending change was "requested by procurement")
- Status: Open
- Answer: Decision still needed on three points. Is an approval step required? Do Enterprise accounts get the first-release self-service upgrades and seat increases before that is decided? Does any approval come before, after, or instead of the FR-004 owner confirmation? Product states that the approval workflow has not been decided.
- Authority: None. Product explicitly left it undecided.
- Consequence: FR-016 and FR-018 are Blocked. Scope states that the first-release treatment of Enterprise accounts is open, so the first release does not silently allow immediate charged changes on Enterprise accounts.
- Owner: Product owner
- Next step: Decide whether Enterprise approval is required and whether Enterprise accounts are in the first-release slice. Define the approver role, the change types covered and the relation to owner confirmation.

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

## Q14: Are roles held per user per account, and what does the current single `ownerRole` field represent?

- Category: Authorization
- Requirements: FR-002, FR-003
- Repository evidence: subscription-management-app/src/types.ts:12 (single ownerRole field per account); subscription-management-app/src/App.tsx:28 (displayed as "Owner role"); subscription-management-app/src/services/subscriptionService.ts:10 (used for the permission check); subscription-management-app/docs/stakeholder-notes.md:7 (owners and billing admins, plural, manage plans)
- Status: Assumption
- Answer: Roles are held per user per account, so several users with different roles can act on one account. This is what FR-004, FR-011 and FR-013 need. What the single `ownerRole` field means today is unconfirmed; it cannot represent several users. How roles are stored is left to planning.
- Authority: The authoring agent's requirement drafting, from the multi-user scenarios and the Product note. No stakeholder or code owner has confirmed it.
- Consequence: FR-002 and FR-003 are Conditional, and authorization no longer rests on a reading of the `ownerRole` field. The current data model will need per-user roles.
- Owner: Engineering lead, with the Security owner
- Next step: Confirm with the code owner what `ownerRole` represents, and with Security that roles are per user per account.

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
- Consequence: FR-009 rejects past effective dates. Stale stored dates also affect first-release proration and charge dates (FR-005, FR-006), not only scheduled changes. The authoritative current term end is Open (Q25).

## Q25: What is the authoritative current billing term end and next renewal date for monthly and annual accounts, and what happens when the stored renewal date is already in the past?

- Category: Billing
- Requirements: FR-005, FR-006, FR-007, FR-009
- Repository evidence: subscription-management-app/src/data/subscriptions.ts:10 (Helio Works renewal 2026-09-15, already past); subscription-management-app/src/types.ts:10 (cadence monthly or annual); subscription-management-app/src/types.ts:11 (renewalDate is the only term field; no term start); subscription-management-app/docs/billing-constraints.md:5 (provider previews proration); subscription-management-app/docs/billing-constraints.md:7 (scheduling to end of current term)
- Status: Open
- Answer: Decision still needed. Is the provider or the stored record authoritative for the current term end? For a stale stored date, does the system derive the next term from the cadence, refuse the change, or send the customer to support?
- Authority: None. No source defines the term end, and the provider's term data is not among the verified constraints.
- Consequence: FR-005, FR-006, FR-007 and FR-009 are Blocked. Proration, charge dates and scheduled effective dates are undefined for every sample account.
- Owner: Billing integration owner, with the Finance owner
- Next step: Verify whether the provider reports the current term end, and ask Finance how stale renewal dates are handled.

## Q26: While an accepted upgrade or seat increase is Pending, does the customer already have the new plan or seats, and what happens if the change then ends as Failed?

- Category: Billing, Recovery
- Requirements: FR-006
- Repository evidence: subscription-management-app/docs/billing-constraints.md:6 (can be applied immediately); subscription-management-app/docs/billing-constraints.md:10 (accepted before final result); subscription-management-app/docs/stakeholder-notes.md:13 (Finance: charged immediately)
- Status: Open
- Answer: Decision still needed. Either the new plan or seats are available only once the change is Completed, or they are available while it is Pending and must be reversed if it ends as Failed.
- Authority: None. The sources cover charging and provider timing, not when the customer gets access.
- Consequence: FR-006 is Blocked. The subscription state during and after FR-020 retries, and SC-002 for accepted-then-failed changes, cannot be tested until this is decided.
- Owner: Product owner, with the Finance owner
- Next step: Decide when access to the new plan or seats begins and what is reversed on failure, then update FR-006 and FR-020.

## Q27: What may support agents do with customer change requests, and what detail do they need beyond the customer's safe message?

- Category: Recovery, Authorization
- Requirements: FR-013
- Repository evidence: subscription-management-app/docs/stakeholder-notes.md:20 (Support: agents need a clear state); subscription-management-app/docs/stakeholder-notes.md:27 (Security: sensitive provider errors not shown to customers); subscription-management-app/docs/billing-constraints.md:12 (errors include internal details); subscription-management-app/src/types.ts:3 (no support role exists)
- Status: Open
- Answer: Decision still needed on three points. May agents withdraw, retry, or carry out the downgrades, seat decreases and cancellations that FR-018 sends to them? How does that relate to the viewer read-only rule? Which internal outcome details may agents see?
- Authority: None. The Support note covers seeing state only.
- Consequence: FR-013 is Blocked. Its visibility part (states, requester and times) is specified, but agent actions and diagnostic detail are not.
- Owner: Support lead, with the Security owner
- Next step: Define the support agent's permitted actions and the diagnostic detail they may see, then update FR-013.

## Q28: What is the existing free-text pending change on Northstar Clinic, and how should it be handled?

- Category: Pending, Recovery
- Requirements: FR-021
- Repository evidence: subscription-management-app/src/data/subscriptions.ts:21 (pendingChange "seat increase requested by procurement"); subscription-management-app/src/types.ts:13 (pendingChange is free text with no requester, time or status); subscription-management-app/docs/billing-constraints.md:9 (one pending request per account)
- Status: Open
- Answer: Decision still needed. Is it a provider-side pending request or an internal note? How is it shown without a requester or submission time? How does it leave the pending state, and who resolves it?
- Authority: None. The repository contains the record but not its meaning.
- Consequence: FR-021 is Blocked. Under FR-010 the record could block Northstar Clinic with no way to resolve it.
- Owner: Support lead, with the Billing integration owner
- Next step: Check the provider for a matching pending request, and decide how existing free-text records are migrated or resolved.

## Q29: What are the minimum and maximum seat counts for each plan?

- Category: Billing, Scope
- Requirements: FR-019
- Repository evidence: subscription-management-app/src/types.ts:9 (seats has no bounds); subscription-management-app/src/data/subscriptions.ts:7 (Growth plan); subscription-management-app/src/data/subscriptions.ts:16 (Enterprise plan with 180 seats); subscription-management-app/src/data/subscriptions.ts:26 (Starter plan with 5 seats)
- Status: Open
- Answer: Decision still needed. No source gives plan seat limits, so first-release seat increases and upgrades between plans have no upper bound.
- Authority: None. No product or provider source covers plan limits.
- Consequence: FR-019 is Blocked. Only the provisional minimum of 1 seat (Q18) is defined.
- Owner: Product owner
- Next step: Provide the minimum and maximum seats for each plan, and the rule when an upgrade's seat count is outside the new plan's limits.

## Q30: When a customer is directed to support for a deferred action, should their intended change be captured and passed to support?

- Category: Scope
- Requirements: FR-018
- Repository evidence: subscription-management-app/docs/feature-request.md:5 (goal: reduce support tickets); subscription-management-app/docs/stakeholder-notes.md:9 (first release should feel complete); subscription-management-app/docs/stakeholder-notes.md:21 (no conflicting second requests)
- Status: Open
- Answer: Decision still needed. Should the hand-off simply point the customer to support, or capture the intended downgrade, seat decrease or cancellation for an agent?
- Authority: None. No stakeholder has addressed the hand-off.
- Consequence: FR-018 is Blocked. What the customer sees is now defined, but whether their intent is captured is not.
- Owner: Product owner, with the Support lead
- Next step: Decide the support hand-off behaviour, then update FR-018.
