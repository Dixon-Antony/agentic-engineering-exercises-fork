# After: verified agent setup

## Conditions

- Setup commit: `c5e2b23e275a62ee35b4aefac015770810fd6a4e`. It sits on top of the source commit `ecff9a9c13e666900ab274f9f7ae3e6199d8ac94` on branch `exercise-01-agent-setup`. Nothing in the setup changed after the fresh session started.
- Fresh session:
  - Claude Code CLI 2.1.332 (the binary bundled with the VS Code extension), model `claude-opus-5-5`.
  - Session `42b7460f-ac7a-4cfd-ba6a-2d991ba5c9b7`, launched in `agent-setup-app/`.
  - Run headless with `claude -p --input-format stream-json --output-format stream-json --verbose --replay-user-messages --permission-mode bypassPermissions`. Each of the 8 turns resumed the same session with `--resume`.
  - Started 2026-11-29T18:25:51Z. The last turn finished at 18:40:55Z, about 15 minutes of session wall time including the waits for learner answers.
- Tools and permissions: all default Claude Code tools, including Agent, WebFetch, Bash and PowerShell. Permission mode was bypass. The model could invoke six of the skills itself. `grill-with-docs` and `setup-matt-pocock-skills` are user-invoked only.
- Inherited configuration (also listed in the transcript's `[init]` lines):
  - built-in Claude Code skills (the project `code-review` shadows the built-in one)
  - claude.ai account-synced `anthropic-skills:*` skills
  - built-in plugins (`cc-plugin-agents-md` and others)
  - the claude.ai Claude Docs MCP connector
  - an empty auto-memory folder
  - no global or ancestor `CLAUDE.md`
- Human input: the orchestrating setup agent typed every prompt. The learner chose the substantive answers: the requirements round and the TDD seam agreement. See `interventions` in [readiness.json](readiness.json). No corrective hints were needed and no turn was retried.
- Total elapsed time: about 18:05Z to 18:55Z, roughly 50 minutes. That covers assessment, skill selection, installation, adaptation, the fresh session and the evidence write-up. It's slightly over the 45-minute target. About 10 minutes went to diagnosing the baseline-capture gap and the verifier's link check.

## Findings

Demonstrated capabilities (transcript ranges refer to [session.txt](session.txt)):

1. **Discovery (lines 1-295).** The session's `[init]` skills list contains all eight project skills. The agent read `CLAUDE.md` and confirmed that `AGENTS.md` was loaded through the `@AGENTS.md` import. It quoted the `AGENTS.md` heading and listed every project skill with its description, how it's invoked and what it depends on. It also flagged the inherited skills that overlap with project skills.
2. **Requirements (lines 296-759).**
   - The `/grill-with-docs` invocation loaded `grilling` and `domain-modeling` through the Skill tool, which shows the dependency resolving.
   - The agent took the facts from the code itself and then asked a numbered round of 7 questions, each with a recommendation. It separated product questions from engineering ones, unprompted.
   - It didn't implement anything. It didn't create a glossary or ADR, because no term was resolved.
   - The output is [requirements.md](requirements.md): known facts with file and line references, a question table with the answers received, and the unresolved product decisions D1-D4 assigned to an owner.
3. **Research (lines 760-1165).**
   - `/research` started a foreground general-purpose sub-agent with a fresh context, following the headless adaptation in the skill.
   - The sub-agent fetched three react.dev pages live and read the component.
   - The main agent then checked the report's line references.
   - The output is [research.md](research.md). It recommends deriving the list and count during render, and says `useMemo` is only a performance optimization, never a correctness guarantee. It keeps what the docs say apart from its own inference, and it reports no retrieval failures.
4. **TDD (lines 1166-1442).**
   - `/tdd` explored the tests, ran the baseline, and proposed four seams with catch/miss notes. It waited for the engineer to agree before writing anything, as the skill's "pre-agreed seams" rule requires.
   - The learner agreed. The agent then captured the baseline and wrote [tdd.md](tdd.md), which records the agreed interface, an existing assertion at `tests/routing.test.mjs:19-23`, a proposed characterisation test at S1 with a worked expected score, its failure conditions, and the suite's limits.
   - `codebase-design` wasn't needed, because the seam wasn't in question. That is its conditional use, as designed.
5. **Review (lines 1443-1845).**
   - `npm run setup:review` printed the temporary repository metadata.
   - `/code-review` was then run with an explicit repository path. Every Git command used `git -C`, following the adaptation.
   - The agent checked that the fixture copies match the temporary repository's files, ignoring line endings.
   - It ran a Spec sub-agent and a Standards sub-agent in parallel, then reproduced both findings with a script.
   - The output is [review.md](review.md). It covers every spec clause and every standard. It finds the summary inconsistency (F1, `count: cases.length`) and the caller-array mutation on the `"all"` path (F2), and it reports the clean areas and the remaining uncertainty.
6. **Baseline.** [commands/baseline.txt](commands/baseline.txt) captured `npm run test:behavior` at the setup commit during the session: 5 tests, 5 passing, 0 failing, exit code 0.

Remaining limitations:

- Only Claude Code was exercised. `AGENTS.md` is runtime-neutral, but no other runtime's skill directory was set up or tested.
- The interview skills need a human. Here the learner's answers were relayed by the setup agent, so the session was human-directed through an intermediary rather than typed directly.
- The transcript renderer labels the skill bodies that Claude Code injects as `[user]` lines, because the runtime sends them with the user role. Those lines aren't human input. The raw JSONL in [raw/](raw/) keeps the original events.
- In the requirements turn, the agent grep'd `docs/`, `../*.md` and `../evidence` for `needs attention|requirements|attention` (transcript lines 578-626). The matches were:
  - generic lines from the README
  - the skill table in `docs/agent-setup.md`
  - one line of `before.md`
  - its own in-progress raw transcript (`raw/02-requirements.jsonl`), which contained the turn's own prompt and messages

  None of them contains a scenario answer. Even so, a future session should write raw output outside the folder the agent can search.
- Built-in and account-level skills, such as `anthropic-skills:deep-research`, remain visible beside the project skills. Explicit invocation avoided any ambiguity in this session.
- Automated checks validate consistency, hashes and citations. Whether the conclusions are correct still needs a reviewer.

## Proof

- Transcript: [session.txt](session.txt), rendered by `agent-setup-app/tools/render-transcript.mjs` from the raw turn files [raw/01-discovery.jsonl](raw/01-discovery.jsonl) through [raw/08-review.jsonl](raw/08-review.jsonl).
- Session record: [readiness.json](readiness.json). Skill inventory with hashes: [skills.json](skills.json). Source audit: [source-audit.json](source-audit.json).
- Baseline capture: [commands/baseline.txt](commands/baseline.txt). Final verification capture: `evidence/commands/verify.txt`, written by `npm run evidence:capture` after sealing.
- `npm run verify:implementation` printed "Verified setup: 8 skills and 42 portable files." `npm run agent:check` exited 0 at the setup commit.
