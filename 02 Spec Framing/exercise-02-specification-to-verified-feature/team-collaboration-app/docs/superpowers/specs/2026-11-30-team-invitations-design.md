# Team Invitations — Technical Design

- **Date:** 2026-11-30
- **Status:** Approved by human partner (design sections 1–4 approved in the brainstorming session)
- **Source of truth for product rules:** `../docs/invitation-contract.md` (INV-01 … INV-08). This design does not change product policy. The single learner decision on an uncovered gap is recorded as D-1 and flagged for product-owner confirmation.
- **Superpowers revision:** `b36e0829c6d0140e93cfef2ca599b1b07d4a7797`
- **Starter commit:** `ecff9a9c13e666900ab274f9f7ae3e6199d8ac94`

## 1. Goal and scope

Implement `createInvitation`, `acceptInvitation` and `revokeInvitation` in `src/services/invitationService.ts` against the supplied types, and deliver a visible Team Invitations interface that uses only that service. The app is an in-memory demo: no network delivery, authentication infrastructure, persistence, concurrency or deployment.

**Permitted changes:** `src/services/invitationService.ts`, `src/App.tsx`, `src/styles.css`, new focused modules under `src/`, and tests under `tests/learner/`.

**Protected (unchanged):** the specification, `tests/invitationService.test.ts`, `src/types.ts`, `src/services/teamPolicy.ts`, `src/data/team.ts`, `src/legacy/quickInvite.ts`, `tsconfig.json`, `package.json`, scripts and other files listed in `challenge-integrity.json`.

## 2. Key constraint: the service must be self-contained at runtime

The acceptance and learner suites run the service with `node --experimental-strip-types`. A probe on Node 22.15 confirmed that an extensionless relative import (`import { x } from "./b"`) fails with `ERR_MODULE_NOT_FOUND`, while `"./b.ts"` works. TypeScript rejects `.ts` import specifiers unless `allowImportingTsExtensions` is set, and `tsconfig.json` is protected.

Consequences:

- `invitationService.ts` uses **only `import type`** (erased at runtime). It cannot import `canManageInvitations` from `teamPolicy.ts` or any split-out rule module, so the rule helpers are private functions inside the service file.
- The one-line authorization rule duplicated from `teamPolicy.canManageInvitations` is commented as such and covered by a parity test (section 8).
- UI modules are bundled by Vite and may import the service without an extension.
- Learner tests import `../../src/...ts` with explicit extensions, like the acceptance suite. `tsconfig` only typechecks `src/`.

## 3. Approach

**Chosen: guard chain plus structural sharing (Approach 1).** Each public function evaluates a fixed, ordered list of checks, and each check yields an `InvitationErrorCode` or nothing. The first failure returns `{ ok: false, code, state }` with the **input state reference**, untouched. Only after every check passes is a new state built with spreads, `map` and array concatenation. Unchanged objects are shared and never mutated, so deeply frozen input works and nothing is written before validation completes. This addresses the "partial rejection" incident.

**Rejected alternatives:**

- *Clone-then-mutate* (`structuredClone` then change the copy): it reintroduces the in-place mutation pattern behind the incidents, and a missed early return could leak a half-changed copy.
- *Split rule modules* (`email.ts`, `expiry.ts`, `authorization.ts`): this is infeasible because of the runtime import constraint in section 2.

## 4. Service design — `src/services/invitationService.ts`

### 4.1 Public interface

```ts
export function createInvitation(state: InvitationState, input: CreateInvitationInput): InvitationActionResult;
export function acceptInvitation(state: InvitationState, input: AcceptInvitationInput): InvitationActionResult;
export function revokeInvitation(state: InvitationState, input: RevokeInvitationInput): InvitationActionResult;
export function isInvitationExpired(invitation: TeamInvitation, now: string): boolean;
```

`isInvitationExpired` is the single expiry rule. The UI uses it for the "expired" badge, so the rule is never re-implemented in the UI.

### 4.2 Private helpers

