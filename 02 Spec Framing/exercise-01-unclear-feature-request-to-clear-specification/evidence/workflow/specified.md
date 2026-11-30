# Feature Specification: Self-Service Subscription Management

**Feature Branch**: `exercise-spec-01-clear-specification` (existing branch; no feature branch created)

**Created**: 2026-11-30

**Status**: Draft

**Input**: User description: "Allow users to manage their subscriptions. Several customers have asked for self-service upgrades, downgrades, cancellations, and seat changes. Product wants the workflow to reduce support tickets without creating billing mistakes. No acceptance criteria or final decisions have been approved."

## Scope

- **Included**:
  - Customers can view their own subscription and the status of any change to it.
  - Account owners and billing admins can request four kinds of change:
    - plan upgrades
    - plan downgrades
    - seat changes
    - cancellation
  - Every change gets a price and effective-date preview before confirmation.
  - Each submitted change is tracked through its states: pending, completed, rejected, or failed.
  - Customers see safe error messages.
  - Retries never charge twice.
- **Excluded**:
  - Switching between monthly and annual billing.
  - Editing the plan catalog or prices.
  - Payment methods, invoices and refund processing.
  - Planning and implementation.
- **Release slice**: [NEEDS CLARIFICATION: Which of the four requested actions ship in the first release? Product wants the release to "feel complete even if some subscription actions must remain out of scope."]

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Upgrade a plan or add seats with a confirmed price (Priority: P1)

An account owner or billing admin chooses a higher plan or more seats. They see the exact
price impact, including proration, before confirming, and the change applies right away.

**Why this priority**: Customers asked for this most directly. It is also the change with the
highest risk of billing mistakes, because it charges money immediately.

**Independent Test**: An authorized user adds seats to a test account. The test passes when the
previewed amount matches the amount charged and the account shows the new seat count.

**Acceptance Scenarios**:

1. **Given** an account owner on the Growth plan with 24 seats, **When** they select 30 seats, **Then** they see the prorated charge and the date it will be charged before any confirm action is offered (FR-003, FR-005, FR-019).
2. **Given** a billing admin has reviewed an upgrade preview, **When** they confirm, **Then** the upgrade takes effect immediately and the charged amount equals the previewed amount (FR-006, FR-017).
3. **Given** the price changed after the preview was shown, **When** the user confirms, **Then** nothing is charged, an updated preview is shown, and the user must confirm again (FR-017).
4. **Given** a user enters a seat count that is not a whole number, is below 1, or equals the current count, **When** they request a preview, **Then** the request is refused with an explanation and no preview or charge is produced (FR-019).

---

### User Story 2 - Track a submitted change and recover from failures (Priority: P1)

After confirming, the customer sees a clear status until the billing provider reports the
final result. Errors are explained safely, and retrying never charges twice.

**Why this priority**: Support needs a clear state when a change is pending, rejected, or fails
after submission. The provider can accept a request before its final result arrives, and a
retry with a mismatched request identity can create a duplicate charge.

**Independent Test**: Submit a change, then simulate two cases: the provider rejects it after
accepting it, and the user retries it. The test passes when the states are shown correctly
and at most one charge is made.

**Acceptance Scenarios**:

1. **Given** a confirmed change that the provider has accepted but not finalized, **When** the user views the account, **Then** the change is shown as Pending with what was requested and when (FR-012).
2. **Given** a pending change, **When** the provider reports completion, rejection, or failure, **Then** the account shows Completed, Rejected, or Failed, and a support agent viewing the account sees the same state (FR-012, FR-013).
3. **Given** a user confirmed a charged change and the response was interrupted, **When** they retry or click confirm again, **Then** at most one change and one charge result (FR-014).
4. **Given** the provider returns an error that contains internal details, **When** it is shown to the customer, **Then** the message has no provider internals and states a next step (FR-015).
5. **Given** an account already has a pending change, **When** any user tries to start another change, **Then** the new request is blocked before submission and the existing pending change is shown (FR-010).

---

### User Story 3 - View the subscription with role-appropriate controls (Priority: P2)

Every user can see their plan, seats, billing cadence, renewal date and any pending change.
Only permitted roles see or can use change controls.

**Why this priority**: Showing the subscription is the base for every other story. Keeping
viewers read-only is a security expectation.

**Independent Test**: Sign in as each role and confirm which details are visible and which
actions are available.

**Acceptance Scenarios**:

