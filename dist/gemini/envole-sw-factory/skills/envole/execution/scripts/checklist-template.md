# Execution checklist: {{WORK_ITEM_REF}} {{WORK_ITEM_TITLE}}

**Work item:** {{WORK_ITEM_TITLE}} (`{{WORK_ITEM_ID}}`)
**Spec:** `{{SPEC_ID}}`
**Initialized (UTC):** {{INITIALIZED_AT}}

Every item ends as `[x]`, or as `[SKIP]` followed by a line `Skip reason: …`. An unchecked item at handoff is an execution failure. Tick items as you finish them.

## Phase 1: Envole context

- [ ] Work item read: `inScope`, `outOfScope`, `requirementIds`, `featureDesignId`, `blockedBy`
- [ ] Work item is `ACCEPTED`, not `DONE` or `ARCHIVED`, and no blocker is unfinished
- [ ] Work item moved to `IN_PROGRESS`
- [ ] Spec state read: linked codebases, documents, sibling work items
- [ ] Every linked requirement read, with its acceptance criteria
- [ ] Requirement document read in full with `get_spec_document_content`
- [ ] Feature design read in full
- [ ] Every `SYSTEM_CONTEXT`, `CONTAINER` and `COMPONENT` design read in full
- [ ] Every mentioned or related design followed and read, until none is left unread
- [ ] Envole tests for the acceptance criteria and this work item identified
- [ ] Open comment threads on every document read listed; those that bear on this work item recorded in `context.md`
- [ ] Code located through code references, symbol search and code relations
- [ ] Similar code in the repository studied for conventions
- [ ] `context.md` lists every document read, with its checksum

- [ ] **Certification: Phase 1 complete. Proceeding to Phase 2.**

## Phase 2: Plan and implement

- [ ] `implementation-plan.md` written before any implementation file changed
- [ ] Every acceptance criterion has a row in the plan's trace
- [ ] Every binding decision listed with its source design
- [ ] Open questions answered from the documents, the code or the user
- [ ] Questions about documents raised as comments the user approved, or `[SKIP]` with why
- [ ] Changes kept to the work item's scope
- [ ] Deviations from designs agreed with the user, recorded in the plan, and commented on the design section once the user approved the comment
- [ ] A test written for every acceptance criterion in the trace
- [ ] Docs, config, migrations, fixtures or generated files updated where needed
- [ ] Build passes
- [ ] Planned tests and surrounding suites pass

- [ ] **Certification: Phase 2 complete. Proceeding to Phase 3.**

## Phase 3: Review

- [ ] Review run per `execution/review.md`, by reviewer subagents where available
- [ ] Every acceptance criterion satisfied and proved by a passing test
- [ ] Implementation matches the designs, or deviations are agreed
- [ ] User-facing behaviour exercised, with evidence in `review-log.md`
- [ ] Latest `review-log.md` verdict is `APPROVED`

- [ ] **Certification: Phase 3 complete. Proceeding to write-back.**

## Final completion

- [ ] Change check run: every checksum in `context.md` matches Envole, or the diff was checked against the new content
- [ ] Comment threads rechecked: new threads read against the diff, settled threads answered, open ones noted on the work item
- [ ] Every created or changed file linked with `add_work_item_code_reference`
- [ ] Files that implement a named design component linked with `add_design_code_reference`
- [ ] A test run recorded for every Envole test in `context.md`
- [ ] Work item moved to `IN_REVIEW` with notes
- [ ] `context.md` lists the branch and any pull request
- [ ] `implementation-plan.md` describes what landed
- [ ] Every item above is `[x]`, or `[SKIP]` with a reason
