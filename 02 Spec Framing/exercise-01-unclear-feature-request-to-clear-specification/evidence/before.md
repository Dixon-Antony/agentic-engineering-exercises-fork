# Before: initial specification gaps

## Conditions

- Starting commit: `ecff9a9c13e666900ab274f9f7ae3e6199d8ac94`, on branch `exercise-spec-01-clear-specification`, created from `main`.
- Setup agent: Claude Code 2.1.332 (VS Code extension), model `claude-opus-5-5`. The Spec Kit stages will run in a separate headless author session launched in the exercise directory. The review will run in a second, fresh session.
- Tools:
  - Node.js v22.15.0, npm 10.9.2, Git 2.55.0.windows.3, Python 3.14.3
  - uv 0.13.10, installed for the user with pip
  - Specify CLI `specify 1.0.6`, installed with `uv tool install specify-cli --from git+https://github.com/github/spec-kit.git@v1.0.6`
- Existing configuration: the exercise directory has no `.specify/`, no `.claude/` and no `specs/` before initialization. There's no global Claude Code `settings.json`. The account has claude.ai-synced personal skills, none of them Spec Kit.
- Baseline commands, run from `subscription-management-app/`:
  - `npm run agent:check`: exit code 0.
  - `npm run spec:verify`: exit code 1, with `missing required artifact: specs/subscription-management/clarifications.md`. This is expected.
- Assessment started: 2026-11-30T06:05Z. Recorded: 2026-11-30T06:15Z.
- Human input: the learner asked to start the next competency. There were no corrections.

## Findings

The request (`subscription-management-app/docs/feature-request.md:3`), "Allow users to manage their subscriptions", gives no acceptance criteria. Line 7 says that "No acceptance criteria or final decisions have been approved". The gaps below are grouped by the five contract categories.

**Authorization**
- Product wants account owners **and** billing admins to manage plans (`stakeholder-notes.md:14`).
- Security says viewers stay read-only (`:32`), but it's unclear whether every billing admin may cancel, or only the account owner (`:33`).
- An enterprise approval workflow "has not been decided" (`:15`).
- The code models only the three roles, `account_owner | billing_admin | viewer` (`src/types.ts:3`), and has no permission logic. `getRenewalRisk` labels a viewer as "permission unclear" (`src/services/subscriptionService.ts:10`).

**Billing**
- Finance wants upgrades and seat increases charged immediately with proration (`stakeholder-notes.md:20`), and downgrades and cancellations at renewal (`:21`).
- Support reports that some customers expect them to happen immediately (`:26`). That conflicts with Finance, and no one has approved either view.
- The provider can preview prices (`billing-constraints.md:3`) and apply changes immediately or at the end of the term (`:4-5`). It can't automatically refund immediate cancellations (`:6`).
- Duplicate charges are possible when a retry doesn't reuse the idempotency key (`:9`).

**Pending changes**
- Only one pending request is allowed per account, and a second one returns a conflict (`billing-constraints.md:7`).
- Support wants no accidental conflicting second request (`stakeholder-notes.md:28`).
- The data model has one free-text `pendingChange?: string` (`src/types.ts:13`), and sample account ACCT-1188 has a pending seat increase (`src/data/subscriptions.ts`).
- Nothing defines what happens when someone tries a second change: whether it's blocked, queued, or replaces the first.

**Recovery**
- A request can be accepted before its final result arrives by webhook (`billing-constraints.md:8`).
- Provider errors contain internal details and must be translated into safe messages (`:10`, `stakeholder-notes.md:34`).
- Support needs clear pending, rejected and failed states (`:27`).
- Nothing defines retry behaviour, timeouts, or how a customer learns of a failure that happens after submission.

**Scope**
- The request lists upgrades, downgrades, cancellations and seat changes (`feature-request.md:5`).
- Product says the first release should "feel complete" even if some actions stay out of scope (`stakeholder-notes.md:16`).
- Nothing says which actions are in the first release.
- The UI is read-only today. `src/App.tsx:10` says "The management workflow is intentionally unspecified".

What's missing to frame the work: a native specification with prioritized stories, FR and SC identifiers, and Given/When/Then scenarios; a decision ledger that separates verified facts from unapproved notes and open questions; a requirements-quality checklist; and an independent review.

## Proof

- `ls -a` in the exercise directory showed only `README.md`, `docs` and `subscription-management-app`.
- `npm run agent:check`: exit 0. `npm run spec:verify`: exit 1, because the specification artifacts are missing.
- `specify --version` printed `specify 1.0.6`.
- All the line references above come from the supplied files at the starting commit.
