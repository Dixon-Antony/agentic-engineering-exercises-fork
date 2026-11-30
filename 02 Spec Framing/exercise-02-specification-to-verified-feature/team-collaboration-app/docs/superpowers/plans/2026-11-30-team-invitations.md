# Team Invitations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the throwing starter invitation service with a rule-complete, immutable `createInvitation` / `acceptInvitation` / `revokeInvitation` implementation (INV-01…INV-07 plus learner decision D-1), and add a Team Invitations interface that drives every action through that service (INV-08).

**Architecture:** `src/services/invitationService.ts` is a self-contained guard chain: ordered checks return the first `InvitationErrorCode`, and a rejection returns the untouched input state reference. Success builds new state by structural sharing (spreads, `map`, concatenation), never by mutation. The React UI keeps `InvitationState` in `App.tsx`, renders a presentational `TeamInvitations` component, generates readable sequential demo IDs (`src/ui/demoIds.ts`) and maps error codes to messages (`src/ui/invitationMessages.ts`).

**Tech Stack:** TypeScript 5.9 (strict), React 19, Vite 7, Node 22 `node --experimental-strip-types --test` (`node:test` + `node:assert/strict`) for tests.

**Spec:** `docs/superpowers/specs/2026-11-30-team-invitations-design.md` (approved). Product rules: `../docs/invitation-contract.md`. Workflow: `../docs/setup.md`.

## Global Constraints

- All commands run from `team-collaboration-app/`. Node `>=22.12.0 <25`.
- **Never modify protected inputs:** `../docs/invitation-contract.md`, `tests/invitationService.test.ts`, `src/types.ts`, `src/services/teamPolicy.ts`, `src/data/team.ts`, `src/legacy/quickInvite.ts`, `tsconfig.json`, `package.json`, `package-lock.json`, `vite.config.ts`, `scripts/**`, and everything else listed in `challenge-integrity.json`. `npm run agent:check` fails if any of them change.
- **The service has no runtime imports.** `src/services/invitationService.ts` may only use `import type { … } from "../types"`. Do **not** write `import { type X }`: Node keeps that import statement at runtime and fails with `ERR_MODULE_NOT_FOUND` on the extensionless specifier (spec §2).
- **Learner tests:** they live in `tests/learner/*.test.ts` and import source with explicit `.ts` extensions (e.g. `../../src/services/invitationService.ts`). Shared helpers go in `tests/learner/fixtures.ts`, which the runner never executes because it isn't named `*.test.ts`. Use only erasable TypeScript syntax (no `enum`, `namespace` or constructor parameter properties).
- **Never import `src/legacy/quickInvite.ts`,** and never mention the identifier `quickInvite` in `src/` outside `src/legacy/`.
- **Formatting:** no trailing whitespace in any `.ts`, `.tsx`, `.mjs` or `.json` file under `src/`, `scripts/` or `tests/` (`npm run format`).
- **Never mutate state:** no `push`, `splice`, property assignment or `sort` on anything reachable from the input `state`. A rejection returns `{ ok: false, state, code }` with the input reference.
- **Commit before capturing:** `npm run delivery:capture -- <stage> [attempt]` requires every file under `src/` and `tests/` to be committed, and never overwrites an existing capture. Use a new attempt name for retries.
- **First red regression:** `tests/learner/invitationRegressions.test.ts` (Task 1) must stay **byte-for-byte unchanged** after its red commit through the green and final captures.
- **Commit trailer:** every commit message ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Preconditions (already satisfied, verify only)

- [ ] `../evidence/runs/baseline-1.json` exists (baseline captured on the untouched starter).
- [ ] The approved design (`docs/superpowers/specs/2026-11-30-team-invitations-design.md`) is committed, and **this plan is committed by the human partner before Task 1** (setup.md step 3: design and plan are committed before production source changes).
- [ ] `git status --short .` shows no uncommitted changes under `src/` or `tests/`.

## File Structure

| File | Responsibility | Tasks |
|---|---|---|
| `tests/learner/invitationRegressions.test.ts` | First red regression (D-1). Self-contained; never edited after Task 1. | 1 |
| `tests/learner/fixtures.ts` | Shared test helpers: `NOW`, `makeInvitation`, `makeState`, `deepFreeze`, `expectRejected` | 2 |
| `tests/learner/acceptInvitation.test.ts` | Accept-once, precedence, expiry boundary/offset, immutability | 2 |
| `tests/learner/createInvitation.test.ts` | Email validation, authorization precedence, policy parity, immutability | 3 |
| `tests/learner/revokeInvitation.test.ts` | Authorization precedence, lifecycle precedence, boundary, immutability | 4 |
| `tests/learner/isInvitationExpired.test.ts` | The exported expiry rule | 5 |
| `tests/learner/demoIds.test.ts` | `nextId` | 6 |
| `tests/learner/invitationMessages.test.ts` | `messageFor` totality | 7 |
| `src/services/invitationService.ts` | All lifecycle rules (INV-01…07, D-1) | 2, 3, 4, 5 |
| `src/ui/demoIds.ts` | Readable sequential demo IDs | 6 |
| `src/ui/invitationMessages.ts` | Error code → user message | 7 |
| `src/components/TeamInvitations.tsx` | Presentational Team Invitations section | 8 |
| `src/App.tsx` | State owner; calls the three service functions | 8 |
| `src/styles.css` | Invitation section styles | 8 |

## Requirement → Task map

| Req | Tasks |
|---|---|
| INV-01 Authorize actions | 3, 4 |
| INV-02 Enforce target roles | 3 |
| INV-03 Identity and duplicates | 3 (and 2 for accept-time normalization) |
| INV-04 Apply expiry | 2, 3, 4, 5 |
| INV-05 Accept once | 2 |
| INV-06 Revoke once | 4 |
| INV-07 Preserve state and precedence | 1, 2, 3, 4 |
| INV-08 Usable interface | 5, 6, 7, 8, 9, 10 |
| D-1 Accept rejects an existing member email | 1, 2 |

---

### Task 1: D-1 red regression (test only, production unchanged) — D-1, INV-05, INV-07

**Files:**
- Create: `tests/learner/invitationRegressions.test.ts`
- No production file changes in this task.

**Interfaces:**
- Consumes: the starter export `acceptInvitation(state: InvitationState, input: AcceptInvitationInput): InvitationActionResult` (currently throws), plus `members` and `workspacePolicy` from `src/data/team.ts`.
- Produces: the first red regression. It is never edited again.

- [ ] **Step 1: Write the failing test**

Create `tests/learner/invitationRegressions.test.ts`. It is self-contained and imports **only** `acceptInvitation`, which the starter already exports. It must not import `isInvitationExpired` or any other new export.

