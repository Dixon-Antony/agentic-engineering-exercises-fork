# Issue tracker: Local Markdown

Issues and specs for this application live as Markdown files under `.scratch/`, inside `agent-setup-app/`. The project has no hosted issue tracker. The `gh` CLI isn't required and isn't assumed. This file was generated from the `setup-matt-pocock-skills` seed `issue-tracker-local.md`. The wayfinder section was left out because `wayfinder` isn't installed.

## Conventions

- One feature per directory: `.scratch/<feature-slug>/`
- The spec is `.scratch/<feature-slug>/spec.md`
- Implementation issues get one file per ticket: `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from `01`
- Record state on a `Status:` line near the top of each issue file
- Append comments to the bottom of the file under a `## Comments` heading

## When a skill says "publish to the issue tracker"

Create a new file under `.scratch/<feature-slug>/`, creating the directory if needed. Don't publish anything unless the user asks.

## When a skill says "fetch the relevant ticket" or "find the spec"

Read the file at the path the user gives. For a change in an external repository, such as the temporary review repository from `npm run setup:review`, the user passes the spec path directly. Read that file and don't search `.scratch/`.
