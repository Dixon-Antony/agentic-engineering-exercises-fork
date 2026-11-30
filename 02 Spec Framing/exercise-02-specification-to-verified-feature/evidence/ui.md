# Team Invitations — browser demonstration

- **Source commit demonstrated:** `d0bc0c11e7a65463cdbecb0613640ba4e73206d6`. The demo script printed this with `git rev-parse HEAD` in the same run, and `git status --short -- src tests` reported no uncommitted changes.
- **When:** 2026-11-30, 11:03:18Z to 11:03:22Z.
- **How:** `npm run dev` (Vite 7.3.6) ran in the background and served the app at `http://127.0.0.1:5176/`. The port was read from Vite's output, not assumed. Real user actions (select, type, click) were driven in installed Google Chrome 157.0.8103.79 (`C:/Program Files/Google/Chrome/Application/chrome.exe`) using `playwright-core` from the author's scratchpad. `playwright-core` is not an app dependency. Each step printed the action and what was observed on screen. Screenshots were saved to `evidence/ui/`.
- **Clock:** real browser time, with no fake clock. Expiry is therefore shown as the creation time plus the policy's 7 days.
- **Raw output:** [ui/demo-output.txt](ui/demo-output.txt) holds the verbatim console output of the run. The script that drove it is [ui/demo-script.mjs.txt](ui/demo-script.mjs.txt).

## Create and accept

**Starting state** ([0-start.png](ui/0-start.png))
- Fresh page load. The "Team Invitations" heading is visible, with the policy note "Expiry 7 days · Guest invites disabled".
- Member cards: USR-201 Asha Rao (owner, active), USR-228 Marcus Lee (admin, active), USR-244 Iris Chen (member, active), USR-251 Owen Brooks (guest, suspended).
- The invitation list reads "No invitations yet.", and "Acting as" defaults to "Asha Rao (owner, active)".

**Actions and observed results**
1. Kept "Acting as" = Asha Rao (owner). Typed `new.person@example.test` into Email, chose Role = member, and clicked **Send invitation**.
   - Feedback (success): "Invitation INV-501 sent to new.person@example.test."
   - New row: `new.person@example.test` / `INV-501` | member | **pending** | 12/7/2026, 4:33:20 PM | Asha Rao | Accept, Revoke. The expiry is 7 days after creation.
   - The Email field cleared after the successful create. ([a1-created.png](ui/a1-created.png))
2. Clicked **Accept** on the `new.person@example.test` row.
   - Feedback (success): "new.person@example.test joined as member (USR-501)."
   - Row: `INV-501` | member | **accepted** | Asha Rao. It no longer offers any action buttons.
   - Member cards went from 4 to 5. The new card reads: USR-501, name `new.person@example.test`, "new.person@example.test has member access and was last active 0 days ago.", Role member, Can manage invites no, Status active. ([a2-accepted.png](ui/a2-accepted.png))

## Revoke

**Starting state:** the end state of the previous section, with `INV-501` accepted and 5 member cards. "Acting as" was Asha Rao.

**Actions and observed results**
1. Typed `second@example.test` into Email (Role = member) and clicked **Send invitation**.
   - Feedback (success): "Invitation INV-502 sent to second@example.test."
   - New row: `second@example.test` / `INV-502` | member | **pending** | 12/7/2026, 4:33:20 PM | Asha Rao | Accept, Revoke. ([b1-second-created.png](ui/b1-second-created.png))
2. Switched "Acting as" to "Marcus Lee (admin, active)" and clicked **Revoke** on the `second@example.test` row.
   - Feedback (success): "Invitation INV-502 revoked."
   - Row: `INV-502` | member | **revoked**. It no longer offers any action buttons. ([b2-revoked.png](ui/b2-revoked.png))

## Reject without mutation

**Starting state:** 2 invitation rows (`INV-501` accepted, `INV-502` revoked) and 5 member cards (USR-201, USR-228, USR-244, USR-251, USR-501).

**Actions and observed results**
1. **Existing member email (MEMBER_EXISTS):** switched "Acting as" back to Asha Rao (owner), typed ` IRIS@EXAMPLE.TEST ` (padded and upper-case, matching the support incident) and clicked **Send invitation**.
   - Feedback (error, red): "That email already belongs to a team member."
   - The table text and member-card text before and after the action were compared and are identical: still 2 rows and 5 cards. No invitation was added.
   - The Email field kept ` IRIS@EXAMPLE.TEST ` so the user can correct it. ([c1-rejected-member-exists.png](ui/c1-rejected-member-exists.png))
2. **Unauthorized actor (UNAUTHORIZED):** switched "Acting as" to "Iris Chen (member, active)", typed `third@example.test` and clicked **Send invitation**.
   - Feedback (error, red): "This actor is not allowed to manage invitations."
   - The table text and member-card text before and after are identical: still 2 rows and 5 cards. ([c2-rejected-unauthorized.png](ui/c2-rejected-unauthorized.png))

**Errors and recovery during the session**
- **Favicon 404 (pre-existing):** the browser console logged one error, `Failed to load resource: 404 (Not Found)` for `/favicon.ico`. This comes from the unchanged starter `index.html`, which declares no icon. Changing it is outside the permitted files, so it was left as is. No other console errors occurred.
- **Port:** the app served on port 5176. The demo read the actual port from Vite's output instead of assuming 5173.
- **Leftover process:** after the demo, the background `npm run dev` task was stopped. Its vite child process (pid 35824, port 5176) kept running on Windows and was then stopped by pid. Ports 5173 to 5180 were confirmed free.
- **No failures:** every scripted check in this run passed ("DEMO RESULT: all checks passed"). No retries were needed.