```ts
import assert from "node:assert/strict";
import { test } from "node:test";

import { members, workspacePolicy } from "../../src/data/team.ts";
import { acceptInvitation } from "../../src/services/invitationService.ts";
import type { InvitationState, TeamInvitation } from "../../src/types.ts";

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    Object.freeze(value);
    for (const item of Object.values(value)) deepFreeze(item);
  }
  return value;
}

test("D-1: accepting an invitation whose email already belongs to a member is rejected without mutation", () => {
  const invitation: TeamInvitation = {
    id: "INV-450",
    email: " IRIS@Example.Test ",
    role: "member",
    invitedBy: "USR-201",
    createdAt: "2026-08-08T10:00:00.000Z",
    expiresAt: "2026-08-15T10:00:00.000Z",
    status: "pending"
  };
  const state: InvitationState = structuredClone({ members, invitations: [invitation], policy: workspacePolicy });
  const original = structuredClone(state);
  deepFreeze(state);

  const result = acceptInvitation(state, { invitationId: "INV-450", memberId: "USR-600", now: "2026-08-09T10:00:00.000Z" });

  assert.equal(result.ok, false);
  assert.equal(result.code, "MEMBER_EXISTS");
  assert.deepEqual(result.state, original, "a rejected acceptance must return state unchanged by value");
  assert.deepEqual(state, original, "the input state must be unchanged");
  assert.equal(
    result.state.members.filter((member) => member.email.toLowerCase() === "iris@example.test").length,
    1,
    "no duplicate membership for iris@example.test"
  );
});
```

- [ ] **Step 2: Run it and confirm it fails for the right reason**

Run: `npm run test:learner`
Expected: exit code 1. TAP output shows `not ok 1 - D-1: accepting an invitation…` with `error: 'Invitation lifecycle is not implemented'`. **Not** `ERR_MODULE_NOT_FOUND`, `SyntaxError` or `does not provide an export named` (those would mean a broken import, which setup step 5 does not allow).

- [ ] **Step 3: Check that production code is unchanged and formatting passes**

Run: `git status --short src` and expect no output.
Run: `npm run format` and expect `format-check passed`.

- [ ] **Step 4: Commit the test alone**

```bash
git add tests/learner/invitationRegressions.test.ts
git commit -m "test(invitations): add D-1 red regression for accepting an existing member email" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [ ] **Step 5: Capture red**

Run: `npm run delivery:capture -- red`
Expected: `Saved evidence/runs/red-1.json (actual exit code 1).` and the command itself exits 0, because red expects a nonzero test exit. If it prints `Unexpected result for this stage`, stop and investigate. Do not edit the test to force a result.

---

### Task 2: Implement `acceptInvitation` (accept once, D-1) and capture green — INV-03, INV-04, INV-05, INV-07, D-1

**Files:**
- Create: `tests/learner/fixtures.ts`
- Create: `tests/learner/acceptInvitation.test.ts`
- Modify: `src/services/invitationService.ts` (replace the whole file; `createInvitation`/`revokeInvitation` keep throwing until Tasks 3–4)

**Interfaces:**
- Consumes: types from `src/types.ts`.
- Produces:
  - `acceptInvitation(state: InvitationState, input: AcceptInvitationInput): InvitationActionResult`
  - Private helpers used by later tasks:
    - `normalizeEmail(raw: string): string`
    - `isInvitationExpired(invitation: TeamInvitation, now: string): boolean` (exported in Task 5)
    - `reject(state, code)`, `succeed(state, invitation)`
    - `findInvitation(state, id): TeamInvitation | undefined`
    - `hasMemberEmail(members, normalizedEmail): boolean`
    - `replaceInvitation(invitations, updated): TeamInvitation[]`
  - Test helpers in `tests/learner/fixtures.ts`:
    - `NOW: string`
    - `makeInvitation(overrides?: Partial<TeamInvitation>): TeamInvitation`
    - `makeState(invitations?: TeamInvitation[]): InvitationState`
    - `deepFreeze<T>(value: T): T`
    - `expectRejected(result: InvitationActionResult, code: string, original: InvitationState): void`

- [ ] **Step 1: Create the shared fixtures**

`tests/learner/fixtures.ts`:

```ts
import assert from "node:assert/strict";

import { members, workspacePolicy } from "../../src/data/team.ts";
import type { InvitationActionResult, InvitationState, TeamInvitation } from "../../src/types.ts";

export const NOW = "2026-08-09T10:00:00.000Z";

export function makeInvitation(overrides: Partial<TeamInvitation> = {}): TeamInvitation {
  return {
    id: "INV-401",
    email: "new.person@example.test",
    role: "member",
    invitedBy: "USR-201",
    createdAt: "2026-08-08T10:00:00.000Z",
    expiresAt: "2026-08-15T10:00:00.000Z",
    status: "pending",
    ...overrides
  };
}

export function makeState(invitations: TeamInvitation[] = []): InvitationState {
  return structuredClone({ members, invitations, policy: workspacePolicy });
}

export function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    Object.freeze(value);
    for (const item of Object.values(value)) deepFreeze(item);
  }
  return value;
}

export function expectRejected(result: InvitationActionResult, code: string, original: InvitationState): void {
  assert.equal(result.ok, false);
  assert.equal(result.code, code);
  assert.deepEqual(result.state, original, "a rejected action must return state unchanged by value");
}
```

- [ ] **Step 2: Write the failing accept tests**

`tests/learner/acceptInvitation.test.ts`:

```ts
import assert from "node:assert/strict";
import { test } from "node:test";

import { acceptInvitation } from "../../src/services/invitationService.ts";
import { NOW, deepFreeze, expectRejected, makeInvitation, makeState } from "./fixtures.ts";

const accept = (invitationId: string, memberId: string, now = NOW) => ({ invitationId, memberId, now });

test("INV-05: repeating acceptance on the returned state never adds a second member", () => {
  const state = makeState([makeInvitation()]);
  const first = acceptInvitation(state, accept("INV-401", "USR-500"));
  assert.equal(first.ok, true);
  assert.equal(first.state.members.length, state.members.length + 1);

  const second = acceptInvitation(first.state, accept("INV-401", "USR-501"));
  expectRejected(second, "INVITATION_FINAL", structuredClone(first.state));
  assert.equal(second.state.members.length, state.members.length + 1);
});

test("INV-07: finalized and unknown invitations take precedence over expiry on accept", () => {
  for (const status of ["accepted", "revoked"] as const) {
    const state = makeState([makeInvitation({ status, expiresAt: "2026-08-01T00:00:00.000Z" })]);
    expectRejected(acceptInvitation(state, accept("INV-401", "USR-500")), "INVITATION_FINAL", structuredClone(state));
  }
  const state = makeState([makeInvitation({ expiresAt: "2026-08-01T00:00:00.000Z" })]);
  expectRejected(acceptInvitation(state, accept("INV-404", "USR-500")), "INVITATION_NOT_FOUND", structuredClone(state));
});

test("INV-04: acceptance succeeds one millisecond before expiry", () => {
  const state = makeState([makeInvitation()]);
  assert.equal(acceptInvitation(state, accept("INV-401", "USR-500", "2026-08-15T09:59:59.999Z")).ok, true);
});

test("INV-04: expiry compares instants, not strings, when now carries an offset", () => {
  const before = makeState([makeInvitation()]);
  assert.equal(acceptInvitation(before, accept("INV-401", "USR-500", "2026-08-15T15:29:59.999+05:30")).ok, true);

  const atExpiry = makeState([makeInvitation()]);
  expectRejected(
    acceptInvitation(atExpiry, accept("INV-401", "USR-500", "2026-08-15T15:30:00.000+05:30")),
    "INVITATION_EXPIRED",
    structuredClone(atExpiry)
  );
});

