# Before: unfinished invitation starter

## Conditions

- Starter commit: `ecff9a9c13e666900ab274f9f7ae3e6199d8ac94`, the untouched supplied application. Branch `exercise-spec-02-verified-feature` was created from `main`.
- Setup agent: Claude Code 2.1.332 (VS Code extension), model `claude-opus-5-5`. The Superpowers workflow will run in separate headless sessions launched in `team-collaboration-app/`.
- Superpowers: revision `b36e0829c6d0140e93cfef2ca599b1b07d4a7797`, the revision this exercise was designed against.
  - It's cloned locally and loaded per session with `claude --plugin-dir <clone>`. It isn't installed from a marketplace.
  - Upstream `main` is 6 releases newer (v7.0.2, `22f0b46`). A marketplace install would have changed the revision and the user's global plugin settings.
  - The skills present at this revision are brainstorming, writing-plans, executing-plans, subagent-driven-development, test-driven-development, requesting-code-review, receiving-code-review, verification-before-completion, using-git-worktrees and finishing-a-development-branch, plus others.
- Runtime: Node.js v22.15.0, npm 10.9.2, Git 2.55.0.windows.3, Windows 11. Chrome and Edge are installed for the browser demonstration.
- Assessment started: about 2026-11-30T07:30Z (baseline capture at 07:37:12Z).

## Findings

What the starter does today, and which requirements it doesn't meet:

| Requirement | Starter state |
|---|---|
| INV-01 Authorize actions | `src/services/teamPolicy.ts` has `canManageInvitations` (active and role in `inviteRoles`), but no invitation function uses it. |
| INV-02 Enforce target roles | Not implemented. The legacy `quickInvite` takes any role and ignores `allowGuestInvites`. |
| INV-03 Identity and duplicates | Not implemented. The incidents describe `IRIS@EXAMPLE.TEST` being invited despite the existing member `iris@example.test`. |
| INV-04 Expiry | Not implemented. The policy has `defaultInviteExpiryDays: 7`, but nothing computes `expiresAt` or checks it. |
| INV-05 Accept once | Not implemented. An incident describes acceptance twice from two tabs, and acceptance after expiry. |
| INV-06 Revoke once | Not implemented. |
| INV-07 Preserve state | The legacy helper `src/legacy/quickInvite.ts` pushes into the caller's `members` array, which is the mutating pattern the incidents describe. All three service functions throw `Invitation lifecycle is not implemented`. |
| INV-08 Usable interface | `src/App.tsx` only lists members. It has no Team Invitations section, no actions, and no feedback. |

Supplied acceptance suite (`tests/invitationService.test.ts`): 22 tests, all failing because the service throws. There are no learner tests, so `npm run test:learner` reports "Add a meaningful regression test under tests/learner/".

Product rules are fixed by `docs/invitation-contract.md`. The design and task breakdown are the learner's to decide.

## Proof

- `npm ci`, then `npm run agent:check`: exit 0. The starter passes static checks.
- `npm run delivery:capture -- baseline`: [runs/baseline-1.txt](runs/baseline-1.txt) and [runs/baseline-1.json](runs/baseline-1.json) at `ecff9a9`, exit code 1, with `# tests 22`, `# pass 0`, `# fail 22`. The first failure is `error: 'Invitation lifecycle is not implemented'`.
- The code line references above are from the starter files at `ecff9a9`.
