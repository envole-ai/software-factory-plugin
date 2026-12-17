# Write back to Envole

Envole should show what was built, where it lives, and whether it passed. Do these steps in order, after the review is `APPROVED`.

## 1. Change check

Designs and requirement documents can change while you work. For each document in `context.md`, call `get_spec_document_content` and compare the `checksum` it returns with the one recorded:
- **The checksums match:** go on to the next document.
- **They differ:** read the new content and check your diff against it. Then run `update-context-index.sh` with the new checksum.
- **The change breaks your implementation:** stop and raise it with the user before you write anything back.

Use the checksum, not the `versionId`. Versions are snapshots taken from time to time, so they can lag behind recent edits.

Then check the comment threads. For each of those documents, call `list_spec_document_comments`:
- **A new thread on a section this work item builds on:** read it, and check your diff against it.
- **A thread in `context.md` that is still open:** if this work settles it, draft a reply saying how, and show it to the user. A thread that is still open at handoff goes in the work item's notes.
- **A thread that asks for something your implementation doesn't do:** stop and raise it with the user before you write anything back.

Record new threads with `update-context-index.sh --comment-thread`.

## 2. Link the code

Call `add_work_item_code_reference` for every file you created or changed. Pass:
- `repositoryId` from the spec's `linkedCodebases`;
- `branch`: the current branch;
- `startLine` and `endLine` around the relevant region.

Choose `referenceRole` from this table:

| Role | For |
|------|-----|
| `DEFINES` | a new public contract: an interface, API, schema or model |
| `IMPLEMENTS` | production code that delivers the work item's behaviour |
| `MODIFIES` | an existing file you changed in passing |
| `TESTS` | test code |
| `REFERENCES` | a file you depended on and didn't change |

Where a file implements a component or model that a design names, also call `add_design_code_reference` for that design.

## 3. Record the test runs

Call `record_test_run` for each Envole test in `context.md`. Set `result` to one of:
- `PASS` or `FAIL`, from the tests you ran;
- `BLOCKED`, when something outside your control stopped a test from running;
- `SKIPPED`, when you deliberately didn't run one.

In `reasoning`, name the test you ran and say what it showed.

When an acceptance criterion has no Envole test, don't create one unless the user asks. Report the gap instead. [../authoring/tests.md](../authoring/tests.md) covers creating tests.

## 4. Hand off

Call `update_work_item` with `status: IN_REVIEW`. In `notes`, cover:
- what you built;
- the deviations the user agreed to;
- acceptance criteria that have no Envole test;
- comment threads still open that bear on this work item;
- follow-ups that fall outside the work item's scope;
- the branch, and the pull request if one exists.

Only the user moves a work item to `DONE`.

Then record the branch and the pull request in `context.md`:

```bash
bash <skill>/execution/scripts/update-context-index.sh \
  --spec-slug "<spec-slug>" --work-item-number "<number>" --status "IN_REVIEW" \
  --branch "<branch>" --pull-request-url "<url>"
```

**Done when:**
- every document's checksum matches Envole, or you checked the diff against its new content;
- every changed file is linked;
- every Envole test in `context.md` has a recorded run;
- the work item is `IN_REVIEW` with notes.