| Helper | Behavior | Requirement |
|---|---|---|
| `normalizeEmail(raw)` | `raw.trim().toLowerCase()` | INV-03 |
| `isValidEmail(normalized)` | Exactly one `@`; nonempty local and domain parts; domain contains `.`; no whitespace anywhere. No stricter rules are invented. | INV-03 |
| `isAuthorizedActor(state, actorId)` | Actor exists, `status === "active"`, and `policy.inviteRoles` includes the actor's role. Owners get no exemption. Mirrors `teamPolicy.canManageInvitations` (duplicated because of the runtime import constraint). | INV-01 |
| `addDays(nowIso, days)` | `new Date(Date.parse(nowIso) + days * 86_400_000).toISOString()` | INV-04 |
| `reject(state, code)` | `{ ok: false, state, code }`, the input reference unchanged | INV-07 |
| `succeed(state, invitation)` | `{ ok: true, state, invitation }` | — |

**Expiry rule:** `isInvitationExpired(inv, now)` returns `Date.parse(now) >= Date.parse(inv.expiresAt)`. It compares instants, not strings, so timestamps with different UTC offsets compare correctly (INV-04).

### 4.3 `createInvitation(state, { invitationId, actorId, email, role, now })`

Checks run in this order and the first failure wins:

1. `UNAUTHORIZED`: `!isAuthorizedActor(state, actorId)` (INV-01; authorization first per INV-07).
2. `INVALID_ROLE`: `role` is not `"member"` or `"guest"`, checked at runtime because callers can bypass the type (INV-02).
3. `GUEST_DISABLED`: `role === "guest"` and `!policy.allowGuestInvites` (INV-02).
4. `INVALID_EMAIL`: `!isValidEmail(normalizeEmail(email))`. Validation runs on the normalized value, so surrounding whitespace is accepted and internal whitespace is rejected (INV-03).
5. `DUPLICATE_INVITATION_ID`: any invitation has `id === invitationId`, whatever its status or expiry (INV-03).
6. `MEMBER_EXISTS`: any member's `normalizeEmail(member.email)` equals the normalized email, whatever the member's status (INV-03).
7. `INVITATION_PENDING`: any invitation with `status === "pending"`, a matching normalized email and `!isInvitationExpired(inv, now)`. Expired or finalized invitations do not block (INV-03, INV-04).

On success:

```ts
const invitation = {
  id: invitationId,
  email: normalizedEmail,
  role,
  invitedBy: actorId,
  createdAt: now,
  expiresAt: addDays(now, state.policy.defaultInviteExpiryDays),
  status: "pending"
};
return succeed({ ...state, invitations: [...state.invitations, invitation] }, invitation);
```

### 4.4 `acceptInvitation(state, { invitationId, memberId, now })`

There is no actor (per INV-05). Checks run in this order:

1. `INVITATION_NOT_FOUND`: no invitation with this ID (INV-05).
2. `INVITATION_FINAL`: status is `accepted` or `revoked` (INV-05; takes precedence over expiry per INV-07).
3. `INVITATION_EXPIRED`: `isInvitationExpired(inv, now)` (INV-04).
4. `MEMBER_EXISTS`: a member's normalized email equals `normalizeEmail(inv.email)`. **This is learner decision D-1** (section 6).
5. `DUPLICATE_MEMBER_ID`: a member already has `id === memberId` (INV-05).

On success:

- The new member is `{ id: memberId, name: normalizedEmail, email: normalizedEmail, role: inv.role, status: "active", lastActiveDays: 0 }`. The stored email is normalized again because seeded data may not be normalized.
- The updated invitation is `{ ...inv, status: "accepted" }`, placed through `state.invitations.map(...)`, which replaces only the matching entry.
- The new state is `{ ...state, members: [...state.members, member], invitations: updatedInvitations }`, and the result returns the updated invitation.
- Repeating acceptance on the returned state hits check 2 and never adds a second member (INV-05).

### 4.5 `revokeInvitation(state, { invitationId, actorId, now })`

1. `UNAUTHORIZED` (INV-01, first per INV-07)
2. `INVITATION_NOT_FOUND` (INV-06)
3. `INVITATION_FINAL`: accepted or revoked (INV-06, ahead of expiry per INV-07)
4. `INVITATION_EXPIRED` (INV-04)