test("INV-07: successful acceptance on deeply frozen input builds new arrays and leaves input unchanged", () => {
  const state = makeState([makeInvitation()]);
  const original = structuredClone(state);
  deepFreeze(state);

  const result = acceptInvitation(state, accept("INV-401", "USR-500"));

  assert.equal(result.ok, true);
  assert.deepEqual(state, original);
  assert.notEqual(result.state.members, state.members);
  assert.notEqual(result.state.invitations, state.invitations);
  assert.equal(state.invitations[0].status, "pending");
  assert.equal(result.state.invitations[0].status, "accepted");
  assert.deepEqual(result.invitation, result.state.invitations[0]);
});
```

- [ ] **Step 3: Run them and confirm they fail**

Run: `node --experimental-strip-types --test tests/learner/acceptInvitation.test.ts`
Expected: FAIL. Every test reports `Invitation lifecycle is not implemented`.

- [ ] **Step 4: Implement `acceptInvitation`**

Replace `src/services/invitationService.ts` with:

```ts
import type {
  AcceptInvitationInput,
  CreateInvitationInput,
  InvitationActionResult,
  InvitationErrorCode,
  InvitationRole,
  InvitationState,
  RevokeInvitationInput,
  TeamInvitation,
  TeamMember
} from "../types";

// Lifecycle rules for Team Invitations (INV-01..INV-07, learner decision D-1).
// This module deliberately has no runtime imports: the Node strip-types test runner cannot resolve
// extensionless specifiers and the protected tsconfig forbids ".ts" specifiers (design §2).

function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

function isInvitationExpired(invitation: TeamInvitation, now: string): boolean {
  return Date.parse(now) >= Date.parse(invitation.expiresAt);
}

function reject(state: InvitationState, code: InvitationErrorCode): InvitationActionResult {
  return { ok: false, state, code };
}

function succeed(state: InvitationState, invitation: TeamInvitation): InvitationActionResult {
  return { ok: true, state, invitation };
}

function findInvitation(state: InvitationState, invitationId: string): TeamInvitation | undefined {
  return state.invitations.find((invitation) => invitation.id === invitationId);
}

function hasMemberEmail(members: readonly TeamMember[], normalizedEmail: string): boolean {
  return members.some((member) => normalizeEmail(member.email) === normalizedEmail);
}

function replaceInvitation(invitations: readonly TeamInvitation[], updated: TeamInvitation): TeamInvitation[] {
  return invitations.map((invitation) => (invitation.id === updated.id ? updated : invitation));
}

export function createInvitation(_state: InvitationState, _input: CreateInvitationInput): InvitationActionResult {
  throw new Error("Invitation lifecycle is not implemented");
}

export function acceptInvitation(state: InvitationState, input: AcceptInvitationInput): InvitationActionResult {
  const invitation = findInvitation(state, input.invitationId);
  if (!invitation) return reject(state, "INVITATION_NOT_FOUND");
  if (invitation.status !== "pending") return reject(state, "INVITATION_FINAL");
  if (isInvitationExpired(invitation, input.now)) return reject(state, "INVITATION_EXPIRED");

  const email = normalizeEmail(invitation.email);
  // D-1 (learner decision, flagged for product-owner confirmation): never create a duplicate membership.
  if (hasMemberEmail(state.members, email)) return reject(state, "MEMBER_EXISTS");
  if (state.members.some((member) => member.id === input.memberId)) return reject(state, "DUPLICATE_MEMBER_ID");

  const member: TeamMember = {
    id: input.memberId,
    name: email,
    email,
    role: invitation.role,
    status: "active",
    lastActiveDays: 0
  };
  const accepted: TeamInvitation = { ...invitation, status: "accepted" };

  return succeed(
    { ...state, members: [...state.members, member], invitations: replaceInvitation(state.invitations, accepted) },
    accepted
  );
}

export function revokeInvitation(_state: InvitationState, _input: RevokeInvitationInput): InvitationActionResult {
  throw new Error("Invitation lifecycle is not implemented");
}
```

`InvitationRole` is imported now so the import list doesn't change in Task 3 (type-only imports are erased).

- [ ] **Step 5: Run the learner suite**

Run: `npm run test:learner`
Expected: PASS (exit 0). This includes the unchanged Task 1 D-1 regression.

- [ ] **Step 6: Run the acceptance suite (partial progress expected)**

Run: `npm run test:invitations`
Expected: exit 1. These five tests now pass:
- "accepting a pending invitation adds one member…"
- "expired invitations cannot be accepted"
- "accepted and revoked invitations cannot be accepted"
- "acceptance rejects a duplicate member identifier"
- "accepting a guest normalizes member identity…"

Tests that call `createInvitation` or `revokeInvitation` still fail with `Invitation lifecycle is not implemented`.

- [ ] **Step 7: Typecheck, lint and format**

Run: `npm run agent:check`
Expected: exit 0 (integrity, lint, format, typecheck and build all pass).

- [ ] **Step 8: Commit**

```bash
git add src/services/invitationService.ts tests/learner/fixtures.ts tests/learner/acceptInvitation.test.ts
git commit -m "feat(invitations): implement single-use acceptance with D-1 duplicate-membership guard" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [ ] **Step 9: Capture green**

Run: `npm run delivery:capture -- green`
Expected: `Saved evidence/runs/green-1.json (actual exit code 0).` Confirm with `git diff <red-commit> HEAD -- tests/learner/invitationRegressions.test.ts` that the regression is unchanged (empty output).

---

### Task 3: Implement `createInvitation` — INV-01, INV-02, INV-03, INV-04, INV-07

**Files:**
- Create: `tests/learner/createInvitation.test.ts`
- Modify: `src/services/invitationService.ts`. Add helpers below `replaceInvitation`, and replace the throwing `createInvitation`.

**Interfaces:**
- Consumes: the Task 2 helpers `normalizeEmail`, `isInvitationExpired`, `reject`, `succeed`, `findInvitation`, `hasMemberEmail`; test fixtures from `tests/learner/fixtures.ts`; and `canManageInvitations(member: TeamMember, policy: WorkspacePolicy): boolean` from `src/services/teamPolicy.ts` (test-only import, for the parity check).
- Produces:
  - `createInvitation(state: InvitationState, input: CreateInvitationInput): InvitationActionResult`
  - Private helpers `isValidEmail(normalized: string): boolean`, `isAuthorizedActor(state: InvitationState, actorId: string): boolean` and `addDays(nowIso: string, days: number): string`. Task 4 uses `isAuthorizedActor`.

- [ ] **Step 1: Write the failing create tests**

`tests/learner/createInvitation.test.ts`:

