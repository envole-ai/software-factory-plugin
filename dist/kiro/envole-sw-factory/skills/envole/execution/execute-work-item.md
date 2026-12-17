# Execute a work item

Implement one Envole work item end to end: gather its context, plan, build, review, then write back to Envole. Each step ends on a **Done when** line. Finish that before starting the next step. Tick each checklist item as soon as you complete it, rather than at the end.

`<skill>` below means this skill's directory, the one that holds `SKILL.md`. `<dir>` means `.swe-factory/<spec-slug>/WI-<number>/` at the repository root, where `<number>` is the work item's `ordinal` and `<spec-slug>` is the spec's `slug` (its ID when it has no slug).

## 1. Resume or initialize

You need the work item's ID and number (`ordinal`), and its spec's ID and slug. If you were given a title, a link or a `WI-<number>` instead, find them with `list_specs` and `list_work_items`.

If `<dir>` already exists, an earlier session started this work item. Resume it:
- read its four files;
- run the change check from [write-back.md](write-back.md) against `context.md`, and update the plan for anything that changed;
- continue from the first checklist item that isn't `[x]` or `[SKIP]`.

Never re-initialize an existing directory unless the user approves replacing its files.

Otherwise, call `get_work_item` and stop to ask the user if:
- `proposalStatus` is not `ACCEPTED`;
- `status` is `DONE` or `ARCHIVED`;
- any work item in `blockedBy` is not yet `DONE`.

If none applies, initialize:

```bash
bash <skill>/execution/scripts/init-work-item.sh \
  --work-item-number "<number>" \
  --work-item-id "<work-item-id>" \
  --work-item-title "<title>" \
  --spec-id "<spec-id>" \
  --spec-slug "<spec-slug>"
```

Then call `update_work_item` with `status: IN_PROGRESS`.

**Done when:** `<dir>` holds `checklist.md`, `context.md`, `implementation-plan.md` and `review-log.md`, and the work item shows `IN_PROGRESS`.

## 2. Gather the Envole context

Read only; write no code yet. Record what you read with `update-context-index.sh` as you go, rather than in one pass at the end:

```bash
bash <skill>/execution/scripts/update-context-index.sh \
  --spec-slug "<spec-slug>" --work-item-number "<number>" \
  --requirement-document "<title>|<id>|<checksum>" \
  --requirement "<display-id> <title>|<id>" \
  --design "<title>|<id>|<checksum>" \
  --referenced-design "<title>|<id>|<checksum>" \
  --test "<title>|<id>" \
  --comment-thread "<document> · <section>: <what it asks>|<thread-id>"
```

Every flag can be repeated. Re-running the script with an ID that is already listed replaces that line, so a changed checksum updates in place.

1. **The work item is your scope.** Take `inScope`, `outOfScope`, `summary`, `notes`, `featureDesignId` and `requirementIds` from `get_work_item`.
2. **The spec.** Call `get_spec_state`, and keep:
   - `linkedCodebases`: the repository IDs that write-back needs;
   - `documentSummary`: every requirement document and design;
   - `workItems`: the sibling items, which show where your scope ends.
3. **Requirements.** Call `get_requirement` for each of `requirementIds`, and keep every acceptance criterion's `id` and `displayId`. Read the requirement document that holds them with `get_spec_document_content`, for its overview and non-functional constraints.
4. **Designs.** Read every one of these in full with `get_spec_document_content`:
   - the feature design (`featureDesignId`);
   - every `SYSTEM_CONTEXT`, `CONTAINER` and `COMPONENT` design in the spec.

   Then **follow the references.** For each design you read, collect its `@doc:<id>` tokens and the entries in its `relatedDocuments` whose `nodeType` is `Design` or `RequirementDocument`, which `get_design_document` returns. Read each one you haven't read yet with `get_spec_document_content`, passing its `specId`: a reference can point into another spec. Repeat until no unread document is left, and record referenced designs with `--referenced-design`. For each `@artifact:<id>` token or `artifactReferences` entry, note what the design uses the artifact for.

   From the designs, note:
   - the ADRs that bind this work;
   - the components and models it touches;
   - the contracts it must keep.
5. **Envole tests.** Call `list_tests` for the spec. Keep the tests whose `acceptanceCriterionId` is one of your criteria, or whose `relatedWorkItemIds` includes this work item.
6. **Code.** Find where the work lands:
   - `list_work_item_code_references` for files already linked to this item;
   - `search_code_symbols` for the components, types and paths the designs name;
   - `get_code_relations` with `CALLERS`, `IMPACT` and `LINKED_ENTITIES` for what changing them affects.

   Then read that code and the code next to it. Find a module in the repository that already solves a similar problem, and learn its file layout, naming, error handling, dependency injection and test style. Use subagents for this exploration when the platform has them and the areas don't overlap.
