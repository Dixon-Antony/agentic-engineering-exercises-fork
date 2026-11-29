# AGENTS.md: agent-setup-app

A React 19 and TypeScript (Vite) console for routing support cases. These instructions are canonical for every coding agent. Claude Code loads them through `CLAUDE.md`. Setup, reproduction and skill details are in [docs/agent-setup.md](docs/agent-setup.md).

## Work area

- Launch the agent and run every command inside `agent-setup-app/`, not the repository root.
- Node.js `>=22.12.0 <25` (see `package.json` `engines`). Install with `npm ci`.

## Commands

- `npm run agent:check`: the normal repository check. It runs integrity, starter, lint, behaviour tests, format, typecheck and a temporary build.
- `npm run test:behavior`: the existing routing assertions in `tests/routing.test.mjs`. The TAP output comes from `node --test`.
- `npm run typecheck`: TypeScript only.
- `npm run setup:review`: prints a temporary Git repository holding the supplied review change. It isn't a verification step.
- `npm run verify:exercise`: the final exercise check before a PR.
- Capturing the test baseline: `node tools/capture-command.mjs --output ../evidence/commands/baseline.txt -- npm run test:behavior`. The shared `npm run evidence:capture` only accepts `npm run evidence:verify`. Use it for that command alone.

## Source map

- `src/services/caseRouter.ts`: routing and ownership rules (`getRoutingHint`), risk score, triage ordering (`sortCasesForTriage`) and `describePolicy`.
- `src/data/cases.ts`: sample cases and the configured `queuePolicy`.
- `src/types.ts`: `SupportCase`, `QueuePolicy`, `RoutingHint`, and the status, segment and severity unions.
- `src/App.tsx`: the only component. It owns display state (the status filter) and renders hints from the router.
- `tests/routing.test.mjs`: loads `src/` modules through Vite SSR (`ssrLoadModule`) and asserts through the public router functions.
- `docs/support-notes.md`: team notes. Status labels come from customer support, and ownership labels come from engineering teams.

## Boundaries

- Application code, sample data, supplied tests, `fixtures/`, `scripts/`, the contracts (`*-contract.json`, `challenge-integrity.json`), `package.json` and the challenge docs are fixed inputs. Don't edit them. Record suspected defects or missing coverage in evidence reports.
- Don't implement features during readiness work. Stop when the requested report is written.
- Don't add dependencies.
- Existing patterns can have limitations. Check what the code does before you treat it as a rule. For example, `sortCasesForTriage` ranks with a private `defaultPolicyMirror` rather than the policy passed to `getRoutingHint`.

## Decisions and requirements

- Product meaning belongs to the product owner. The current routing policy shows existing behaviour. It doesn't settle what a new request means, and neither does the UI text.
- Never invent product-owner answers. If the person you're talking to can't decide, record the question as an unresolved decision and say who has to answer it.
- Keep source-backed facts (file and line) separate from questions and from implementation ideas.

## Engineering workflow (project skills in `.claude/skills/`)

Use these skills for the matching work. Explicit invocation (`/skill-name`) is fine.

- **Unclear request** → `/grill-with-docs`. It composes `grilling` and `domain-modeling`. Ask the question frontier and wait for answers. The glossary and ADRs go in `docs/GLOSSARY.md` and `docs/adr/`, and only for resolved decisions.
- **Technical question** → `research`. Use primary sources only (official docs, specs, source code), plus a file and line reference into this codebase. Record retrieval failures. Don't cite from memory.
- **Behaviour change or test planning** → `tdd`. Agree the seam with the user before you write a test. Prefer the public router functions over component internals. `codebase-design` supplies the vocabulary when the seam is in question.
- **Reviewing a change** → `code-review`. It reviews two axes, spec and standards, in parallel sub-agents. For an external repository, pass its path and run `git -C <path>`.

## Agent skills

### Issue tracker

Local Markdown under `.scratch/`, with no hosted tracker. See [docs/agents/issue-tracker.md](docs/agents/issue-tracker.md).

### Domain docs

Single-context. The glossary is `docs/GLOSSARY.md` and ADRs go in `docs/adr/`, both created lazily. See [docs/agents/domain.md](docs/agents/domain.md).
