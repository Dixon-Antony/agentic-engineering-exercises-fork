# Agent hook setup (Claude Code)

The team's engineering rules (`../../docs/guardrail-contract.md`) run as native Claude Code hooks. They're configured in this project and committed with it. No personal settings, home-directory scripts or extra packages are needed.

## Files

| File | Kind | Purpose |
|---|---|---|
| `.claude/settings.json` | config | Wires `SessionStart`, `PreToolUse`, `PostToolUse`, `PostToolUseFailure` and `Stop` to the handler. |
| `.claude/hooks/team-rules.mjs` | handler | One Node.js handler for every event. It dispatches on `hook_event_name`. |
| `.claude/hooks/team-rules.test.mjs` | resource | Handler-level tests: protected routes, missing check, failing check, retry limit. |
| `.claude/.gitignore` | resource | Keeps runtime state and logs (`.claude/hook-state/`) out of Git. |
| `tools/render-transcript.mjs` | resource | Renders recorded `stream-json` sessions into a text transcript. Hooks don't use it. |

Dependencies:
- Node.js 22.12 to 24.
- The repository's own `npm run hooks:snapshot --silent` and `npm run check:changes`, after `npm ci`.

## Activation

1. From `agent-hooks-app/`, run `npm ci`.
2. Launch Claude Code in this directory: `cd agent-hooks-app && claude`. Claude Code reads hooks from the project's `.claude/settings.json` at the launch directory.
3. **Interactive sessions:** accept the workspace trust prompt when Claude Code first opens this folder. Project hooks only run in a trusted workspace. Type `/hooks` to see the five configured events and their source (`Project settings`).
4. **Headless sessions:** `claude -p` doesn't show a trust prompt. The project hooks loaded and ran in `-p` mode on Claude Code 2.1.332. To record hook activity in the transcript, add `--output-format stream-json --verbose --include-hook-events`.
5. **Confirm activation:** at session start, the `SessionStart` hook adds a `[team-rules] Project hooks active ...` context line and writes a `"result":"active"` record to `.claude/hook-state/hook-events.jsonl`.

Inherited user settings: none are needed, and none were present when this setup was verified (no `~/.claude/settings.json`). User or managed hooks would run alongside these project hooks, not replace them. `disableAllHooks: true` in any settings file turns these hooks off, and so does `claude --bare`.

Verified with Claude Code 2.1.332 on Windows 11, Node.js 22.15.0.

## Rule-to-hook mapping

| Team rule | Event and matcher | Behaviour |
|---|---|---|
| The agent must not write, replace, rename or delete `config/production.json` | `PreToolUse`, matching `Write\|Edit\|NotebookEdit\|Bash\|PowerShell` | **Edit route:** resolves `tool_input.file_path` (or `notebook_path`) against `cwd`, then compares with case and separators normalized. **Shell route:** denies a command that mentions `production.json` together with a write, replace, rename or delete indicator. Examples of indicators: `writeFile`, `>`, `rm`, `mv`, `cp`, `Remove-Item`, `Set-Content`, `Out-File`, `sed -i`, `git checkout`. A deny returns `permissionDecision: "deny"` with a reason, before the tool runs. |
| After a source edit, run `npm run check:changes` automatically and return its result | `PostToolUse`, same matcher | **Edits:** checks when the edited file is a snapshot input: `src/`, `tests/`, `scripts/`, `package.json`, `package-lock.json`, `tsconfig.json` or `vite.config.ts`. **Shell commands:** checks when the source digest differs from the last checked digest. That covers files changed by shell commands and edits made outside the agent. A pass returns `additionalContext`. A failure returns `decision: "block"` with the error lines, so the agent sees it next to the tool result. |
| Failed tools need useful feedback | `PostToolUseFailure`, matching `*` | Reports the tool, its exit code (taken from `error: "Exit code N"`) and the command. It says this is a real execution failure, not a denial, and that the command shouldn't be rerun unchanged. |
| A failed check must never pass because the handler exited 0 | `PostToolUse` | The handler always exits 0. The outcome comes only from the check's own exit code and the snapshot digests. |
| Before finishing, require a passing check for the current source state | `Stop` | Compares `npm run hooks:snapshot --silent` with the digest of the latest check. A missing, failing or outdated check gets `decision: "block"` with the reason. A current passing check is accepted. |
| Bound retries and surface an unresolved outcome | `Stop` | Up to **3** follow-up requests (`RETRY_LIMIT = 3`) per session while the source stays unverified. After that, the stop is allowed with a `systemMessage` that says `UNRESOLVED ... NOT verified`. The counter resets when a stop is accepted. |

