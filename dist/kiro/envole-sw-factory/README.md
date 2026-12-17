# Envole Software Factory

This plugin lets a coding agent turn Envole work items into code that stays traceable to the spec they come from, through the Envole MCP.

## What it does

When the agent implements a work item, it:
1. reads the work item, its requirements and acceptance criteria, and every relevant design, following mentions between designs until none is left unread;
2. writes an implementation plan before touching any code;
3. builds only what the work item's scope asks for, against the designs' components, contracts and architecture decisions;
4. hands the change to an independent reviewer, and loops until the reviewer approves;
5. writes back to Envole: it links the changed files to the work item and its designs, records a run for each Envole test, and moves the work item to `IN_REVIEW`.

It keeps four files for each work item under `.swe-factory/<spec-slug>/WI-<number>/` and commits them with the change:
- **a checklist**, where every item ends checked or skipped with a reason;
- **a context index** of every record it read, with document checksums so it can spot edits made mid-work;
- **the implementation plan**;
- **the review log**.

While it works, it reads the open comment threads on those documents as unsettled points, and records its questions and agreed design deviations as comments on the sections concerned.

It also works through the comment feedback on a document, or on a work item's documents. It answers questions, drafts the changes comments ask for, and weighs each thread by the work items it affects. Every comment and reply goes out under the user's name, so the agent posts only what the user approves.

It also runs queues of work items in dependency order, and guides the agent when it creates or changes specs, requirement documents, designs, work items and tests.

## Contents

| Path | What it is |
|------|------------|
| `skills/envole/SKILL.md` | entry point: the Envole records, the ground rules and the routing table |
| `skills/envole/execution/` | guides for executing, planning, reviewing and writing back, plus the templates and scripts behind the work-item directory |
| `skills/envole/authoring/` | a writing guide for each record type |
| `skills/envole/comments/` | the commenting rules, and the guide for working through feedback |
| `agents/envole-reviewer.md` | the reviewer subagent |
| `skills/envole/connect/` | the connection guide and the script that detects or creates the Envole MCP connection |
| `skills/envole/SKILL.md` as a command | `/envole-sw-factory:envole <any Envole task>`: loads the rules and routing, then does the task |
| `commands/implement.md` | `/envole-sw-factory:implement <work items>` |
| `commands/feedback.md` | `/envole-sw-factory:feedback <a document, or work items>` |
| `commands/connect.md` | `/envole-sw-factory:connect` |

## Install

In Claude Code:

```
/plugin marketplace add envole-ai/software-factory-plugin
/plugin install envole-sw-factory@envole
```

For other platforms, see the repository README.

## Connecting the Envole MCP

The plugin talks to Envole through an MCP server named `envole`. Run `/envole-sw-factory:connect` once after installing:
- **You already connected `envole`**, for example with the snippet from Envole's **MCP Setup** dialog: the plugin uses that connection and its key. Nothing else to set.
- **You haven't:** set `ENVOLE_API_KEY` to an MCP key with write permission, from the same dialog. The connect step then creates the connection, or uses the one the plugin bundles, and reads the key from that variable.

The endpoint defaults to the hosted Envole MCP, `https://api.envole.ai/v1/team/mcp`. Set `ENVOLE_MCP_URL` only to use another one.

In Claude Code, the plugin bundles its own `envole` server, and Claude Code drops it when you already have a server at the same address. In Cursor, Codex and Gemini CLI, the connect step adds the server only when there's none yet. Kiro uses the power's bundled server.

## Adapting it

The checklist template, `skills/envole/execution/scripts/checklist-template.md`, is meant to change. Add the build commands, test suites, migrations and release gates that your repository needs.
