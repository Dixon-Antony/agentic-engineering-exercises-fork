---
name: research
description: Investigate a question against high-trust primary sources and capture the findings as a Markdown file in the repo. Use when the user wants a topic researched, docs or API facts gathered, or reading legwork delegated to a background agent.
---

> **Project adaptation (agent-setup-app, Claude Code).** Use the Agent tool for the research agent, giving it a fresh context and the full question. In an interactive session, run it in the background. In a headless `claude -p` session, run it in the foreground: a background agent can outlive the turn, and its findings would be lost. Tell the agent to read the current code it is asked about (for example `src/App.tsx`) and to cite it by file and line. It should record every page it fails to retrieve rather than citing it from memory, and it should keep what the sources document separate from its own recommendation. If the request names an output path, save there. Otherwise save under `docs/research/`.

Spin up a **background agent** to do the research, so you keep working while it reads. Start it with a fresh context window.

Its job:

1. Investigate the question against **primary sources** (official docs, source code, specs, first-party APIs), not a secondary write-up of them. Follow every claim back to the source that owns it.
2. Write the findings to a single Markdown file, citing each claim's source.
3. Save it where the repo already keeps such notes; match the existing convention, and if there is none, put it somewhere sensible and say where.
