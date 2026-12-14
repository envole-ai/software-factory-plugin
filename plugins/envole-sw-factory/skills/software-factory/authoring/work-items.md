# Work items

A work item is one implementable slice of a spec: small enough to build, review and merge on its own, and traceable to the requirements it delivers and the design it builds.

## Writing a work item

- **`title`**: the change, as a verb phrase, such as "Record refunds in the ledger".
- **`requirementIds`**: the requirements it delivers. Every acceptance criterion of those requirements is the work item's to satisfy, unless `outOfScope` says otherwise.
- **`featureDesignId`**: the feature design it builds.
- **`inScope`**: the concrete deliverables, one per entry: an endpoint, a migration, a screen, a job. Every entry should be something a reviewer can check is there.
- **`outOfScope`**: work a reader might assume is included but isn't, especially where a sibling work item does it.
- **`blockedBy` and `blocks`**: real ordering constraints only, such as needing a schema or an API before it can start.
- **`phase`**: the delivery phase, when the spec is delivered in phases.
- **`summary` and `notes`**: why the work item exists, plus anything an implementer needs that the documents don't say.

**Size.** Split a work item that spans several containers, or that couldn't be reviewed in one sitting. Merge work items that can't be built or tested apart.

## Proposals

Work items that Envole proposes arrive as `AWAITING_REVIEW`. Accept or reject them with `accept_work_item_proposal` and `reject_work_item_proposal`, and only when the user decides. Proposed work items aren't implemented until they are `ACCEPTED`.

## Tools

| Change | Tool |
|--------|------|
| Create | `create_work_item` (starts in `BACKLOG` unless you pass a `status`) |
| Edit fields, status, priority, assignee or requirements | `update_work_item` |
| Change phase, status, priority or assignee on many at once | `bulk_update_work_items` |
| Link code | `add_work_item_code_reference`, `remove_work_item_code_reference` |
| Archive or delete | `archive_work_item`, `delete_work_item` |

Statuses are `BACKLOG`, `TODO`, `IN_PROGRESS`, `IN_REVIEW`, `DONE` and `ARCHIVED`. Moving a work item to `DONE`, archiving it or deleting it happens only when the user asks. Confirm a delete first, naming the work item.
