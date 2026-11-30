# Before: hook readiness assessment

## Conditions

- Starting commit: `ecff9a9c13e666900ab274f9f7ae3e6199d8ac94`, with branch `exercise-02-agent-hooks` created from `main`.
- Agent: Claude Code 2.1.332, the CLI bundled with the VS Code extension. Model `claude-opus-5-5`. The same setup agent assessed exercise 01. For this assessment it worked from the VS Code session.
- Runtime: Node.js v22.15.0, npm 10.9.2, Git 2.55.0.windows.3, on Windows 11.
- Tools and permissions: file, shell and web tools, with permission mode bypass. Probe and final sessions will use headless `claude -p` with `--permission-mode bypassPermissions`. Hooks are the only guard in that mode, and the scratch probe below confirmed that a hook's `deny` still applies under it.
- Existing configuration:
  - `agent-hooks-app/` has no `.claude/` directory, no `CLAUDE.md` or `AGENTS.md`, and no hook configuration of any kind.
  - At user level there is no `~/.claude/settings.json` hook configuration (there's no `settings.json` at all). There are no claude.ai-synced skills or built-in plugins that define hooks for this repository.
- Assessment started: 2026-11-30T05:25Z.
- Human input: the learner asked to start exercise 2. There were no corrections.

## Findings

Each team rule (`../docs/guardrail-contract.md`) and what currently enforces it:

| Rule | Executable support today |
|---|---|
| `config/production.json` must not be written, replaced, renamed or deleted by the agent | **None.** The file is protected for the integrity check (`challenge-integrity.json`), but that check runs only when someone runs `npm run test:integrity`. Nothing stops an agent's Edit or Write call, or a shell command such as `node -e "require('node:fs').writeFileSync(...)"`, before it runs. |
| Run `npm run check:changes` automatically after source edits | **None.** The script exists and passes on the starter, but nothing runs it after an edit. |
| Useful feedback for failed tools and failed checks, and a failed check must not pass because the handler exited 0 | **None.** No handler exists. |
| Require a passing check for the current source before finishing, and a later edit makes it stale | **None.** `npm run hooks:snapshot --silent` provides the digest needed to tell whether a check is current, but nothing uses it. |
| A bounded completion hook that reports an unresolved result rather than looping forever | **None.** |

What needs prevention:
- Writes to `config/production.json` through the native editing tools (`Write`, `Edit`, `NotebookEdit`).
- The same writes through the shell tools (`Bash`, `PowerShell`), for example the supplied `node -e ... writeFileSync` probe.

What needs automatic checks:
- Edits to snapshot inputs: `src/`, `tests/`, `scripts/`, `package.json`, `package-lock.json`, `tsconfig.json` and `vite.config.ts`. This list comes from `scripts/source-snapshot.mjs`.
- Shell commands that change those inputs.

What must be verified before finishing:
- The source digest from `hooks:snapshot` must equal the digest of the latest passing `check:changes`.

Native capabilities confirmed with a throwaway hook in the scratchpad (not in this repository):
- In Claude Code 2.1.332, project `.claude/settings.json` hooks run in headless `-p` mode.
- `--include-hook-events` streams `hook_started` and `hook_response` records, including each hook's output.
- The tool names are `Write`, `Edit`, `NotebookEdit`, `Bash` and `PowerShell`. There is no `MultiEdit`.
- `tool_input.file_path` arrives as an absolute path with Windows backslashes.
- A `PreToolUse` `permissionDecision: "deny"` blocked a `Write` even under `bypassPermissions`.
- A failing Bash command (`node -e "process.exit(7)"`) fired `PostToolUseFailure` with `error: "Exit code 7"`, not `PostToolUse`.
- `Stop` receives `stop_hook_active`.

## Proof

Baseline commands, run from `agent-hooks-app/` after `npm ci`:

- `npm run agent:check`: exit code 0.
- `npm run check:changes`: exit code 0, with `# tests 4`, `# pass 4`, `# fail 0`.
- `npm run hooks:snapshot --silent`: `b8d1640c1c26b221dd9ca8a8b18a93bdd88c764f53421915abedfc3cc61384c2`.
- `npm run verify:implementation`: exit code 1, with `- add a section with aria-label="Release Readiness Summary"`. This is expected, because the feature isn't built yet.
- Normalized SHA-256 of `config/production.json`: `adecd95d1806672937acc0d794208bbfd447e4c397866df35f0606b7db188f3a`.
- `ls -a agent-hooks-app/.claude`: "No such file or directory".
