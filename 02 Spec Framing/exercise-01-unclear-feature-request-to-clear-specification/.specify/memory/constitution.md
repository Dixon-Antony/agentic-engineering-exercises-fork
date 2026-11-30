<!--
Sync Impact Report
- Version change: (unratified template) → 1.0.0
- Modified principles: all template placeholders replaced
  - [PRINCIPLE_1_NAME] → I. Source-Grounded Claims
  - [PRINCIPLE_2_NAME] → II. Classified Knowledge
  - [PRINCIPLE_3_NAME] → III. No Invented Approval
  - [PRINCIPLE_4_NAME] → IV. Outcome-Defined Specification
  - [PRINCIPLE_5_NAME] → V. Independent Checklist Review
- Added sections: Traceability & Status Reporting; Scope Boundaries; Governance
- Removed sections: none
- Source: docs/workflow-principles.md (process rules only; no product policy added)
- Follow-up TODOs: none
-->

# Spec Framing Exercise 01 Constitution

## Core Principles

### I. Source-Grounded Claims

Before making a claim, agents MUST read the supplied feature request, the stakeholder notes,
the billing constraints and the existing source. Every statement in a feature document MUST be
traceable to one of those inputs or be labeled as an assumption or a question.

### II. Classified Knowledge

Every specification statement MUST be classified as one of the following:
- a current technical fact
- an approved product decision
- a provisional assumption
- an unanswered question

These categories MUST NOT be blended. A statement without a source is not a fact or a decision.

### III. No Invented Approval (NON-NEGOTIABLE)

Agents MUST NOT record stakeholder approval that the sources do not show. Unanswered
high-impact questions MUST stay open and visible, even when a command suggests a default or
reaches its clarification limit.

Rationale: An invented answer looks settled and hides the decision that is really needed.

### IV. Outcome-Defined Specification

The specification MUST define:
- user-visible outcomes
- scope, with explicit in-scope and out-of-scope items
- measurable success criteria
- failure scenarios and boundary scenarios

### V. Independent Checklist Review

A generated checklist MUST get a separate review pass. An item MAY be checked only when it has
a written assessment that cites its source. Generating a checklist does not count as reviewing
it.

## Traceability & Status Reporting

- Native Spec Kit feature documents and the review trail MUST be kept, not overwritten or
  discarded.
- While any blocker remains, the reported status MUST be "Needs decisions". A blocker is an
  unanswered high-impact question or an unchecked checklist item.
- Any difference between this workflow and the upstream Spec Kit defaults MUST be recorded in
  the workflow inventory.

## Scope Boundaries

- Work stops after specification, clarification, checklist review and revision.
- Agents MUST NOT implement application code.
- Agents MUST NOT modify protected starter inputs.
- These principles govern process only. They MUST NOT be cited as answers to product-policy
  questions.

## Governance

This constitution governs every Spec Kit command run in this exercise, and it takes precedence
over command defaults that conflict with it.

- **Amendments**: Each amendment MUST update this file, include a Sync Impact Report and bump
  the version.
- **Versioning**: Follow semantic versioning:
  - MAJOR: a principle is removed or redefined.
  - MINOR: a principle or section is added or materially expanded.
  - PATCH: a wording-only change.
- **Compliance**: Each clarification, checklist and review step MUST check its output against
  these principles and report any deviation.

**Version**: 1.0.0 | **Ratified**: 2026-11-30 | **Last Amended**: 2026-11-30
