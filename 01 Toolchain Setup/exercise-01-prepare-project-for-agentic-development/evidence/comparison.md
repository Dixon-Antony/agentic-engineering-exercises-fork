# Comparison: before and after the setup

This compares the starting readiness (commit `ecff9a9`, [before.md](before.md)) with the verified setup (commit `c5e2b23`, [after.md](after.md)). It is a readiness observation. It isn't a controlled experiment with the same model run before and after.

## Changes

| Area | Before | After |
|---|---|---|
| Project instructions | None. Commands and rules were scattered in `package.json` and `docs/support-notes.md` | `agent-setup-app/AGENTS.md` (canonical), loaded by Claude Code through the `@AGENTS.md` import in `CLAUDE.md` |
| Engineering skills | Only personal or built-in ones, which another developer can't reproduce | 8 project-scoped skills in `.claude/skills/`, copied from mattpocock/skills at `255351f`, with an MIT licence per skill and SHA-256 hashes for every file |
| Skill dependencies | Unresolved: `grilling`, `domain-modeling`, `codebase-design` and tracker conventions were missing | All declared dependencies are installed. Tracker and domain conventions are committed in `docs/agents/` |
| Runtime fit | Upstream assumptions: a background research agent, the `git diff` in the current repo, `GLOSSARY.md` at the root | Four documented, minimal adaptations (see `docs/agent-setup.md`) |
| Baseline capture | The documented command was rejected by the protected script (exit 2) | `tools/capture-command.mjs` produces the same format for `npm run test:behavior` only |
| Reproducibility | No setup document | `docs/agent-setup.md` covers the runtime, discovery, the reinstall recipe, invocation rules, dependency decisions and limitations |

## Verified

Installation, discovery and use are listed separately:

- **Installation.** `npm run verify:implementation` reported 8 skills and 42 portable files, with complete file lists, matching hashes, a dependency graph that resolves without cycles, and all four capabilities covered. `npm run agent:check` still exits 0, and protected inputs are unchanged.
- **Discovery.** In the fresh session, the `[init]` skill list showed all 8 project skills. The agent confirmed that AGENTS.md was loaded through the CLAUDE.md import (transcript lines 1-295). Before the setup, nothing project-specific could have been discovered.
- **Observed use**, all four through explicit slash invocation:
  - `grill-with-docs` loaded both of its dependencies and asked a structured first round of questions. It also left the product decisions unresolved.
  - `research` ran a fresh-context sub-agent against three primary react.dev pages.
  - `tdd` asked for seam agreement before writing anything.
  - `code-review` ran parallel spec and standards sub-agents against the external fixture repository and found both seeded defects.
- **Already working before.** The application baseline (`npm run test:behavior`, 5 of 5 passing) and `agent:check` passed before and after. The setup didn't change them. A capable model could probably have found the review defects without any skill. The gain shown here is a consistent, recorded workflow: two-axis coverage, ownership of decisions, seam agreement and source discipline. It isn't evidence that the model is more capable.

## Remaining questions

- Would a reviewer's new request, for example a different unclear feature, get the same quality of grilling without any prompt detail about the expected headings? The skills don't prescribe report formats. The scenario prompts did.
- Should the shared `scripts/capture-verification.mjs` allow `npm run test:behavior`, so the local capture helper isn't needed? That's a curriculum maintainer's decision.
- Runtimes other than Claude Code, such as Codex with `.agents/skills`, weren't exercised.
- Account-level skills that overlap with project skills, such as `anthropic-skills:deep-research`, could be picked implicitly when a skill isn't invoked explicitly. That wasn't tested.
- The product decisions D1-D4 in [requirements.md](requirements.md) remain open for the support operations product owner.
