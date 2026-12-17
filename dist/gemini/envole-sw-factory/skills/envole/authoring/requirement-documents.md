# Requirement documents

A requirement document describes the system from the outside: what it must do for its users, and why. Its requirements and their acceptance criteria are what work items and tests trace back to.

## What the MCP can and can't do

`create_requirement_document` creates the document and its metadata, but the body is written in the Envole editor. Envole extracts the requirements and acceptance criteria from that body. No MCP tool writes the body, so when the user wants requirements written:
1. create the document;
2. draft the body in your reply, as markdown, in the shape below;
3. ask the user to paste it into the document in Envole. They can add a requirement block for each requirement there.

Once the body is in, read the extracted requirements back with `list_requirements` to confirm the extraction.

## Subtypes

`requirementSubtype` is one of:

| Subtype | Holds |
|---------|-------|
| `BUSINESS_PROBLEM` | the problem and why it matters now |
| `CURRENT_STATE` | how things work today |
| `PERSONAS` | who the users are |
| `PRODUCT_DESCRIPTION` | the product at a high level |
| `SUCCESS_METRICS` | how success will be measured |
| `TECHNICAL_REQUIREMENTS` | constraints that apply across features |
| `CUSTOM` | anything else |
| `FEATURE_REQUIREMENT` | one feature's requirements |

`FEATURE_REQUIREMENT` needs a `prefix`, which becomes each requirement's key (for example `AUTH` gives `AUTH-1`, `AUTH-2` and so on). Pass `featureDesignTitle` to create the matching `FEATURE` design at the same time.

## Writing requirements

- **One behaviour per requirement.** Give it a title that is a short verb phrase, and a user story: "As a <persona>, I want <capability>, so that <outcome>."
- **Acceptance criteria are testable statements.** Each one names a condition and an observable result, for example "Given a settled payment, when the merchant requests a full refund, the payment's status becomes REFUNDED and the ledger records a reversal." One criterion should become one test.
- **Describe behaviour, not implementation.** Components, storage and APIs belong in designs.
- **Cover the edges:** errors, limits, permissions and empty states. Each needs a criterion when its behaviour matters.

## Tools

| Change | Tool |
|--------|------|
| Create | `create_requirement_document` |
| Rename | `rename_requirement_document` |
| Move between `DRAFT`, `IN_REVIEW`, `APPROVED`, `DEPRECATED` and `ARCHIVED` | `change_requirement_document_status` |
| Link or unlink a spec artifact | `add_requirement_document_artifact_reference`, `remove_requirement_document_artifact_reference` |
| Archive, restore or delete | `archive_requirement_document`, `restore_requirement_document`, `delete_requirement_document` |

Approve, archive or delete a requirement document only when the user asks. Confirm a delete first, naming the document.

## Comments

People review a requirement document by commenting on its sections in the editor. To comment on one, follow [../comments/commenting.md](../comments/commenting.md). To work through the comments it already has, follow [../comments/feedback.md](../comments/feedback.md).