1. **Given** any user with access to an account, **When** they open it, **Then** they see the plan, seat count, billing cadence, renewal date and any pending change (FR-001).
2. **Given** a viewer on the TinyForms account, **When** they open the account or try any change by any route, **Then** no change can be started and the subscription is shown read-only (FR-002).
3. **Given** a user who lost the right to make changes after they opened a preview, **When** they confirm, **Then** the change is refused and nothing is charged (FR-003).

---

### User Story 4 - Downgrade, reduce seats, or cancel (Priority: P3)

An account owner or billing admin requests a lower plan, fewer seats or cancellation. They see
when it takes effect and what they will pay afterward.

**Why this priority**: Customers asked for it, but the timing, refund and permission policies
are unresolved (see FR-004, FR-007 and FR-008), so it cannot be finalized yet.

**Independent Test**: Request a downgrade and check that the effective date and resulting
price are shown before confirmation and on the account afterward.

**Acceptance Scenarios**:

1. **Given** a change that will not take effect immediately, **When** the user reviews it, **Then** the effective date, the resulting plan or seat count and the resulting recurring price are shown before confirmation (FR-009).
2. **Given** a scheduled change has been confirmed, **When** any user views the account, **Then** it is shown as a pending change with its effective date (FR-009, FR-012).

---

### Edge Cases

- A second change is attempted while one is already pending, for example Northstar Clinic's existing seat-increase request. The provider allows only one pending change, so the attempt must be blocked (FR-010). Whether the pending change can be withdrawn or replaced is unresolved (FR-011).
- The user double-clicks confirm, or retries after a timeout (FR-014).
- The provider accepts a request and later reports failure or rejection (FR-012).
- A provider error contains sensitive internal detail (FR-015).
- The price or plan changes between the preview and the confirmation (FR-017).
- The user's role changes, or is revoked, between the preview and the confirmation (FR-002, FR-003).
- A seat count is entered that is not a whole number, is zero, or is unchanged (FR-019). A reduction below the seats currently in use is unresolved (FR-008).
- An account's stored renewal date is already in the past. The sample data has renewal dates from July to September 2026, which are before the current date. A scheduled change cannot use a past effective date (FR-009).
- A customer wants an immediate cancellation, but the provider cannot refund an immediate cancellation automatically (FR-007).
- An Enterprise account's change may need internal approval before it is submitted (FR-016).
- A downgrade is scheduled and the customer then wants an upgrade before renewal (FR-010, FR-011).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST show every user with access to an account its plan, seat count, billing cadence, renewal date and any pending change.
- **FR-002**: System MUST keep users with the viewer role read-only. They cannot preview, submit, withdraw or approve any subscription change.
- **FR-003**: Account owners and billing admins MUST be able to request upgrades, downgrades and seat changes. Permission MUST be re-checked when the change is confirmed.
- **FR-004**: System MUST restrict cancellation to [NEEDS CLARIFICATION: account owners only, or account owners and every billing admin? Security flagged this as unclear.]
- **FR-005**: System MUST show a price preview before the user confirms any change that results in a charge. The preview MUST include the prorated amount, the charge date and the resulting recurring price.
- **FR-006**: Upgrades and seat increases MUST take effect immediately once confirmed, and the prorated amount MUST be charged at that time.
- **FR-007**: Downgrades and cancellations MUST take effect at [NEEDS CLARIFICATION: the next renewal date, as Finance proposes, or immediately, as some customers expect according to Support? If immediately, what is the refund policy, given that the provider cannot refund immediate cancellations automatically?]
- **FR-008**: Seat decreases MUST take effect at [NEEDS CLARIFICATION: Is a seat decrease treated as a downgrade, and therefore scheduled, or applied immediately? Can seats be reduced below the number currently in use?]
- **FR-009**: For any change that does not take effect immediately, the system MUST show, before confirmation and on the account afterward:
  - the effective date, which must not be in the past
  - the resulting plan or seat count
  - the resulting recurring price