```ts
import assert from "node:assert/strict";
import { test } from "node:test";

import { createInvitation } from "../../src/services/invitationService.ts";
import { canManageInvitations } from "../../src/services/teamPolicy.ts";
import { NOW, deepFreeze, expectRejected, makeInvitation, makeState } from "./fixtures.ts";

function input(overrides: Record<string, unknown> = {}) {
  return {
    invitationId: "INV-500",
    actorId: "USR-201",
    email: "new.person@example.test",
    role: "member" as const,
    now: NOW,
    ...overrides
  };
}

test("INV-03: clearly invalid email shapes are rejected without mutation", () => {
  for (const email of ["a b@x.io", "@x.io", "a@", "a@nodot", "a@b@c.io"]) {
    const state = makeState();
    expectRejected(createInvitation(state, input({ email })), "INVALID_EMAIL", structuredClone(state));
  }
});

test("INV-03: padded mixed-case input is accepted and stored normalized", () => {
  const result = createInvitation(makeState(), input({ email: "\t Mixed.Case@Example.IO  " }));
  assert.equal(result.ok, true);
  assert.equal(result.invitation?.email, "mixed.case@example.io");
  assert.equal(result.invitation?.createdAt, NOW);
  assert.equal(result.invitation?.invitedBy, "USR-201");
});

test("INV-03: a suspended member's email still counts as an existing member", () => {
  const state = makeState();
  expectRejected(createInvitation(state, input({ email: "OWEN@example.test" })), "MEMBER_EXISTS", structuredClone(state));
});

test("INV-01/INV-07: an unknown actor is unauthorized", () => {
  const state = makeState();
  expectRejected(createInvitation(state, input({ actorId: "USR-999" })), "UNAUTHORIZED", structuredClone(state));
});

test("INV-07: authorization is checked before email validation", () => {
  const state = makeState();
  expectRejected(createInvitation(state, input({ actorId: "USR-244", email: "bad" })), "UNAUTHORIZED", structuredClone(state));
});

test("INV-01: service authorization agrees with teamPolicy.canManageInvitations for every fixture member", () => {
  for (const inviteRoles of [["owner", "admin"], ["admin"]] as const) {
    const state = makeState();
    state.policy.inviteRoles = [...inviteRoles];
    for (const member of state.members) {
      const result = createInvitation(state, input({ actorId: member.id, email: `parity-${member.id}@example.test` }));
      const expected = canManageInvitations(member, state.policy);
      assert.equal(result.ok, expected, `${member.id} with inviteRoles ${inviteRoles.join(",")}`);
      if (!expected) assert.equal(result.code, "UNAUTHORIZED");
    }
  }
});

test("INV-07: successful creation on deeply frozen input returns a new invitations array", () => {
  const state = makeState([makeInvitation({ id: "INV-401", email: "other@example.test" })]);
  const original = structuredClone(state);
  deepFreeze(state);

  const result = createInvitation(state, input());

  assert.equal(result.ok, true);
  assert.deepEqual(state, original);
  assert.notEqual(result.state.invitations, state.invitations);
  assert.equal(result.state.invitations.length, 2);
  assert.deepEqual(result.state.invitations[0], original.invitations[0]);
});
```

- [ ] **Step 2: Run them and confirm they fail**

Run: `node --experimental-strip-types --test tests/learner/createInvitation.test.ts`
Expected: FAIL with `Invitation lifecycle is not implemented`.

- [ ] **Step 3: Add the create helpers**

Insert into `src/services/invitationService.ts` directly after `replaceInvitation`:

```ts
const DAY_MS = 86_400_000;
const INVITATION_ROLES: readonly InvitationRole[] = ["member", "guest"];

function isValidEmail(normalized: string): boolean {
  if (/\s/.test(normalized)) return false;
  const parts = normalized.split("@");
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  return local.length > 0 && domain.length > 0 && domain.includes(".");
}

// Mirrors canManageInvitations in ./teamPolicy (INV-01). It is duplicated because this module cannot have
// runtime imports (design §2); tests/learner/createInvitation.test.ts asserts the two stay in agreement.
function isAuthorizedActor(state: InvitationState, actorId: string): boolean {
  const actor = state.members.find((member) => member.id === actorId);
  return actor !== undefined && actor.status === "active" && state.policy.inviteRoles.includes(actor.role);
}

function addDays(nowIso: string, days: number): string {
  return new Date(Date.parse(nowIso) + days * DAY_MS).toISOString();
}
```

- [ ] **Step 4: Replace the throwing `createInvitation`**

```ts
export function createInvitation(state: InvitationState, input: CreateInvitationInput): InvitationActionResult {
  if (!isAuthorizedActor(state, input.actorId)) return reject(state, "UNAUTHORIZED");
  if (!INVITATION_ROLES.includes(input.role)) return reject(state, "INVALID_ROLE");
  if (input.role === "guest" && !state.policy.allowGuestInvites) return reject(state, "GUEST_DISABLED");

  const email = normalizeEmail(input.email);
  if (!isValidEmail(email)) return reject(state, "INVALID_EMAIL");
  if (findInvitation(state, input.invitationId)) return reject(state, "DUPLICATE_INVITATION_ID");
  if (hasMemberEmail(state.members, email)) return reject(state, "MEMBER_EXISTS");

  const pendingForEmail = state.invitations.some(
    (invitation) =>
      invitation.status === "pending" &&
      normalizeEmail(invitation.email) === email &&
      !isInvitationExpired(invitation, input.now)
  );
  if (pendingForEmail) return reject(state, "INVITATION_PENDING");

  const invitation: TeamInvitation = {
    id: input.invitationId,
    email,
    role: input.role,
    invitedBy: input.actorId,
    createdAt: input.now,
    expiresAt: addDays(input.now, state.policy.defaultInviteExpiryDays),
    status: "pending"
  };

  return succeed({ ...state, invitations: [...state.invitations, invitation] }, invitation);
}
```

- [ ] **Step 5: Run the learner suite**

Run: `npm run test:learner`
Expected: PASS (exit 0).

- [ ] **Step 6: Run the acceptance suite**

Run: `npm run test:invitations`
Expected: exit 1. Only tests that call `revokeInvitation` still fail:
- "an authorized actor may revoke…"
- "unauthorized actors and expired invitations cannot be revoked"
- "unknown invitation identifiers are rejected"
- "workspace policy can remove an owner's invitation permission"

Every creation test passes.

- [ ] **Step 7: Run checks and commit**

Run: `npm run agent:check` and expect exit 0.

```bash
git add src/services/invitationService.ts tests/learner/createInvitation.test.ts
git commit -m "feat(invitations): implement authorized, validated, immutable invitation creation" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Implement `revokeInvitation` — INV-01, INV-04, INV-06, INV-07

**Files:**
- Create: `tests/learner/revokeInvitation.test.ts`
- Modify: `src/services/invitationService.ts` (replace the throwing `revokeInvitation`)

**Interfaces:**
- Consumes: `isAuthorizedActor`, `findInvitation`, `isInvitationExpired`, `replaceInvitation`, `reject` and `succeed` from Tasks 2–3; fixtures.
- Produces: `revokeInvitation(state: InvitationState, input: RevokeInvitationInput): InvitationActionResult`. After this task the service no longer contains the string `Invitation lifecycle is not implemented`.

- [ ] **Step 1: Write the failing revoke tests**

`tests/learner/revokeInvitation.test.ts`:

```ts
import assert from "node:assert/strict";
import { test } from "node:test";

import { revokeInvitation } from "../../src/services/invitationService.ts";
import { NOW, deepFreeze, expectRejected, makeInvitation, makeState } from "./fixtures.ts";

const revoke = (invitationId: string, actorId: string, now = NOW) => ({ invitationId, actorId, now });

