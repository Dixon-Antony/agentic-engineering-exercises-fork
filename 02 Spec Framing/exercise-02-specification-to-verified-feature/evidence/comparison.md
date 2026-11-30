# Comparison: unfinished starter vs. delivered feature

## Changes

| Requirement | Starter (`ecff9a9`) | Delivered (`d0bc0c1`) | Verified by |
|---|---|---|---|
| INV-01 Authorize | No invitation logic; `canManageInvitations` unused | `isAuthorizedActor` (active and role in `inviteRoles`, owners not exempt), checked first in create and revoke | Supplied create tests; learner parity, suspended-owner/admin and precedence tests |
| INV-02 Target roles | The legacy helper accepted any role and ignored the guest policy | `INVALID_ROLE` at runtime, and `GUEST_DISABLED` | Supplied "target roles and the guest policy" test |
| INV-03 Identity and duplicates | Mixed-case duplicates possible (incident) | Trim and lowercase both incoming and stored emails; spec-exact validity rule; `MEMBER_EXISTS`, `INVITATION_PENDING` (unexpired only) and `DUPLICATE_INVITATION_ID` | Supplied tests; learner email-shape and stored-normalization tests (R-01); UI `MEMBER_EXISTS` demo |
| INV-04 Expiry | None | `addDays` from policy; `>=` on instants; `isInvitationExpired` shared with the UI | Supplied tests; learner boundary and offset tests |
| INV-05 Accept once | Double acceptance possible (incident) | Pending and unexpired only; member shape from the normalized email; finalized afterwards | Supplied tests; learner repeat-accept and member-shape tests (R-02); UI accept demo |
| INV-06 Revoke once | None | Authorize, then not-found, finalized and expired checks; becomes revoked | Supplied tests; learner precedence and frozen tests; UI revoke demo |
| INV-07 Preserve state | The legacy helper mutated the caller's array | Guard chain plus structural sharing; precedence as specified; legacy helper unused | Supplied frozen-state test; learner deep-freeze tests |
| INV-08 Interface | Member list only | Team Invitations section driven by the shared service, with feedback and no mutation on rejection | `check:feature`; browser demo ([ui.md](ui.md)) |

Design adjustments and debugging along the way:
- **Runtime import constraint.** Brainstorming found that extensionless runtime imports between source files fail under Node type stripping, and `tsconfig` is protected. So the service holds its own small `isAuthorizedActor`, a copy of `teamPolicy`'s rule kept in step by a parity test.
- **Learner decision D-1.** An extra acceptance guard, `MEMBER_EXISTS`, covers a gap INV-05 doesn't address. It was recorded in design §6 and §7 and is still pending product-owner confirmation.
- **Layout fixes.** The Task 8 browser smoke check found three layout defects: a long email overflowing its member card, a misaligned Actions column, and an overlapping select. They were fixed test-first (`1ec8fb5`), using `superpowers:systematic-debugging`.
- **Review fixes.** Both Important findings (R-01, R-02) were addressed with mutation-killing learner tests. R-05, R-06 and R-07 were addressed, and only the Minor findings R-03 and R-04 were deferred. The first R-04 mutation run removed the wrong guard line. It was redone, and the log names the exact line removed.

## Verified

- **Superpowers use:** the skills were actually invoked in the author transcript in this order: brainstorming, writing-plans, executing-plans with using-git-worktrees (verify only), test-driven-development, systematic-debugging, requesting-code-review, receiving-code-review, and verification-before-completion. Design approval (08:57:09Z) came before writing-plans (08:58:54Z), and both artifacts were committed before any production change.
- **Test-first:** the red capture failed on the unchanged starter, and green and final passed with the same regression file. Each later task wrote failing tests first.
- **Independent review:** a separate session reviewed `1ec8fb5`. It found real gaps that tests alone hadn't exposed: mutants survived for the stored-email normalization (R-01) and the new member's name (R-02).
- **Browser demonstration:** the running UI was driven in real Chrome at the final source commit.
- **Final verification:** at `d0bc0c1`, 22 of 22 supplied and 31 of 31 learner tests pass, and `check:feature` and `agent:check` pass. `npm run verify:exercise` result: see `evidence/commands/verify.txt` and the PR.
- **Already in place before:** `teamPolicy.canManageInvitations` already encoded the INV-01 rule. The delivered service reproduces it rather than changing it.

## Remaining questions

- **D-1 (R-03).** The product owner needs to confirm the extra `MEMBER_EXISTS` check on acceptance. If they reject it, remove the check in `acceptInvitation` and its learner tests (design §7).
- **Red evidence granularity (R-04).** `red-1` doesn't isolate the D-1 guard, because the guard arrived together with the whole `acceptInvitation`. The supplementary mutation log covers it, but in a future cycle the guard should land in its own commit.
- **Browser coverage.** The guest-disabled rejection (INV-02) and the expired-row flow weren't clicked through in the browser. They're covered by the supplied and learner tests.
- **Process.** Execution used `executing-plans` rather than `subagent-driven-development`, so each capture happened at a checked step in a headless session. The 60-minute target was exceeded by a wide margin.