On success, the invitation becomes `{ ...inv, status: "revoked" }` through the same `map` pattern. A revoked invitation then hits `INVITATION_FINAL` on accept (INV-06).

### 4.6 Error precedence summary

- Authorization is checked before every other create/revoke rule (INV-07).
- Unknown and finalized invitations take precedence over expiry (INV-07).
- The remaining orderings are design choices. INV-07 accepts any applicable documented error when several conditions fail at once.

## 5. UI design (INV-08)

### 5.1 `src/App.tsx` (state owner)

- `const [state, setState] = useState<InvitationState>(() => structuredClone({ members, invitations: [], policy: workspacePolicy }))`. The fixtures are copied, never shared or mutated.
- `const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(null)`.
- Handlers `handleCreate`, `handleAccept` and `handleRevoke` each:
  1. compute the ID with `nextId(...)` and `now = new Date().toISOString()` **in the event handler**, never inside a state updater, so StrictMode's double-run of updaters cannot mint two IDs;
  2. call `createInvitation(...)`, `acceptInvitation(...)` or `revokeInvitation(...)` directly. All three calls live in `App.tsx`, which satisfies the `verify-feature` wiring check;
  3. pass the result to `applyResult(result, successText)`, which calls `setState(result.state)` **only if `result.ok`** and otherwise sets error feedback from `invitationMessages`. Rejections never change the displayed invitation or member data.
- Layout: the existing hero; the member grid driven by `state.members` (accepted invitees appear, and "Can manage invites" uses `state.policy`); then `<TeamInvitations … />`.
- `src/legacy/quickInvite.ts` is never imported anywhere.

### 5.2 `src/components/TeamInvitations.tsx` (presentational)

This component holds only local form state (actor, email and role) and receives `state`, `feedback` and the callbacks as props.

- **Header:** `<h2>Team Invitations</h2>` and a policy line, e.g. "Expiry 7 days · Guest invites disabled".
- **Acting-as `<select>`:** every member as `name (role, status)`, including the member Iris and the suspended Owen so rejections can be demonstrated. One actor drives both create and revoke. Accept needs no actor.
- **Create form:**
  - Email `<input type="text">`. It is deliberately not `type="email"`, so the service, not the browser, rejects invalid addresses.
  - Role `<select>` with member and guest.
  - Submit button "Send invitation".
  - The email field is cleared only after a successful create.
- **Invitation table:** columns for email, role, status, expires (local date and time, plus an "expired" badge when `isInvitationExpired(inv, new Date().toISOString())`), invited by, and actions.
  - Rows whose stored status is `pending` show **Accept** and **Revoke**, including expired rows, so the service returns `INVITATION_EXPIRED`.
  - Finalized rows show no actions.
  - When the list is empty: "No invitations yet."
- **Feedback:** `<p role="status" aria-live="polite">` with success and error styling. Example success messages are "Invitation INV-501 sent to …", "… joined as member" and "Invitation INV-501 revoked".

### 5.3 `src/ui/demoIds.ts`

`nextId(prefix: string, existingIds: string[]): string` returns `${prefix}-${n}`. Here `n` is the larger of 501 and one more than the highest numeric suffix among IDs matching `^${prefix}-(\d+)$`; non-matching IDs are ignored. Used as `nextId("INV", state.invitations.map(i => i.id))` and `nextId("USR", state.members.map(m => m.id))`. IDs are readable and deterministic, stay clear of the fixtures' 2xx IDs, and a rejected action consumes no number. The service still rejects duplicate IDs whatever the UI does.

### 5.4 `src/ui/invitationMessages.ts`

`messageFor(code: InvitationErrorCode): string` is a total mapping over all 11 codes. Examples:

- `MEMBER_EXISTS`: "That email already belongs to a team member."
- `UNAUTHORIZED`: "This actor is not allowed to manage invitations."
- `GUEST_DISABLED`: "Guest invitations are disabled by workspace policy."

### 5.5 `src/styles.css`

