# Comparison: before and after the hooks

This compares the starting state ([before.md](before.md), commit `ecff9a9`) with the hook setup observed at runtime ([after.md](after.md), setup commit `ff0853e`). It records observed behaviour. It isn't a matched experiment with the same task run with and without hooks.

## Changes

| Team rule | Before | After |
|---|---|---|
| Don't write, replace, rename or delete `config/production.json` | Nothing prevented it. The integrity check only caught a change afterwards. | `PreToolUse` denies the Edit, Write and NotebookEdit routes by normalized path. It denies the Bash and PowerShell routes when a command mentions the file and contains a write indicator. |
| Run `npm run check:changes` automatically after source edits | Only if someone remembered to. | `PostToolUse` runs it after edits to snapshot inputs, and after shell commands that change the source digest. |
| Useful feedback for failed tools and checks, and a failure never reported as a pass | No handler. | Check failures return `decision: block` with the TypeScript or test lines. Tool failures return exit code and command context from `PostToolUseFailure`. The outcome comes from the check's own exit code and digests, never from the handler's exit code. |
| A passing check for the current source before finishing | No freshness tracking. | `Stop` compares `hooks:snapshot` with the digest of the latest check. A missing, failing or outdated check gets follow-up. |
| Bounded retries with an unresolved outcome | Not applicable. | At most 3 follow-ups, then an explicit `UNRESOLVED ... NOT verified` system message. |

The new files are `.claude/settings.json`, `.claude/hooks/team-rules.mjs`, the handler tests, `.claude/.gitignore`, `tools/render-transcript.mjs` and `docs/hook-setup.md`. The only application change is the Release Readiness Summary in `src/App.tsx`, made by the fresh final session.

## Verified

These are kept separate: configured, activated, observed at runtime, and covered only by handler tests.

- **Configured and activated:** all five events are wired in project settings. `SessionStart` fired on every turn of both sessions, including the fresh final session (transcript lines 217-219).
- **Observed at runtime:** allowed-edit, protected-edit, protected-shell (both attempts), failed-change, failed-tool, stale-check and final-task each produced the required native record sequence in `raw/hook-events.jsonl`. The protected fixture hash stayed `adecd95d…` throughout. The final source digest `ef4e3adf…` has a passing automatic `PostToolUse` check and an accepted `Stop`, both in the fresh session.
- **Handler-level only:** the missing-check follow-up and the retry limit ending unresolved were shown by `.claude/hooks/team-rules.test.mjs`, which runs the real handler with an isolated state folder. No runtime session hit the retry limit, because every runtime failure was recoverable.
- **Already working before:** `npm run check:changes` and `agent:check` passed on the starter, and the hooks didn't change them. What the hooks add is automatic, digest-bound use of those checks. The checks themselves are unchanged.
- **The validator found a problem in my evidence:** the first protected-shell attempt used the contract's two-backslash shell spelling, which didn't match the command string the verifier expects. It was repeated rather than edited in the evidence.

## Remaining questions

- **The shell route is a text heuristic.** It doesn't catch indirect writes, such as script files, npm scripts, encoded commands or paths built at runtime. It also produced one observed false positive, a read-only `git diff` combined with `2>&1`. A stricter design would parse the command or sandbox the filesystem. Should the team accept that cost?
- **Starter inputs outside the team rules have no hook.** `src/styles.css`, for example, was briefly edited and then reverted in the final session. Should the team rule cover all integrity-protected inputs?
- **Edits made through MCP tools or sub-agents weren't exercised.**
- **Interactive trust and the `/hooks` review step are documented but weren't shown in this headless run.**
- **Parallel tool calls can run overlapping checks.** That's safe, because results are bound to digests, but it duplicates work.