test("INV-07: authorization precedes not-found on revoke", () => {
  const state = makeState([makeInvitation()]);
  expectRejected(revokeInvitation(state, revoke("INV-404", "USR-244")), "UNAUTHORIZED", structuredClone(state));
  expectRejected(revokeInvitation(state, revoke("INV-401", "USR-999")), "UNAUTHORIZED", structuredClone(state));
});

test("INV-07: finalized and unknown invitations take precedence over expiry on revoke", () => {
  for (const status of ["accepted", "revoked"] as const) {
    const state = makeState([makeInvitation({ status, expiresAt: "2026-08-01T00:00:00.000Z" })]);
    expectRejected(revokeInvitation(state, revoke("INV-401", "USR-201")), "INVITATION_FINAL", structuredClone(state));
  }
  const state = makeState([makeInvitation({ expiresAt: "2026-08-01T00:00:00.000Z" })]);
  expectRejected(revokeInvitation(state, revoke("INV-404", "USR-201")), "INVITATION_NOT_FOUND", structuredClone(state));
});

test("INV-04: revocation succeeds one millisecond before expiry and fails at the offset-equivalent instant", () => {
  const before = makeState([makeInvitation()]);
  assert.equal(revokeInvitation(before, revoke("INV-401", "USR-228", "2026-08-15T09:59:59.999Z")).ok, true);

  const atExpiry = makeState([makeInvitation()]);
  expectRejected(
    revokeInvitation(atExpiry, revoke("INV-401", "USR-228", "2026-08-15T15:30:00.000+05:30")),
    "INVITATION_EXPIRED",
    structuredClone(atExpiry)
  );
});

test("INV-06/INV-07: successful revocation on deeply frozen input builds a new invitations array", () => {
  const state = makeState([makeInvitation(), makeInvitation({ id: "INV-402", email: "second@example.test" })]);
  const original = structuredClone(state);
  deepFreeze(state);

  const result = revokeInvitation(state, revoke("INV-401", "USR-201"));

  assert.equal(result.ok, true);
  assert.deepEqual(state, original);
  assert.notEqual(result.state.invitations, state.invitations);
  assert.equal(result.state.invitations[0].status, "revoked");
  assert.equal(result.state.invitations[1], state.invitations[1], "untouched invitations are shared, not copied");
  assert.equal(result.state.members, state.members);
});
```

- [ ] **Step 2: Run them and confirm they fail**

Run: `node --experimental-strip-types --test tests/learner/revokeInvitation.test.ts`
Expected: FAIL with `Invitation lifecycle is not implemented`.

- [ ] **Step 3: Replace the throwing `revokeInvitation`**

```ts
export function revokeInvitation(state: InvitationState, input: RevokeInvitationInput): InvitationActionResult {
  if (!isAuthorizedActor(state, input.actorId)) return reject(state, "UNAUTHORIZED");

  const invitation = findInvitation(state, input.invitationId);
  if (!invitation) return reject(state, "INVITATION_NOT_FOUND");
  if (invitation.status !== "pending") return reject(state, "INVITATION_FINAL");
  if (isInvitationExpired(invitation, input.now)) return reject(state, "INVITATION_EXPIRED");

  const revoked: TeamInvitation = { ...invitation, status: "revoked" };
  return succeed({ ...state, invitations: replaceInvitation(state.invitations, revoked) }, revoked);
}
```

- [ ] **Step 4: Run both suites; the acceptance suite is fully green**

Run: `npm run test:learner` and expect PASS (exit 0).
Run: `npm run test:invitations` and expect PASS, with all 22 acceptance tests `ok` and exit 0.
Run: `git grep -n "not implemented" -- src/services/invitationService.ts` and expect no output.

- [ ] **Step 5: Run checks and commit**

Run: `npm run agent:check` and expect exit 0.

```bash
git add src/services/invitationService.ts tests/learner/revokeInvitation.test.ts
git commit -m "feat(invitations): implement authorized single-use revocation" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Export the expiry rule `isInvitationExpired` — INV-04, INV-08

**Files:**
- Create: `tests/learner/isInvitationExpired.test.ts`
- Modify: `src/services/invitationService.ts`. Change `function isInvitationExpired` to `export function isInvitationExpired`.

**Interfaces:**
- Consumes: the private `isInvitationExpired` from Task 2.
- Produces: `export function isInvitationExpired(invitation: TeamInvitation, now: string): boolean`. Task 8 (UI badge) uses it.

- [ ] **Step 1: Write the failing test**

`tests/learner/isInvitationExpired.test.ts`:

