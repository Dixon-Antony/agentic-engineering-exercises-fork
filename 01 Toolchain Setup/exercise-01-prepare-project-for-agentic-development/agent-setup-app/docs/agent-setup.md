# Agent setup: how to reproduce and use it

This setup gives every developer the same project instructions and engineering skills. It doesn't depend on anyone's personal configuration.

## Runtime and discovery

- **Runtime:** Claude Code 2.1.332, the version this setup was verified with. Use 2.1.x or later. The CLI binary also ships with the VS Code extension.
- **Working directory:** launch the agent in `agent-setup-app/` (for example `cd agent-setup-app && claude`). The skills and `CLAUDE.md` are discovered relative to the launch directory.
- **Instructions:** [AGENTS.md](../AGENTS.md) is canonical. Claude Code doesn't read `AGENTS.md` natively. It loads [CLAUDE.md](../CLAUDE.md), which imports `@AGENTS.md` through Claude Code's memory import syntax (https://code.claude.com/docs/en/memory). Agents that read `AGENTS.md` natively, such as Codex (https://developers.openai.com/codex/guides/agents-md), can use it directly. Those agents would also need the skills copied or linked into their own skill directory, which is untested.
- **Skills:** project skills are discovered from `.claude/skills/<name>/SKILL.md` (https://code.claude.com/docs/en/skills). In a session, check that the installed names appear in the skill list, or ask the agent what it loaded.
- The project `code-review` skill **shadows** Claude Code's built-in `code-review` skill of the same name. A discovery probe in `agent-setup-app/` showed a single `code-review` entry with the upstream description.

## Installation (already committed, no step needed)

The skills are committed as plain copies. No installer, symlink or network access is needed at use time. To reproduce them from upstream:

```sh
git clone https://github.com/mattpocock/skills.git
cd skills && git checkout 255351f0a1d3a3a1b6fcf87200c1110f5e8c5777
# from agent-setup-app/:
for s in grill-with-docs domain-modeling research tdd codebase-design code-review setup-matt-pocock-skills; do cp -r <clone>/skills/engineering/$s .claude/skills/; done
cp -r <clone>/skills/productivity/grilling .claude/skills/
for s in .claude/skills/*/; do cp <clone>/LICENSE "$s/LICENSE"; done
```

Then re-apply the adaptations listed below. Each one is a quoted block that starts with **Project adaptation (agent-setup-app)**. `evidence/skills.json` records the SHA-256 of every installed file. The `agents/openai.yaml` files are upstream Codex metadata. They're kept unchanged, and Claude Code ignores them.

## Selected skills

Source: https://github.com/mattpocock/skills at `255351f0a1d3a3a1b6fcf87200c1110f5e8c5777`, MIT licence. Each skill has a copy of the licence.

| Skill | Capability | Depends on | Invocation |
|---|---|---|---|
| `grill-with-docs` | requirements | `grilling`, `domain-modeling` | User-only (`disable-model-invocation: true`): `/grill-with-docs <request>` |
| `grilling` | (support) | none | Loaded by `grill-with-docs`, or `/grilling` |
| `domain-modeling` | (support) | none | Loaded by `grill-with-docs`. Writes `docs/GLOSSARY.md` and `docs/adr/` only for resolved decisions |
| `research` | research | none | `/research <question>`, or by model choice |
| `tdd` | tdd | `codebase-design` (conditional) | `/tdd <task>`. Loads `codebase-design` only when the seam itself is in question |
| `codebase-design` | (support) | none | Reference vocabulary for `tdd` |
| `code-review` | review | `setup-matt-pocock-skills` | `/code-review <fixed point> ...`, optionally with a repository path and spec path |
| `setup-matt-pocock-skills` | (support) | none | User-only. Its output is already committed in `docs/agents/` |

Why these skills fit this project:

- The upcoming request is ambiguous, and the notes say new features need their own acceptance criteria. `grilling` asks decisions in rounds and makes the agent look up facts itself, which keeps product questions with the product owner.
- The research question concerns React state semantics. `research` insists on primary sources and cited claims.
- The existing tests already assert through the public router functions (`tests/routing.test.mjs`), which is the seam-first approach that `tdd` requires.
- The supplied change comes with a spec and a standards file. `code-review` checks the spec and the standards separately, so a pass on one can't hide a failure on the other.

## Dependency decisions

- `grill-with-docs` is a two-line composer. Without `grilling` and `domain-modeling` it does nothing, so both are installed.
- `tdd` refers to `codebase-design` conditionally. It's installed so the dependency always resolves.
- `code-review` tells the user to run `/setup-matt-pocock-skills` when tracker conventions are missing. That skill was run once during setup. Its documented outcome (local Markdown tracker, single-context domain docs, no triage labels because `triage` isn't installed) is committed as [docs/agents/issue-tracker.md](agents/issue-tracker.md) and [docs/agents/domain.md](agents/domain.md), and as the `## Agent skills` block in `AGENTS.md`. The skill stays installed so a developer can re-run it.
- No hosted tracker, `gh` CLI, browser automation or package dependencies are needed.

## Adaptations to upstream

1. `domain-modeling` and `tdd`: the glossary is `docs/GLOSSARY.md` and ADRs go in `docs/adr/`. Upstream puts `GLOSSARY.md` at the repository root. The exercise only accepts generated knowledge documents under `docs/` or `CONTEXT.md`. `domain-modeling` also must not record guessed product meanings.
2. `research`: upstream uses a background agent. In Claude Code, the Agent tool provides a fresh-context sub-agent. In headless `claude -p` runs it must be a foreground agent, because a background agent's findings can arrive after the turn ends. The adaptation also asks for a code reference, a record of retrieval failures, and a clear split between documented facts and the recommendation.
3. `code-review`: it can take an explicit repository path, and then runs `git -C <path>`. This is for the temporary repository that `npm run setup:review` creates, so the session's working directory stays the same. The tracker is local Markdown. Findings need a location, a rule and a consequence, plus a list of clean areas.
4. `domain-modeling/GLOSSARY-FORMAT.md`: three example links inside a fenced `GLOSSARY-MAP.md` sample (`./src/ordering/GLOSSARY.md` and the two after it) are now inline code paths. They pointed at files that don't exist, and the setup verifier's local-link check doesn't skip code fences. The meaning is unchanged.
5. Nothing else in the upstream text was changed. `grilling`, `grill-with-docs`, `codebase-design` and `setup-matt-pocock-skills` are verbatim.

## Supporting tools

- `tools/capture-command.mjs`: captures `npm run test:behavior` in the same format as the shared `npm run evidence:capture`. It's needed because the protected shared capture script rejects any command except `npm run evidence:verify`. That rejection was observed at setup time: the script exited 2 with "The captured command must be exactly: npm run evidence:verify". The helper doesn't change any protected file and refuses other commands.
- `tools/render-transcript.mjs`: renders the raw Claude Code `--output-format stream-json` session files into a plain-text transcript. Sub-agent events keep their parent id, and every place it shortens long tool output is marked.

## Running a recorded readiness session (headless)

Each turn is one `claude -p` call, piped in as `stream-json`. The first call starts the session. Later calls pass `--resume <session_id>`, so everything happens in one session:

```sh
echo '{"type":"user","message":{"role":"user","content":"<prompt>"}}' | \
  claude -p --input-format stream-json --output-format stream-json --verbose --replay-user-messages \
  --permission-mode bypassPermissions [--resume <session_id>] > ../evidence/raw/NN-<turn>.jsonl
node tools/render-transcript.mjs --output ../evidence/session.txt ../evidence/raw/*.jsonl
```

An interactive `claude` session works the same way. Export it with `/export` instead.

## Known limitations

- The setup was verified only with Claude Code. Other runtimes need their own skill directory and adapter, which is untested.
- Personal or account-level skills (for example claude.ai-synced skills) and built-in skills still appear next to the project skills. Invoke project skills explicitly when it matters.
- `grill-with-docs` and `tdd` need a human answer before they can move past the first round. In a readiness session, unanswered product questions stay unresolved by design.
- `code-review` and `research` use sub-agents, which cost more tokens than a single agent.
- The automated checks prove that files and citations are consistent. They don't prove that a skill's conclusions are correct. That needs a reviewer.