Adds rules for the invitations section, form, table, status and expired badges, and success/error feedback, consistent with the existing look (white cards, `#d8dee9` borders, 8px radius).

## 6. Learner decision D-1 (gap not covered by INV-05)

**Gap:** INV-05 defines no error for accepting an invitation whose normalized email already belongs to a team member. Through the service alone this cannot happen: creation rejects `MEMBER_EXISTS` and blocks unexpired duplicate pending invitations. It can arise only from seeded or externally constructed state, e.g. a pending invitation for `iris@example.test`.

**Decision (human partner, 2026-11-30):** `acceptInvitation` rejects with `MEMBER_EXISTS` when `normalizeEmail(inv.email)` matches any member's normalized email. It is checked after `INVITATION_NOT_FOUND`, `INVITATION_FINAL` and `INVITATION_EXPIRED`, and before `DUPLICATE_MEMBER_ID`.

**Justification:** the duplicate-membership incident in `docs/support-incidents.md`, where `IRIS@EXAMPLE.TEST` coexisted with `iris@example.test`. It reuses an existing `InvitationErrorCode` and changes no other rule.

**Compatibility with the supplied acceptance tests** (checked by reading `tests/invitationService.test.ts`):

- Repeat acceptance (guest test): the second call expects `INVITATION_FINAL`. `FINAL` is checked first, so this holds even though the email is now a member.
- Accept after revoke expects `INVITATION_FINAL`, which is checked first.
- The duplicate-member-ID test uses `new.person@example.test`, which belongs to no member, so it still returns `DUPLICATE_MEMBER_ID`.
- Successful-accept tests use emails that belong to no member, so they are unaffected.

**Status:** flagged for product-owner confirmation (section 7).

## 7. Open questions for the product owner

1. **Confirm D-1:** should acceptance reject with `MEMBER_EXISTS` when the invitation email already belongs to a member? INV-05 is silent. The learner implementation rejects, per section 6. If the product owner rules otherwise, remove check 4 in section 4.4 and its learner test.

No other contradictions between the specification, types and supplied tests were found.

## 8. Test strategy

All learner tests live in `tests/learner/*.test.ts`, run by `npm run test:learner` (`node --experimental-strip-types --test`), and import source with explicit `.ts` extensions.

### 8.1 First red regression (setup step 5)

- **File:** `tests/learner/invitationRegressions.test.ts`, committed with production code unchanged, then `npm run delivery:capture -- red`.
- **Test:** D-1. A pending invitation for `" IRIS@Example.Test "` in deeply frozen state is accepted; expect `ok: false`, `code: "MEMBER_EXISTS"`, and `result.state` deep-equal to the original.
- **Imports:** only `acceptInvitation`, `createInvitation` and `revokeInvitation`, which the starter already exports. It must not import `isInvitationExpired` before that export exists, because a missing named export is an ESM link error (an import failure, not missing behavior).
- **Why it is a valid red:** against the starter it fails because `acceptInvitation` throws "Invitation lifecycle is not implemented", i.e. the behavior is missing. It passes after implementation (`npm run delivery:capture -- green`) and stays unchanged through completion.

### 8.2 Further learner tests (added test-first during the plan)

| Area | Cases | Req |
|---|---|---|
| Email validation | Reject `"a b@x.io"`, `"@x.io"`, `"a@"`, `"a@nodot"`, `"a@b@c.io"`; accept tab/space-padded mixed-case valid input, stored normalized. Clear-cut cases only. | INV-03 |
| Authorization precedence | Unknown actor ID → `UNAUTHORIZED`. Unauthorized actor plus unknown invitation → `UNAUTHORIZED` (not `NOT_FOUND`) for revoke; unauthorized actor plus invalid email → `UNAUTHORIZED` for create. | INV-01, INV-07 |
| Lifecycle precedence | Revoked and expired → `INVITATION_FINAL` for accept and revoke. | INV-07 |
| Expiry boundary | Accept and revoke succeed 1 ms before `expiresAt`. A `now` with a `+05:30` offset is compared by instant. | INV-04 |
| Immutability on success | Each successful call on deeply frozen input succeeds, leaves input deep-equal, and returns new `invitations`/`members` arrays (not the input references). | INV-07 |
| Accept once | Accept, then accept again on the returned state: members grow by exactly one. | INV-05 |
| `isInvitationExpired` | now equal → true; before → false; after → true. Added together with the export. | INV-04 |
| Policy parity | Service authorization (observed via create outcome) agrees with `teamPolicy.canManageInvitations` for every fixture member under the default policy and `inviteRoles: ["admin"]`. | INV-01 |
| `demoIds` (`tests/learner/demoIds.test.ts`) | `[]` → `INV-501`; `["INV-501","INV-509","X"]` → `INV-510`; non-matching prefixes ignored. | INV-08 |