- **FR-010**: System MUST allow at most one pending change per account. While a change is pending, the system MUST block any new change before it is submitted and show the existing pending change.
- **FR-011**: While a change is pending, users MUST be able to [NEEDS CLARIFICATION: Can they withdraw or replace the pending change, or only wait for it to complete? Who may withdraw it?]
- **FR-012**: System MUST show each submitted change as Pending until the provider reports a final result, then as Completed, Rejected or Failed. Each state MUST include the requested change and the time it was submitted.
- **FR-013**: Support agents MUST be able to see the same change state and history that the customer sees for an account.
- **FR-014**: Each confirmed change MUST produce at most one change and at most one charge, even when it is retried, resubmitted or confirmed twice.
- **FR-015**: System MUST replace provider error details with a safe customer message that states what happened and what to do next. The internal detail MUST stay available for support diagnosis.
- **FR-016**: Changes on Enterprise accounts MUST [NEEDS CLARIFICATION: Is an approval step required before submission? If so, who approves it and which change types does it cover? Product says this "has not been decided."]
- **FR-017**: The amount charged MUST equal the amount shown in the confirmed preview. If the preview is no longer valid, the system MUST show a new preview and require the user to confirm again before charging.
- **FR-018**: The first release MUST offer self-service for [NEEDS CLARIFICATION: Which of upgrade, downgrade, seat change and cancellation are in the first release? Actions not included must point the customer to support.]
- **FR-019**: A requested seat count MUST be a whole number, at least 1, and different from the current count. Otherwise the system MUST refuse it with an explanation before any preview or charge.

### Key Entities *(include if feature involves data)*

- **Subscription account**: A customer company's subscription. It has a plan, a seat count, a billing cadence (monthly or annual), a renewal date and at most one pending change.
- **User role**: A person's permission on an account. The possible roles are account owner, billing admin and viewer.
- **Change request**: A requested upgrade, downgrade, seat change or cancellation. It records the requester, the time of the request, the effective timing, the status (Pending, Completed, Rejected or Failed) and a safe outcome message.
- **Price preview**: The amount quoted before confirmation. It covers the prorated amount, the charge date, the resulting recurring price and the effective date. It becomes invalid if the underlying price or account changes.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Support tickets that ask for upgrades, downgrades, cancellations or seat changes fall by [NEEDS CLARIFICATION: target reduction, baseline period and measurement window; none has been approved].
- **SC-002**: The amount charged equals the confirmed preview in 100% of charged changes during acceptance testing.
- **SC-003**: No duplicate charges or duplicate changes occur in retry and double-confirm tests.
- **SC-004**: 100% of attempts by viewers to start, withdraw or approve a change are refused.
- **SC-005**: No account ever has more than one pending change, and every blocked second attempt shows the existing pending change.
- **SC-006**: Every submitted change shows one of Pending, Completed, Rejected or Failed, and customer-facing messages contain no provider internals in 100% of tested error cases.
- **SC-007**: In usability testing, at least 90% of authorized users complete an upgrade or seat increase, from opening the account to confirmation, in under 3 minutes without help.

## Assumptions

- **Evidence**: This draft draws on the following sources:
  - `subscription-management-app/docs/feature-request.md`
  - `subscription-management-app/docs/stakeholder-notes.md`: unapproved, partly conflicting notes
  - `subscription-management-app/docs/billing-constraints.md`: verified provider capabilities, not product policy
  - `subscription-management-app/src/`
- **Current technical facts**:
  - Today's workspace only shows subscription data. It has no management workflow.
  - Each account records its plan, seats, cadence, renewal date, one role, and an optional free-text pending change.
  - There is no record of prices, billing term start or change history.
  - The provider can do the following:
    - preview proration before confirmation
    - apply upgrades and seat increases immediately
    - schedule downgrades and cancellations for the end of the term
  - The provider also has these limits:
    - it cannot refund immediate cancellations automatically
    - it allows only one pending request per account
    - it can report a final result after first accepting a request
    - retrying a request without the same request identity can create a duplicate charge
    - its errors contain internal details
- **Provisional assumptions**: These come from unapproved stakeholder notes and are not product decisions. They make the following requirements conditional:
  - FR-002: viewers are read-only (Security note).
  - FR-003: owners and billing admins manage plans (Product note).
  - FR-005 and FR-017: price impact is shown before a charged change is confirmed (Finance note).
  - FR-006: immediate prorated charging (Finance note).
  - FR-009: scheduled changes show the effective date and resulting price.
  - FR-013: support agents see the customer's change state (Support note).
  - FR-019: a minimum of 1 seat; plan-specific seat minimums are unknown.
- The role recorded on each account is the role of the person currently viewing it.
- Customers learn the final outcome of a change by viewing the account. No other notification channel is assumed.

## Readiness

- Status: Needs decisions
- Blocked: FR-004, FR-007, FR-008, FR-011, FR-016, FR-018
- Conditional: FR-002, FR-003, FR-005, FR-006, FR-009, FR-013, FR-017, FR-019