7. **Open comment threads.** For each requirement document and design you read, call `list_spec_document_comments`. Place each thread on its section, as [../comments/commenting.md](../comments/commenting.md) describes. Keep the threads on sections that this work item builds on, and record them with `--comment-thread`. An open thread is an unsettled point: when one would change what you build, it goes in the plan's *Open questions*.
8. **Decisions outside the documents.** When a design leaves a question open, call `search_knowledge_graph` with `specId` and `primaryIntent: DECISION_QUERY`.

**Done when:** every Phase 1 item in `checklist.md` is `[x]` or `[SKIP]`, and `context.md` lists every document you read with its checksum, and every open thread that bears on this work item.

## 3. Write the implementation plan

Write `<dir>/implementation-plan.md` as [writing-implementation-plans.md](writing-implementation-plans.md) describes. Then settle its **Open questions**: answer each one from the documents or the code where you can, and ask the user about the rest. Never guess at intended behaviour.

Record in Envole each question that concerns a document, so the answer stays with the document rather than only in this session. Following [../comments/commenting.md](../comments/commenting.md), draft a comment on the section it concerns, or a reply when an open thread already covers it. Name the work item as `WI-<number>`. Show the drafts to the user with the questions, and post the ones they approve. Once a question is answered, reply with the answer, and resolve the thread as that guide allows. Record each thread you start with `--comment-thread`.

**Done when:** the plan has no template text left, and no open question that changes behaviour is unanswered.

## 4. Implement

Build the plan's steps in order:
- **Keep to the work item's scope.** Anything else you notice goes in the plan's *Follow-ups* section.
- **Follow the designs as written:** their components, paths, models, contracts and ADRs. If the code or a new fact shows that a design is wrong, stop and raise it with the user. Implement a deviation only once they agree, and record it in the plan. Also draft a comment for the user to approve, on the design section the deviation departs from: what changes, why, and `WI-<number>`. Teammates then see it where they read the design.
- **Match the conventions you found in step 2.6.**
- **Write the planned test for each acceptance criterion with the code it tests.**
- **Keep the plan true:** when the implementation departs from it, update it.

Run the build and the tests you planned, plus the existing suites around the code you changed.

**Done when:** every Phase 2 item is `[x]` or `[SKIP]`, the build passes, and the planned tests pass.

## 5. Review

Follow [review.md](review.md). Fix every blocking finding, and repeat until the latest round in `review-log.md` is `APPROVED`.

**Done when:** every Phase 3 item is `[x]` or `[SKIP]`, and the latest verdict is `APPROVED`.

## 6. Write back and hand off

Follow [write-back.md](write-back.md):
1. run the change check;
2. link the code;
3. record the test runs;
4. move the work item to `IN_REVIEW` with notes.

Then confirm:
- every phase certification in `checklist.md` is checked;
- every item in `checklist.md` is `[x]`, or `[SKIP]` with a reason;
- `context.md` lists the branch, and the pull request if one exists;
- `implementation-plan.md` describes what actually landed.

Commit `<dir>` together with the code, if and when the user's version-control workflow commits.

Finish with a short report to the user:
- the acceptance-criterion trace: criterion → code → test → result;
- the ADRs you honoured;
- deviations, follow-ups and acceptance criteria with no Envole test.

**Done when:** the Final completion items are checked, and the work item is `IN_REVIEW`.

## Queue

Use this section when the request covers several work items: a list, a range, a phase, or "the whole spec".

1. Expand the request into an ordered list with `list_work_items`. Work items that are not `ACCEPTED`, or that are `DONE` or `ARCHIVED`, don't go in the queue.
2. Order the list by `blockedBy` first, then by `phase`, then by `ordinal`. Show the list to the user before you start.
3. Run each work item through steps 1–6, one at a time, each with its own `<dir>`.
4. After each one, record a line in your progress list:
   - `<title>: COMPLETE — <one-line summary>` when it reaches `IN_REVIEW`;
   - `<title>: FAILED — <reason>` when it can't be completed. Stop the queue there. The user decides whether to fix, retry or skip it.

Run work items in parallel only when the user asks and they touch separate code. When the queue stops or finishes, report the items that are complete, failed and not started.