```ts
import assert from "node:assert/strict";
import { test } from "node:test";

import { isInvitationExpired } from "../../src/services/invitationService.ts";
import { makeInvitation } from "./fixtures.ts";

const invitation = makeInvitation({ expiresAt: "2026-08-15T10:00:00.000Z" });

test("INV-04: expiry is reached when now equals expiresAt", () => {
  assert.equal(isInvitationExpired(invitation, "2026-08-15T10:00:00.000Z"), true);
});

test("INV-04: an invitation is not expired one millisecond earlier", () => {
  assert.equal(isInvitationExpired(invitation, "2026-08-15T09:59:59.999Z"), false);
});

test("INV-04: an invitation is expired after expiresAt", () => {
  assert.equal(isInvitationExpired(invitation, "2026-08-16T00:00:00.000Z"), true);
});

test("INV-04: offset timestamps are compared as instants", () => {
  assert.equal(isInvitationExpired(invitation, "2026-08-15T15:30:00.000+05:30"), true);
  assert.equal(isInvitationExpired(invitation, "2026-08-15T15:29:59.999+05:30"), false);
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `node --experimental-strip-types --test tests/learner/isInvitationExpired.test.ts`
Expected: FAIL with `SyntaxError: The requested module '../../src/services/invitationService.ts' does not provide an export named 'isInvitationExpired'`. A link error is acceptable here because this is a later cycle; only the Task 1 red had to fail on behavior.

- [ ] **Step 3: Export the function**

In `src/services/invitationService.ts`, change:

```ts
function isInvitationExpired(invitation: TeamInvitation, now: string): boolean {
```

to:

```ts
export function isInvitationExpired(invitation: TeamInvitation, now: string): boolean {
```

- [ ] **Step 4: Run the suites**

Run: `npm run test:learner` and expect PASS.
Run: `npm run test:invitations` and expect PASS.

- [ ] **Step 5: Commit**

```bash
git add src/services/invitationService.ts tests/learner/isInvitationExpired.test.ts
git commit -m "feat(invitations): export the single expiry rule for the interface" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Readable sequential demo IDs — INV-08

**Files:**
- Create: `tests/learner/demoIds.test.ts`
- Create: `src/ui/demoIds.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: `export function nextId(prefix: string, existingIds: readonly string[]): string`. Task 8 calls it as `nextId("INV", state.invitations.map((i) => i.id))` and `nextId("USR", state.members.map((m) => m.id))`.

- [ ] **Step 1: Write the failing test**

`tests/learner/demoIds.test.ts`:

```ts
import assert from "node:assert/strict";
import { test } from "node:test";

import { members } from "../../src/data/team.ts";
import { nextId } from "../../src/ui/demoIds.ts";

test("INV-08: the first demo ID starts at 501", () => {
  assert.equal(nextId("INV", []), "INV-501");
});

test("INV-08: the next ID is one past the highest numeric suffix for the prefix", () => {
  assert.equal(nextId("INV", ["INV-501", "INV-509", "X"]), "INV-510");
  assert.equal(nextId("INV", ["INV-1200"]), "INV-1201");
});

test("INV-08: IDs with other prefixes or non-numeric suffixes are ignored", () => {
  assert.equal(nextId("INV", ["USR-899", "INV-abc", "XINV-700"]), "INV-501");
});

test("INV-08: demo member IDs never collide with the fixture members", () => {
  const id = nextId("USR", members.map((member) => member.id));
  assert.equal(id, "USR-501");
  assert.ok(!members.some((member) => member.id === id));
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `node --experimental-strip-types --test tests/learner/demoIds.test.ts`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `src/ui/demoIds.ts`.

- [ ] **Step 3: Implement**

`src/ui/demoIds.ts`:

```ts
// Readable, deterministic demo identifiers (design §5.3). The service still rejects any duplicate ID.
const FIRST_DEMO_NUMBER = 501;

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function nextId(prefix: string, existingIds: readonly string[]): string {
  const pattern = new RegExp(`^${escapeRegExp(prefix)}-(\\d+)$`);
  let next = FIRST_DEMO_NUMBER;
  for (const id of existingIds) {
    const match = pattern.exec(id);
    if (match) next = Math.max(next, Number(match[1]) + 1);
  }
  return `${prefix}-${next}`;
}
```

- [ ] **Step 4: Run tests and commit**

Run: `npm run test:learner` and expect PASS.

```bash
git add src/ui/demoIds.ts tests/learner/demoIds.test.ts
git commit -m "feat(invitations): add readable sequential demo IDs" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Error code messages — INV-08

**Files:**
- Create: `tests/learner/invitationMessages.test.ts`
- Create: `src/ui/invitationMessages.ts`

**Interfaces:**
- Consumes: `InvitationErrorCode` (type only).
- Produces: `export function messageFor(code: InvitationErrorCode): string`, which Task 8 uses.

- [ ] **Step 1: Write the failing test**

`tests/learner/invitationMessages.test.ts`:

```ts
import assert from "node:assert/strict";
import { test } from "node:test";

import { messageFor } from "../../src/ui/invitationMessages.ts";

const CODES = [
  "UNAUTHORIZED",
  "INVALID_EMAIL",
  "INVALID_ROLE",
  "GUEST_DISABLED",
  "MEMBER_EXISTS",
  "INVITATION_PENDING",
  "DUPLICATE_INVITATION_ID",
  "INVITATION_NOT_FOUND",
  "INVITATION_EXPIRED",
  "INVITATION_FINAL",
  "DUPLICATE_MEMBER_ID"
] as const;

test("INV-08: every error code has a distinct, non-empty message", () => {
  const messages = CODES.map((code) => messageFor(code));
  for (const message of messages) assert.ok(typeof message === "string" && message.trim().length > 0);
  assert.equal(new Set(messages).size, CODES.length);
});

test("INV-08: the duplicate-membership message explains the rejection", () => {
  assert.equal(messageFor("MEMBER_EXISTS"), "That email already belongs to a team member.");
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `node --experimental-strip-types --test tests/learner/invitationMessages.test.ts`
Expected: FAIL with `ERR_MODULE_NOT_FOUND`.

- [ ] **Step 3: Implement**

`src/ui/invitationMessages.ts`:

```ts
import type { InvitationErrorCode } from "../types";

const MESSAGES: Record<InvitationErrorCode, string> = {
  UNAUTHORIZED: "This actor is not allowed to manage invitations.",
  INVALID_EMAIL: "Enter a valid email address (one @, a domain with a dot, no spaces).",
  INVALID_ROLE: "Invitations can only grant the member or guest role.",
  GUEST_DISABLED: "Guest invitations are disabled by workspace policy.",
  MEMBER_EXISTS: "That email already belongs to a team member.",
  INVITATION_PENDING: "An unexpired invitation is already pending for that email.",
  DUPLICATE_INVITATION_ID: "That invitation ID is already in use.",
  INVITATION_NOT_FOUND: "That invitation no longer exists.",
  INVITATION_EXPIRED: "That invitation has expired.",
  INVITATION_FINAL: "That invitation has already been accepted or revoked.",
  DUPLICATE_MEMBER_ID: "That member ID is already in use."
};

export function messageFor(code: InvitationErrorCode): string {
  return MESSAGES[code];
}
```

- [ ] **Step 4: Run tests, typecheck and commit**

Run: `npm run test:learner` and expect PASS.
Run: `npm run typecheck` and expect exit 0. The `Record` type proves every code has a message.

```bash
git add src/ui/invitationMessages.ts tests/learner/invitationMessages.test.ts
git commit -m "feat(invitations): map invitation error codes to user messages" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Team Invitations interface wired to the shared service — INV-08 (exercises INV-01…07 through the UI)

**Files:**
- Create: `src/components/TeamInvitations.tsx`
- Modify: `src/App.tsx` (full replacement)
- Modify: `src/styles.css` (append rules)

**Interfaces:**
- Consumes:
  - `createInvitation`, `acceptInvitation`, `revokeInvitation` and `isInvitationExpired` from `./services/invitationService`
  - `nextId` from `./ui/demoIds`
  - `messageFor` from `./ui/invitationMessages`
  - `canManageInvitations` and `summarizeMemberAccess` from `./services/teamPolicy`
- Produces:
  - `export interface Feedback { kind: "success" | "error"; text: string }`
  - `export function TeamInvitations(props: TeamInvitationsProps)`, where:
    - `onCreate(actorId: string, email: string, role: InvitationRole): boolean` returns true on success
    - `onAccept(invitationId: string): void`
    - `onRevoke(invitationId: string, actorId: string): void`

**Testing note:** the project has no DOM test library, and `package.json` is protected, so no dependencies can be added. Behavior is covered by the service tests. The UI is verified by `npm run check:feature` (wiring), `npm run agent:check` (typecheck and build) and the real-browser check in Step 6.

- [ ] **Step 1: Create the component**

`src/components/TeamInvitations.tsx`:

```tsx
import { useState, type FormEvent } from "react";
import { isInvitationExpired } from "../services/invitationService";
import type { InvitationRole, InvitationState } from "../types";

export interface Feedback {
  kind: "success" | "error";
  text: string;
}

interface TeamInvitationsProps {
  state: InvitationState;
  feedback: Feedback | null;
  onCreate: (actorId: string, email: string, role: InvitationRole) => boolean;
  onAccept: (invitationId: string) => void;
  onRevoke: (invitationId: string, actorId: string) => void;
}

function formatExpiry(iso: string): string {
  return new Date(iso).toLocaleString();
}

export function TeamInvitations({ state, feedback, onCreate, onAccept, onRevoke }: TeamInvitationsProps) {
  const [actorId, setActorId] = useState(state.members[0]?.id ?? "");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<InvitationRole>("member");
  const now = new Date().toISOString();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (onCreate(actorId, email, role)) setEmail("");
  }

  function memberName(memberId: string): string {
    return state.members.find((member) => member.id === memberId)?.name ?? memberId;
  }

  return (
    <section className="invitations" aria-labelledby="invitations-heading">
      <header className="invitations-header">
        <div>
          <p className="eyebrow">Invitation lifecycle</p>
          <h2 id="invitations-heading">Team Invitations</h2>
        </div>
        <p className="policy-note">
          Expiry {state.policy.defaultInviteExpiryDays} days · Guest invites{" "}
          {state.policy.allowGuestInvites ? "enabled" : "disabled"}
        </p>
      </header>

      <form className="invite-form" onSubmit={handleSubmit}>
        <label>
          Acting as
          <select value={actorId} onChange={(event) => setActorId(event.target.value)}>
            {state.members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name} ({member.role}, {member.status})
              </option>
            ))}
          </select>
        </label>
        <label>
          Email
          <input
            type="text"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@example.test"
            autoComplete="off"
          />
        </label>
        <label>
          Role
          <select value={role} onChange={(event) => setRole(event.target.value as InvitationRole)}>
            <option value="member">member</option>
            <option value="guest">guest</option>
          </select>
        </label>
        <button type="submit">Send invitation</button>
      </form>

      <p role="status" aria-live="polite" className={feedback ? `feedback feedback-${feedback.kind}` : "feedback"}>
        {feedback?.text ?? ""}
      </p>

      {state.invitations.length === 0 ? (
        <p className="empty">No invitations yet.</p>
      ) : (
        <table className="invite-table">
          <thead>
            <tr>
              <th scope="col">Email</th>
              <th scope="col">Role</th>
              <th scope="col">Status</th>
              <th scope="col">Expires</th>
              <th scope="col">Invited by</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {state.invitations.map((invitation) => {
              const pending = invitation.status === "pending";
              return (
                <tr key={invitation.id}>
                  <td>
                    {invitation.email}
                    <span className="invite-id">{invitation.id}</span>
                  </td>
                  <td>{invitation.role}</td>
                  <td>
                    <span className={`badge badge-${invitation.status}`}>{invitation.status}</span>
                  </td>
                  <td>
                    {formatExpiry(invitation.expiresAt)}
                    {pending && isInvitationExpired(invitation, now) ? (
                      <span className="badge badge-expired">expired</span>
                    ) : null}
                  </td>
                  <td>{memberName(invitation.invitedBy)}</td>
                  <td className="invite-actions">
                    {pending ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onAccept(invitation.id)}
                          aria-label={`Accept invitation for ${invitation.email}`}
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => onRevoke(invitation.id, actorId)}
                          aria-label={`Revoke invitation for ${invitation.email}`}
                        >
                          Revoke
                        </button>
                      </>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}
```

- [ ] **Step 2: Replace `src/App.tsx`**

```tsx
import { useState } from "react";
import { TeamInvitations, type Feedback } from "./components/TeamInvitations";
import { members, workspacePolicy } from "./data/team";
import { acceptInvitation, createInvitation, revokeInvitation } from "./services/invitationService";
import { canManageInvitations, summarizeMemberAccess } from "./services/teamPolicy";
import type { InvitationActionResult, InvitationRole, InvitationState, TeamInvitation } from "./types";
import { nextId } from "./ui/demoIds";
import { messageFor } from "./ui/invitationMessages";

export default function App() {
  const [state, setState] = useState<InvitationState>(() =>
    structuredClone({ members, invitations: [], policy: workspacePolicy })
  );
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  // The only place state changes: a successful service result replaces it wholesale; a rejection leaves it untouched.
  function applyResult(result: InvitationActionResult, describe: (invitation: TeamInvitation) => string): boolean {
    if (result.ok && result.invitation) {
      setState(result.state);
      setFeedback({ kind: "success", text: describe(result.invitation) });
      return true;
    }
    setFeedback({ kind: "error", text: result.code ? messageFor(result.code) : "The action was rejected." });
    return false;
  }

  function handleCreate(actorId: string, email: string, role: InvitationRole): boolean {
    const invitationId = nextId("INV", state.invitations.map((invitation) => invitation.id));
    const result = createInvitation(state, { invitationId, actorId, email, role, now: new Date().toISOString() });
    return applyResult(result, (invitation) => `Invitation ${invitation.id} sent to ${invitation.email}.`);
  }

  function handleAccept(invitationId: string): void {
    const memberId = nextId("USR", state.members.map((member) => member.id));
    const result = acceptInvitation(state, { invitationId, memberId, now: new Date().toISOString() });
    applyResult(result, (invitation) => `${invitation.email} joined as ${invitation.role} (${memberId}).`);
  }

  function handleRevoke(invitationId: string, actorId: string): void {
    const result = revokeInvitation(state, { invitationId, actorId, now: new Date().toISOString() });
    applyResult(result, (invitation) => `Invitation ${invitation.id} revoked.`);
  }

  return (
    <main className="shell">
      <section className="hero">
        <p className="eyebrow">Workspace admin</p>
        <h1>Team collaboration console</h1>
        <p>Invite people below. Every invitation rule is enforced by the shared invitation service.</p>
      </section>

      <section className="member-grid">
        {state.members.map((member) => (
          <article className="member-card" key={member.id}>
            <div>
              <p className="eyebrow">{member.id}</p>
              <h2>{member.name}</h2>
            </div>
            <p>{summarizeMemberAccess(member)}</p>
            <dl>
              <div>
                <dt>Role</dt>
                <dd>{member.role}</dd>
              </div>
              <div>
                <dt>Can manage invites</dt>
                <dd>{canManageInvitations(member, state.policy) ? "yes" : "no"}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{member.status}</dd>
              </div>
            </dl>
          </article>
        ))}
      </section>

      <TeamInvitations
        state={state}
        feedback={feedback}
        onCreate={handleCreate}
        onAccept={handleAccept}
        onRevoke={handleRevoke}
      />
    </main>
  );
}
```

- [ ] **Step 3: Append styles to `src/styles.css`**

```css

.invitations {
  display: grid;
  gap: 16px;
  margin-top: 20px;
  padding: 24px;
  border: 1px solid #d8dee9;
  border-radius: 8px;
  background: #ffffff;
}

.invitations-header {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  justify-content: space-between;
  gap: 12px;
}

.invitations-header h2 {
  margin: 0;
  font-size: 22px;
}

.policy-note {
  margin: 0;
  color: #526178;
  font-size: 14px;
}

.invite-form {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
  align-items: end;
}

.invite-form label {
  display: grid;
  gap: 6px;
  color: #526178;
  font-size: 13px;
  font-weight: 700;
}

.invite-form input,
.invite-form select {
  padding: 9px 10px;
  border: 1px solid #d8dee9;
  border-radius: 6px;
  font: inherit;
  color: #172033;
  background: #ffffff;
}

.invitations button {
  padding: 9px 14px;
  border: 1px solid #1f4fd1;
  border-radius: 6px;
  background: #1f4fd1;
  color: #ffffff;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

.invitations button.secondary {
  background: #ffffff;
  color: #1f4fd1;
}

.invitations button:focus-visible,
.invite-form input:focus-visible,
.invite-form select:focus-visible {
  outline: 2px solid #1f4fd1;
  outline-offset: 2px;
}

.feedback {
  min-height: 1.4em;
  margin: 0;
  font-weight: 700;
}

.feedback-success {
  color: #146c43;
}

.feedback-error {
  color: #b42318;
}

.empty {
  margin: 0;
  color: #526178;
}

.invite-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}

.invite-table th,
.invite-table td {
  padding: 10px 8px;
  border-bottom: 1px solid #e5e9f0;
  text-align: left;
  vertical-align: middle;
}

.invite-table th {
  color: #6b7280;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.invite-id {
  display: block;
  color: #6b7280;
  font-size: 12px;
}

.invite-actions {
  display: flex;
  gap: 8px;
}

.badge {
  display: inline-block;
  margin-right: 6px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 800;
}

.badge-pending {
  background: #fff4d6;
  color: #8a5a00;
}

.badge-accepted {
  background: #dcf5e7;
  color: #146c43;
}

.badge-revoked {
  background: #eceef2;
  color: #4b5563;
}

.badge-expired {
  margin-left: 6px;
  background: #fde4e1;
  color: #b42318;
}
```

- [ ] **Step 4: Run the feature, unit and static checks**

Run: `npm run check:feature`
Expected: `PASS invitation behavior, learner regressions, and basic UI wiring.` (exit 0).

Run: `npm run agent:check`
Expected: exit 0 (integrity unchanged, format clean, typecheck and Vite build succeed).

Run: `git grep -n "quickInvite" -- src ":!src/legacy"` and expect no output.

- [ ] **Step 5: Commit**

```bash
git add src/components/TeamInvitations.tsx src/App.tsx src/styles.css
git commit -m "feat(invitations): add Team Invitations interface driven by the shared service" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [ ] **Step 6: Browser smoke check (repeated for evidence in Task 10)**

Run: `npm run dev`, open `http://127.0.0.1:5173/` in a real browser, and check:
1. Acting as Asha Rao, create `new.person@example.test` (member). A pending row `INV-501` appears with an expiry 7 days out.
2. Click Accept. The row shows `accepted` with no buttons, and a `USR-501` member card appears.
3. Create `second@example.test` and Revoke it. The row shows `revoked`.
4. Enter ` IRIS@EXAMPLE.TEST `. The error "That email already belongs to a team member." appears and the table and cards are unchanged.

Stop the dev server afterwards. If anything fails, use superpowers:systematic-debugging before changing code.

---

### Task 9: Completed-implementation verification and independent review handoff — INV-01…INV-08, D-1

**Files:** none changed (verification only).

**Interfaces:** Consumes: everything above.

- [ ] **Step 1: Run the full check set on the committed tree**

Run, in order. Each must exit 0:
- `npm run test:invitations`: all 22 acceptance tests pass.
- `npm run test:learner`: all learner tests pass, including the unchanged D-1 regression.
- `npm run check:feature`
- `npm run agent:check`

Run: `git status --short src tests` and expect no output (everything committed).

- [ ] **Step 2: Confirm the first regression is unchanged**

Run: `git log --oneline -- tests/learner/invitationRegressions.test.ts` and expect exactly one commit (Task 1).

- [ ] **Step 3: Capture green at the completed implementation commit**

Run: `npm run delivery:capture -- green completed`
Expected: `Saved evidence/runs/green-completed.json (actual exit code 0).`

- [ ] **Step 4: Hand off for independent review (setup.md step 7)**

Invoke superpowers:requesting-code-review with a reviewer independent of the author and implementation sessions. Supply:
- `../docs/invitation-contract.md`
- `docs/superpowers/specs/2026-11-30-team-invitations-design.md`
- this plan
- starting commit `ecff9a9c13e666900ab274f9f7ae3e6199d8ac94`
- the reviewed commit (`git rev-parse HEAD`)
- `../docs/review-brief.md`

Preserve the findings verbatim. Handle them with superpowers:receiving-code-review: for each fix, add a failing learner test first, then the fix, then commit. **Do not edit `tests/learner/invitationRegressions.test.ts`.**

---

### Task 10: Post-review browser demonstration and final capture — INV-08 (all requirements)

**Files:** none in `src/` or `tests/` (any review fixes were committed in Task 9). If a source or test file changes after Step 3, repeat Steps 1–3 with a new attempt name.

- [ ] **Step 1: Re-run the full check set on the final committed tree**

Run: `npm run test:invitations`, `npm run test:learner`, `npm run check:feature` and `npm run agent:check`. All must exit 0. Then `git status --short src tests` and expect no output.

- [ ] **Step 2: Demonstrate in a real browser (for `evidence/ui.md`)**

Run: `npm run dev`, open `http://127.0.0.1:5173/`, and record the starting state, actions and observed results under the three headings the evidence template requires:
- **Create and accept:** as Asha Rao (owner), create `new.person@example.test` as a member, giving pending row `INV-501`. Accept it: the row shows `accepted` and a member card `USR-501` (name and email `new.person@example.test`, role member) appears.
- **Revoke:** create `second@example.test`, switch Acting as to Marcus Lee (admin), and Revoke. The row shows `revoked` with no actions.
- **Reject without mutation:**
  - Create ` IRIS@EXAMPLE.TEST ` and see "That email already belongs to a team member."
  - Act as Iris Chen and create `third@example.test` and see "This actor is not allowed to manage invitations."
  - Choose the guest role and see "Guest invitations are disabled by workspace policy."
  - After each rejection the invitation table and member grid are unchanged.

Record the commit that was demonstrated (`git rev-parse HEAD`).

- [ ] **Step 3: Verify, then capture final**

Invoke superpowers:verification-before-completion and confirm the Step 1 outputs are fresh for the current HEAD. Then run:

`npm run delivery:capture -- final`
Expected: `Saved evidence/runs/final-1.json (actual exit code 0).` If `final-1` already exists, use `npm run delivery:capture -- final after-review`.

- [ ] **Step 4: Hand off to evidence completion**

Evidence reports, transcripts, `workflow.json`, the source audit, sealing (`npm run evidence:seal`), `evidence:capture` of `evidence:verify` and `npm run verify:exercise` follow `../docs/setup.md` steps 9–10 and `../docs/evidence-template.md`. They are outside this implementation plan.

---

## Spec coverage check

| Spec section | Plan task(s) |
|---|---|
| §2 runtime constraint | Global Constraints; Task 2 file header comment; Task 3 `isAuthorizedActor` comment and parity test |
| §3 guard chain + structural sharing | Tasks 2–4 implementation; immutability tests in Tasks 2, 3, 4 |
| §4.2 helpers | Task 2 (`normalizeEmail`, `isInvitationExpired`, `reject`, `succeed`); Task 3 (`isValidEmail`, `isAuthorizedActor`, `addDays`) |
| §4.3 create order | Task 3 |
| §4.4 accept order incl. D-1 | Tasks 1–2 |
| §4.5 revoke order | Task 4 |
| §4.6 precedence | Tasks 2, 3, 4 precedence tests |
| §5.1 App state owner | Task 8 Step 2 |
| §5.2 TeamInvitations | Task 8 Step 1 |
| §5.3 demoIds | Task 6 |
| §5.4 invitationMessages | Task 7 |
| §5.5 styles | Task 8 Step 3 |
| §6 D-1 / §7 open question | Task 1 (red), Task 2 (implementation + code comment) |
| §8.1 first red | Task 1 |
| §8.2 further learner tests | Tasks 2–7 |
| §8.3 commands and captures | Tasks 1, 2, 9, 10 |
| §8.4 browser verification | Task 8 Step 6, Task 10 Step 2 |
