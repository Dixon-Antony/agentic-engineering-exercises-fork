# Domain Docs

How the engineering skills should use this application's domain documentation when exploring the codebase. Generated from the `setup-matt-pocock-skills` seed `domain.md`. The layout is single-context, because there are no workspaces or monorepo signals in `package.json`.

## Before exploring, read these

- **`docs/GLOSSARY.md`** (relative to `agent-setup-app/`). This project keeps the glossary under `docs/`, not at the root.
- **`docs/adr/`**: ADRs that touch the area you're about to work in.

Neither exists yet. If they're missing, **carry on without them**. Don't flag their absence or create them upfront. The `domain-modeling` skill (reached through `grill-with-docs`) creates them lazily, and only after the decision owner resolves a term or decision.

## Existing sources of domain truth

Until a glossary exists, these are the places that describe current behaviour:

- `src/types.ts`: case, status, segment, severity, policy and routing-hint shapes
- `src/services/caseRouter.ts`: routing, ownership, risk score and triage ordering
- `src/data/cases.ts`: sample cases and the configured `queuePolicy`
- `docs/support-notes.md`: team ownership of labels and fixed-input rules

Current behaviour is evidence of what the code does. It doesn't decide what a new request means.

## Use the glossary's vocabulary

When your output names a domain concept, use the term as `docs/GLOSSARY.md` defines it. If a concept isn't there yet, either you're inventing language the project doesn't use, or there's a real gap to raise with the decision owner.

## Flag ADR conflicts

If your output contradicts an existing ADR, say so explicitly instead of silently overriding it.
