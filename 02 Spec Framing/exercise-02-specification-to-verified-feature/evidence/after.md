# After: delivered Team Invitations feature

## Conditions

- Commits:
  - starter `ecff9a9`
  - approved design `0ed15f7`
  - plan `1e9ef78`
  - first red regression `50a652e`
  - first green `8e28b77`
  - completed implementation, also the reviewed commit, `1ec8fb5`
  - review fixes `f40cbbe`, `d796e00` and `d0bc0c1`
  - final source, demonstrated and verified, `d0bc0c11e7a65463cdbecb0613640ba4e73206d6`
- Superpowers `b36e0829c6d0140e93cfef2ca599b1b07d4a7797`, loaded with `--plugin-dir` (see [workflow.json](workflow.json) `integration`). Claude Code CLI 2.1.332, model `claude-opus-5-5`, headless `claude -p` with `bypassPermissions`.
- Author session `5b99ef23-508b-404c-aa8b-1aa44107547f`: 15 turns covering brainstorming, planning, execution, review handling, the browser demo and verification ([author-session.txt](author-session.txt)).
- Independent review session `72496a21-a844-4ac2-89ad-4dcdef8a7f04`: a separate fresh session, 09:19:14Z to 09:22:45Z ([review-session.txt](review-session.txt)).
- Human input: the learner made each design decision through multiple-choice prompts relayed by the setup agent:
  - sequential demo IDs
  - pending-only action buttons
  - approval of each of the four design sections
  - learner decision **D-1**: acceptance rejects `MEMBER_EXISTS` when the invitation's email already belongs to a member, a gap INV-05 doesn't address
  - final design approval at 08:57:09Z

  The learner also accepted the review dispositions.
- Elapsed time: about 07:30Z to 11:15Z. That's well over the 60-minute target. Most of the time went on interactive design approval and an idle pause between the review and its resolution (09:23Z to 10:57Z). Model cost: about $13 for the author session and $1.11 for the review session.

## Findings

Delivered behaviour, all in `team-collaboration-app/`:
- **`src/services/invitationService.ts`** implements `createInvitation`, `acceptInvitation`, `revokeInvitation` and the pure `isInvitationExpired`.
  - It uses a guard chain: the first failing check returns the input state reference unchanged. Successful calls build new arrays and objects and never mutate input.
  - Authorization comes first for create and revoke, and not-found and finalized checks take precedence over expiry (INV-07).
  - Expiry compares instants (`Date.parse(now) >= Date.parse(expiresAt)`).
  - Incoming and stored member emails are normalized when compared (INV-03).
  - The service has only type imports, because runtime imports between source files can't resolve under the protected tsconfig with Node type stripping. That's documented in design §2.
- **UI:**
  - `src/App.tsx` owns `InvitationState` and makes all three service calls, applying a result only when `ok`.
  - `src/components/TeamInvitations.tsx` provides an actor select, email and role inputs, an invitation table with status, expiry and an expired badge, Accept and Revoke on pending rows, and a `role="status"` feedback area.
  - `src/ui/demoIds.ts` generates sequential IDs (INV-501, USR-501), and `src/ui/invitationMessages.ts` maps error codes to messages.
  - The legacy `quickInvite` isn't imported anywhere.
- **Learner tests:** 31 tests in `tests/learner/`. The supplied acceptance suite passes 22 of 22.

Test-first evidence:
- The red capture `red-1` at `50a652e` ran the new D-1 regression against the unchanged starter. It failed with `error: 'Invitation lifecycle is not implemented'`, exit code 1.
- `green-1` (`8e28b77`) and `green-completed` (`1ec8fb5`) pass with the identical file (hash `87a6a364…`), and so does `final-1` (`d0bc0c1`).
- Each later plan task added failing tests before its implementation (Tasks 3 to 8 in the author transcript).
- **Limitation (reviewer R-04):** `red-1` shows missing behaviour in general, not the missing D-1 guard. A guard-only mutation run shows the test fails for the D-1 reason: [raw/r04-d1-guard-mutation.txt](raw/r04-d1-guard-mutation.txt).

Independent review of `1ec8fb5` ([review.json](review.json)) raised 2 Important and 5 Minor findings, with the verdict "With fixes":
- **R-01 and R-02 (Important):** the stored-email normalization and the new member's name had no test that could catch a regression. The reviewer showed this with mutants that survived the suite. Both were addressed with learner tests that kill those mutants.
- **R-05, R-06 and R-07 (Minor):** addressed. A suspended-actor test was added, a test that copied the message text was replaced, and the expired badge now refreshes while the page is idle.
- **R-03 and R-04 (Minor):** deferred with owners. D-1 still needs product-owner confirmation, and the red evidence doesn't isolate the D-1 guard.

Browser demonstration at `d0bc0c1` in Chrome, recorded in [ui.md](ui.md) with screenshots in [ui/](ui/):
- Created and accepted INV-501. The member card USR-501 appeared.
- Created and revoked INV-502.
- Two rejections were shown with feedback while the table and member cards stayed unchanged: ` IRIS@EXAMPLE.TEST ` gave `MEMBER_EXISTS`, and acting as Iris gave `UNAUTHORIZED`.

Verification-before-completion at `d0bc0c1` ran fresh: `test:invitations` 22 of 22, `test:learner` 31 of 31, and `check:feature` and `agent:check` both exit 0. It mapped INV-01 to INV-08 and D-1 to code and tests. INV-02's guest rule is covered by the supplied tests but wasn't clicked through in the browser.

## Proof

- **Run captures:** [runs/baseline-1](runs/baseline-1.txt), [runs/red-1](runs/red-1.txt), [runs/green-1](runs/green-1.txt), [runs/green-completed](runs/green-completed.txt) and [runs/final-1](runs/final-1.txt). The JSON records hold the commit, the hashes and the exit codes.
- **Workflow and coverage:** [workflow.json](workflow.json) has the skill invocations with transcript proofs, design approval, run selection, review resolutions, UI proof and per-requirement coverage. [source-audit.json](source-audit.json) holds the source audit.
- **Superpowers artifacts:** design `team-collaboration-app/docs/superpowers/specs/2026-11-30-team-invitations-design.md` and plan `team-collaboration-app/docs/superpowers/plans/2026-11-30-team-invitations.md`. Both are unchanged since their commits.
- **Raw sessions:** the stream-json turns are in [raw/author/](raw/author/) and [raw/review/](raw/review/), rendered by [raw/render-transcript.mjs](raw/render-transcript.mjs).
