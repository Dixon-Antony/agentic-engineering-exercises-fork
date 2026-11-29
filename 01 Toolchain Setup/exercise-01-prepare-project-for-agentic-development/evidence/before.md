# Before: initial agent readiness

## Conditions

- Source commit: `ecff9a9c13e666900ab274f9f7ae3e6199d8ac94` (branch `exercise-01-agent-setup` created from `main`).
- Assessment agent: Claude Code 2.1.332 (VS Code extension), model `claude-opus-5-5`. This is the setup agent, not the fresh readiness session.
- Runtime: Node.js v22.15.0, npm 10.9.2, Git 2.55.0.windows.3, Windows 11 (Git Bash and PowerShell).
- Tools and permissions: file read/write, shell, web access; permission mode was bypass (no prompts).
- Inherited instructions and skills: there's no `~/.claude/CLAUDE.md`, and no `CLAUDE.md` or `AGENTS.md` in the repository root or in any ancestor of `agent-setup-app/`. The account has claude.ai-synced personal skills (`built-in-browser`, `chrome-browser`, `computer-use`, `deep-research`, `docs`, `docx`, `google-workspace`, `import-memory`, `morning`, `pdf`, `pptx`, `setup-writing-style`, `skill-creator`, `xlsx`) and built-in Claude Code skills such as `code-review`, `simplify` and `init`. None of them is project-scoped, and another developer wouldn't have them.
- Assessment started: 2026-11-29T18:05Z. Recorded: 2026-11-29T18:20Z (about 15 minutes, including reading the verifier scripts).
- Human input: the learner asked for the exercise to be completed step by step. There were no corrections.

## Findings

What a fresh agent needs and doesn't currently get:

1. **No project instructions.** `agent-setup-app/` has no `AGENTS.md`, `CLAUDE.md` or native skill directory (`.claude/`, `.agents/`). A fresh agent has to infer commands from `package.json`. It wouldn't know that application code, sample data, tests, fixtures and verifiers are fixed inputs, or that it must launch from `agent-setup-app/`.
2. **No engineering skills.** Nothing in the project covers requirements questioning, primary-source research, TDD or spec-aware review. The only matching capabilities are personal ones (`deep-research`, the built-in `code-review`). They aren't reproducible, and their workflows don't follow this repository's conventions.
3. **Claude Code won't read `AGENTS.md` by itself.** It loads `CLAUDE.md`. A thin `CLAUDE.md` that imports `@AGENTS.md` is needed so the canonical instructions get loaded.
4. **Some useful facts exist, but only in scattered places:**
   - `docs/support-notes.md` lists the working commands (`agent:check`, `test:behavior`, `verify:exercise`) and the module layout: routing in `src/services/caseRouter.ts`, data and policy in `src/data/cases.ts`, display state in the component.
   - `tests/routing.test.mjs` exercises `getRoutingHint` and `sortCasesForTriage` through Vite SSR loading. It has 5 tests, and `npm run test:behavior` passes 5 of 5 on Node 22.15.
   - `npm run agent:check` passes (exit 0).
5. **Conventions an agent might guess wrongly:**
   - `sortCasesForTriage` ranks with a private `defaultPolicyMirror` (`src/services/caseRouter.ts:82-87`), not the `queuePolicy` that `App.tsx` passes to `getRoutingHint`. That pattern is a limitation, not a rule to copy.
   - `App.tsx` derives `visibleCases` with `useMemo` and has no Effects.
   - There's no domain glossary.
6. **Skill dependency gaps in the upstream candidates** (mattpocock/skills):
   - `grill-with-docs` needs `grilling` and `domain-modeling`.
   - `tdd` calls `codebase-design` when an interface needs design.
   - `code-review` expects issue-tracker conventions from `setup-matt-pocock-skills`. It also assumes `git diff` in the current repository, but the review fixture is a separate temporary repository.
   - `research` assumes a background agent.
   - Upstream `domain-modeling` writes `GLOSSARY.md` at the root, but the verifier only accepts generated knowledge documents under `docs/` or `CONTEXT.md`.
7. **A tooling gap in the supplied procedure.** `docs/setup.md` says to capture the baseline with `npm run evidence:capture -- --output ../evidence/commands/baseline.txt -- npm run test:behavior`. The shared protected script `scripts/capture-verification.mjs` refuses any command other than `npm run evidence:verify`: it printed "The captured command must be exactly: npm run evidence:verify" and exited 2. The setup needs a reproducible, non-protected way to capture the baseline in the same format.

## Proof

- `npm ci` then `npm run agent:check` at `ecff9a9`: exit code 0. The build used a temporary Vite output directory.
- `npm run test:behavior`: `# tests 5`, `# pass 5`, `# fail 0`.
- Probe: `npm run evidence:capture -- --output ../evidence/commands/probe.txt -- npm run test:behavior` printed `The captured command must be exactly: npm run evidence:verify` and exited 2. No file was written.
- `ls -a agent-setup-app` showed no `AGENTS.md`, `CLAUDE.md`, `.claude` or `.agents`.
- Upstream skills were inspected at `https://github.com/mattpocock/skills` commit `255351f0a1d3a3a1b6fcf87200c1110f5e8c5777`.