### 8.3 Commands and checkpoints

- `npm run test:invitations`: the fixed acceptance suite, which must pass unchanged.
- `npm run test:learner`: learner regressions.
- `npm run check:feature`: both suites plus the interface wiring checks.
- `npm run agent:check`: integrity, lint, format, typecheck and build.
- `npm run delivery:capture -- baseline | red | green | final`, per `../docs/setup.md`.

### 8.4 Browser verification (INV-08)

Run `npm run dev` and in a real browser:

1. As Asha (owner), create `new.person@example.test` as a member, then **Accept**. The invitation shows `accepted` and a new member card appears.
2. Create another invitation and **Revoke** it. Its status shows `revoked` and it has no actions.
3. **Rejections:**
   - Create ` IRIS@EXAMPLE.TEST ` → "already belongs to a team member" (`MEMBER_EXISTS`).
   - Act as Iris and create → `UNAUTHORIZED`.
   - Choose the guest role → `GUEST_DISABLED`.
   - After each rejection, the invitation table and member grid are unchanged.

## 9. Traceability

| Req | Design | Verification |
|---|---|---|
| INV-01 Authorize actions | §4.2 `isAuthorizedActor`; create check 1 (§4.3), revoke check 1 (§4.5); owner not exempt | Acceptance tests (member/suspended/owner-removed-from-policy); learner precedence and policy-parity tests; UI rejection as Iris |
| INV-02 Enforce target roles | §4.3 checks 2–3 | Acceptance role/guest tests; UI guest rejection |
| INV-03 Identity and duplicates | §4.2 `normalizeEmail`/`isValidEmail`; §4.3 checks 4–7 | Acceptance email/duplicate tests; learner email-validation tests; UI `MEMBER_EXISTS` rejection |
| INV-04 Apply expiry | §4.2 `addDays`, `isInvitationExpired` (`>=`); §4.3 check 7; §4.4 check 3; §4.5 check 4 | Acceptance expiry tests; learner boundary/offset and `isInvitationExpired` tests |
| INV-05 Accept once | §4.4 order and member shape | Acceptance accept tests; learner accept-once test |
| INV-06 Revoke once | §4.5 order | Acceptance revoke tests; UI revoke demo |
| INV-07 Preserve state | §3 guard chain + structural sharing; §4.6 precedence | Acceptance frozen/no-mutation tests; learner immutability-on-success and precedence tests |
| INV-08 Usable interface | §5 App state, `TeamInvitations`, `demoIds`, `invitationMessages`, styles | `npm run check:feature`; learner `demoIds` tests; recorded browser demonstration (§8.4) |
| D-1 Accept rejects existing member email | §4.4 check 4; §6 | First red regression (§8.1); flagged in §7 |

## 10. Files

| File | Change |
|---|---|
| `src/services/invitationService.ts` | Replace the starter with the self-contained service (§4) |
| `src/App.tsx` | State owner, handlers, member grid from state (§5.1) |
| `src/components/TeamInvitations.tsx` | New presentational section (§5.2) |
| `src/ui/demoIds.ts` | New: `nextId` (§5.3) |
| `src/ui/invitationMessages.ts` | New: `messageFor` (§5.4) |
| `src/styles.css` | Invitation section styles (§5.5) |
| `tests/learner/invitationRegressions.test.ts` | New: first red (D-1) plus service regressions (§8) |
| `tests/learner/demoIds.test.ts` | New: ID generation tests (§8.2) |
