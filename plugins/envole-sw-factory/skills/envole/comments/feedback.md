# Work through feedback

Settle the open comment threads on a spec's documents, one thread at a time, tied to the work items each one affects. Work items are where the spec turns into code, so every thread is weighed by what it changes for them. Follow [commenting.md](commenting.md) for how to read, post and resolve. Each step ends on a **Done when** line.

## 1. Find the documents and their work items

The request names either documents or work items.

- **A document**, by title, ID or link: find it with `get_spec_state`. Its work items are:
  - for a `FEATURE` design: the work items whose `featureDesignId` is that design;
  - for a `SYSTEM_CONTEXT`, `CONTAINER` or `COMPONENT` design: the work items whose feature design mentions it, through `@doc:<id>` tokens or `relatedDocuments`;
  - for a requirement document: the work items whose `requirementIds` include one of its requirements, from `list_requirements`.
- **A work item**, by `WI-<number>`, title or ID: its documents are its feature design, the requirement documents that hold its `requirementIds`, and the designs that feature design mentions.

Take each work item's `status`, `inScope`, `outOfScope` and `requirementIds` from `list_work_items` or `get_work_item`.

**Done when:** you have a list of documents, and for each document, the work items it bears on, with their status.

## 2. Read the documents and their threads

For each document:
1. read it in full with `get_spec_document_content`, and keep its `checksum` and `sections`;
2. call `list_spec_document_comments` for its open threads;
3. place each thread on its section, and read the section around it.

**Done when:** every open thread is placed on a section, and you have read that section.

## 3. Weigh each thread

For each thread, settle:
- **What it asks.** Sort it into one kind:
  - a *question*: answer it from the documents, the code, or `search_knowledge_graph` with the `specId` and `primaryIntent: DECISION_QUERY`;
  - a *change request*: draft the new text of the section;
  - a *decision*: a choice between options that only the user or the team can make; lay out the options and their consequences;
  - *already addressed*: the document or the code already reflects it; say where.
- **Which work items it touches.** Narrow step 1's list to the work items that build what the section describes. For a requirement document, that's the work items covering the requirement the section holds.
- **What that means for each one,** by its status:

  | Status | Impact |
  |--------|--------|
  | `BACKLOG` or `TODO` | its scope or notes may need updating before anyone starts |
  | `IN_PROGRESS` or `IN_REVIEW` | the work under way may have to change; flag it to whoever is building it |
  | `DONE` | the shipped code may no longer match; propose a follow-up work item |

**Done when:** every thread has a kind, a drafted reply, the work items it touches, and the impact on each.

## 4. Propose

Show the user one table, with a row for each thread:

| Document · section | Thread, by author | Asks | Proposed reply | Proposed document change | Work items and impact | Resolve? |
|---|---|---|---|---|---|---|

Under the table, list each proposed work-item change in full: new `notes`, `inScope` or `outOfScope` lines, or a follow-up work item.

Then ask the user to approve, edit or drop each row.

**Done when:** the user has decided on every row.

## 5. Apply what the user approved

1. **Replies:** post each approved reply with `reply_to_spec_document_comment`, with the wording the user settled on.
2. **Document changes:** give the user the new text of each section to paste in the Envole editor. When they say it's done, call `get_spec_document_content` again and check that the section reads as agreed.
3. **Work items:** apply each approved change with `update_work_item`. Create an approved follow-up with `create_work_item`, linked to the same requirements and feature design. Change a work item's status only when the user asks.
4. **Resolve:** resolve a thread a person started only when the user confirms it is addressed. Resolve a thread you started once it is settled.

**Done when:** every approved reply is posted, every approved change is applied or handed to the user, and every thread is resolved or deliberately left open.

## 6. Report

Finish with a short report:
- each thread: the reply posted, the change made or still waiting to be pasted, and whether it is resolved or open, and why;
- each work item touched: what changed, and any work under way or shipped that the feedback affects;
- the threads left open, and what each one is waiting on.
