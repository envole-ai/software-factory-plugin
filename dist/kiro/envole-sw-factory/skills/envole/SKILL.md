---
name: envole
argument-hint: <any Envole task, e.g. write a design for payments>
description: "Work from Envole specs through the Envole MCP: implement one Envole work item or a queue of them with a committed checklist, context index, implementation plan and review log; work through the comment threads on designs and requirement documents, tied to the work items they affect; create and change specs, requirement documents, designs, work items and tests; or connect a coding tool to the Envole MCP. Read this first for any Envole spec task, then follow the guide it routes to."
---

# Envole Software Factory

Envole holds a product's intent as a **spec**, and this skill turns a spec's work items into code that stays traceable to it. Every Envole read and write goes through the **Envole MCP** tools. If they are missing, or a call fails with 401 or 403, follow [connect/connect.md](connect/connect.md) before anything else. Never work from memory of a spec.

## Records

- A **spec** is the unit of delivery. It links to the repositories it changes (`linkedCodebases`) and holds every record below.
- A **requirement document** holds **requirements**. Each requirement has a display ID (for example `AUTH-3`), a user story and **acceptance criteria**: the testable statements the code must satisfy.
- A **design** holds the architecture, layered from the outside in:
  - `SYSTEM_CONTEXT`: the system and its neighbours;
  - `CONTAINER`: the deployable units;
  - `COMPONENT`: the modules inside a container;
  - `FEATURE`: how one requirement document is built.

  Designs carry **architecture decision records** (ADRs), components, models and diagrams. Documents reference each other with inline tokens in their text:
  - `@doc:<id>` for another design or requirement document;
  - `@req:<display-id>` for a requirement;
  - `@artifact:<id>` for a spec artifact.

  `get_design_document` and `get_requirement_document` also list a document's references in `relatedDocuments` and `artifactReferences`.
- A **work item** is one implementable slice. It has `inScope`, `outOfScope`, the requirements it covers, the feature design it builds, and the work items that block it.
- A **test** verifies one acceptance criterion, at `UNIT`, `INTEGRATION` or `E2E` level. A **test run** records whether it passed.
- A **comment thread** is feedback anchored to one section of a design or requirement document, or to an exact passage in it. Until it is resolved, it is an unsettled point about that section.

## Rules that hold for every task

- **Designs come before code.** Before changing code for a work item, read these in full with `get_spec_document_content`:
  - the work item's feature design;
  - every `SYSTEM_CONTEXT`, `CONTAINER` and `COMPONENT` design in the spec;
  - every design that one of those mentions. Follow mentions until no unread design is left.

  `get_design_document` returns metadata only; the decisions are in the content.
- **No code before the plan.** Write `implementation-plan.md` before you create or change a single implementation file.
- **The checklist is the contract.** Every checklist item ends as `[x]`, or as `[SKIP]` followed by a reason line. An unchecked item at handoff is an execution failure.
- **Read a spec's contents from the spec, not from a list.** `list_specs` and `list_org_specs` return spec summaries: their `requirementDocumentIds` and `signals` are `null`, meaning not loaded, never "none". Use `get_spec_state` for a spec's documents and work items, and `list_requirements` for a requirement document's requirements.
- **Scope is the work item's `inScope`.** Note what else you find; don't build it.
- **Comments go out under the user's name.** Draft every comment and reply, and post only what the user approves. Resolve a thread a person started only when the user confirms it is addressed. [comments/commenting.md](comments/commenting.md) has the rules.
- **Humans close work.** The agent moves a work item to `IN_REVIEW` at most. `DONE`, accepting proposals, deleting and archiving records happen only when the user asks.
- **Version control follows the user.** Commit, push, open a pull request or merge only when the user or the repository's workflow asks for it.

## Routing

| Task | Read |
|------|------|
| Connecting to the Envole MCP, or fixing a broken connection | [connect/connect.md](connect/connect.md) |
| Implementing one work item | [execution/execute-work-item.md](execution/execute-work-item.md) |
| Implementing several work items, a phase or a whole spec | [execution/execute-work-item.md](execution/execute-work-item.md), section *Queue* |
| Writing the implementation plan | [execution/writing-implementation-plans.md](execution/writing-implementation-plans.md) |
| Running the review | [execution/review.md](execution/review.md) |
| Writing results back to Envole | [execution/write-back.md](execution/write-back.md) |
| Working through comment feedback on a document or a work item's documents | [comments/feedback.md](comments/feedback.md) |
| Reading, posting, resolving or deleting comments | [comments/commenting.md](comments/commenting.md) |
| Creating or changing a spec | [authoring/specs.md](authoring/specs.md) |
| Creating or changing a requirement document | [authoring/requirement-documents.md](authoring/requirement-documents.md) |
| Creating or changing a design | [authoring/designs.md](authoring/designs.md) |
| Creating or changing a work item | [authoring/work-items.md](authoring/work-items.md) |
| Creating or changing a test | [authoring/tests.md](authoring/tests.md) |

## Execution artifacts

Each work item gets a directory, `.swe-factory/<spec-slug>/WI-<number>/`, at the repository root. `<number>` is the work item's `ordinal`. Numbers restart in every spec, so the spec's folder keeps two specs' `WI-3` apart. [execution/scripts/init-work-item.sh](execution/scripts/init-work-item.sh) creates it, and the files are committed with the change. That way, reviewers see how the work was done, and any later session can resume it.

| File | Holds |
|------|-------|
| `checklist.md` | the phases, their items and the certification line that closes each phase |
| `context.md` | every Envole record read, with document checksums, plus the branch and pull request |
| `implementation-plan.md` | the plan, written before any code |
| `review-log.md` | the review rounds, appended and never rewritten |

The checklist template is meant to grow. Add the build commands, test suites, migrations and release gates that make work reliable in this repository.
