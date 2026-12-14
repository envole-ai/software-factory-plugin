# Envole Software Factory

This plugin lets a coding agent turn Envole work items into code that stays traceable to the spec they come from, through the Envole MCP.

## What it does

When the agent implements a work item, it:
1. reads the work item, its requirements and acceptance criteria, and every relevant design, following mentions between designs until none is left unread;
2. writes an implementation plan before touching any code;
3. builds only what the work item's scope asks for, against the designs' components, contracts and architecture decisions;
4. hands the change to an independent reviewer, and loops until the reviewer approves;
5. writes back to Envole: it links the changed files to the work item and its designs, records a run for each Envole test, and moves the work item to `IN_REVIEW`.

It keeps four files for each work item under `.swe-factory/<work-item-id>/` and commits them with the change:
- **a checklist**, where every item ends checked or skipped with a reason;
- **a context index** of every record it read, with document checksums so it can spot edits made mid-work;
- **the implementation plan**;
- **the review log**.

It also runs queues of work items in dependency order, and guides the agent when it creates or changes specs, requirement documents, designs, work items and tests.

## Contents

| Path | What it is |
|------|------------|
| `skills/software-factory/SKILL.md` | entry point: the Envole records, the ground rules and the routing table |
| `skills/software-factory/execution/` | guides for executing, planning, reviewing and writing back, plus the templates and scripts behind the work-item directory |
| `skills/software-factory/authoring/` | a writing guide for each record type |
| `agents/envole-reviewer.md` | the reviewer subagent |
| `commands/implement.md` | `/software-factory:implement <work items>` |

## Install

In Claude Code:

```
/plugin install software-factory --marketplace envole-ai/software-factory-plugin
```

For other platforms, see the repository README.

## Connecting the Envole MCP

The plugin registers an MCP server named `envole`, configured from two environment variables:
- **`ENVOLE_API_KEY`**: an MCP key with write permission. Create it in Envole, from a spec's **Connect MCP** dialog.
- **`ENVOLE_MCP_URL`**: the MCP endpoint that dialog shows. Claude Code falls back to the hosted endpoint when this isn't set.

If you've already connected an `envole` MCP server yourself, the plugin works with that too.

## Adapting it

The checklist template, `skills/software-factory/execution/scripts/checklist-template.md`, is meant to change. Add the build commands, test suites, migrations and release gates that your repository needs.