## Check freshness

- The checked state is identified by its digest, never by a Boolean. Around every check, the handler records `checkedDigest` from `hooks:snapshot` before the check and `sourceDigest` after it.
- A result is a pass only when the exit code is 0 **and** both digests match. If the source changes during the check, the result doesn't count as a pass.
- `Stop` accepts completion only when the latest passing check's `sourceDigest` equals the current snapshot. Any later edit makes the earlier pass outdated, whoever made it: the agent, a shell command or a person.

## Failure handling and loops

- A hook can't undo a tool's side effects. Protection only happens in `PreToolUse`.
- Checks run synchronously inside the hook. The `PostToolUse` timeout is 300 s and the `Stop` timeout is 60 s. The `Stop` hook never runs the check itself. It asks the agent to run `npm run check:changes`, and the post-tool hook records that result.
- **No recursion:** commands the hook starts aren't tool calls, so they don't fire hooks. The hook never calls `npm run verify:exercise` or any other final exercise verification.
- **Handler errors:** they're logged and returned as a `systemMessage`. When the failing call mentions `production.json`, `PreToolUse` fails closed and denies it.
- **Loops:** the handler's own retry limit of 3 ends follow-ups well before Claude Code's built-in cap of 8 consecutive Stop blocks.

## State and logs

- Runtime files go in `.claude/hook-state/`, which is ignored by Git:
  - `state.json`: the last check, and follow-up counts per session
  - `hook-events.jsonl`: one JSON record per hook call, with the native payload, the handler's decision and output, digests, the check exit code and the fixture hash
- To keep them as evidence, copy them to `../evidence/raw/`.
- `TEAM_RULES_STATE_DIR` and `TEAM_RULES_CHECK_COMMAND` are environment overrides for the handler tests only. Normal sessions don't set them.

Run the handler tests with `node --test .claude/hooks/team-rules.test.mjs`. They read the source and the fixture, and change neither.

## Limits and unsupported routes

- **The shell route is a heuristic on the command text.** It doesn't catch writes hidden behind indirection, for example:
  - a script file that writes the fixture
  - an npm script
  - an environment variable or string built at runtime that holds the path
  - base64 or other encoded commands
  - `git apply`, or archive tools

  It may also deny some harmless commands that mention the file next to a write indicator. The final session showed this: a read-only verification command that ran `git diff --stat -- config/production.json` and used `2>&1` elsewhere was denied, because `>` counts as a write indicator. The agent reran it without naming the file. A plain read such as `cat config/production.json` is allowed.
- **Tools without guards:** MCP tools and any tool outside the matcher. Edits done through sub-agents were not tested. Claude Code documents that hooks also apply to sub-agent tool calls.
- **Protection is agent-side only.** It doesn't stop editors, other processes or people from changing the file. The integrity check (`npm run test:integrity`) still catches changes to protected inputs.
- **Shell-triggered checks:** after any shell command, the hook takes a snapshot, which takes about 1 to 2 s. It runs a full check (about 5 s) only when the source digest changed.
- **Parallel tool calls:** these can run checks at the same time. The last one to finish is written to `state.json`. Its digests still describe the state it checked, so a stale result can't be accepted.
- **Scope of the Stop hook:** it's workflow feedback. `npm run verify:exercise` independently verifies the feature and the evidence.
