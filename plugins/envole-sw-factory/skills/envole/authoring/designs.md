# Designs

A design describes the system from the inside: its components, contracts and decisions. Work items are built against designs, so a design should state everything an implementer must not get wrong.

## What the MCP can and can't do

`create_design` creates the design with its type, title, summary and, optionally, one diagram. The body (the decision records, components, models and further diagrams) is written in the Envole editor. No MCP tool writes it, so when the user wants a design written:
1. create the design;
2. draft the body in your reply, as markdown, in the shape below;
3. ask the user to paste it into the design in Envole.

## Types

| Type | Describes | Notes |
|------|-----------|-------|
| `SYSTEM_CONTEXT` | the system, its users and its neighbouring systems | usually one per spec |
| `CONTAINER` | the deployable units and how they talk | |
| `COMPONENT` | the modules inside one container | pass `containerSlug` |
| `FEATURE` | how one requirement document is built | needs `requirementDocumentId` |

## Writing a design

- **Decisions as records.** Write each architectural decision as an ADR: context, decision, consequences, the alternatives considered, the trade-offs, and which earlier decision it supersedes. Write the decision itself as an instruction an implementer can follow, for example "Refunds are written to the ledger in the same transaction as the status change."
- **Components with boundaries.** For each component, give its responsibility, its public interface, what it depends on, and what it must not do.
- **Models with fields.** Give each field's name, type, whether it is required, and its meaning. Name the component that owns each model.
- **Diagrams in Mermaid.** Pass a diagram with `sourceFormat: MERMAID`, the `source`, and a `caption`.
- **Mention, don't repeat.** Reference other designs by mentioning them in the editor, rather than copying their content. Implementers follow mentions.
- **Trace a feature design to its requirements.** Show which components serve each requirement.

## Tools

| Change | Tool |
|--------|------|
| Create | `create_design` |
| Rename, or relink a feature design's requirement document | `update_design` |
| Link a design to code | `add_design_code_reference`, `remove_design_code_reference` |
| Link a design to a spec artifact | `add_design_artifact_reference`, `remove_design_artifact_reference` |
| Find designs whose code links are missing or stale | `get_spec_anchor_coverage` |
| Archive or delete | `archive_design`, `delete_design` |

A design that work items still reference can't be archived; the tool says which ones. Archive or delete a design only when the user asks. Confirm a delete first, naming the design.

## Comments

People review a design by commenting on its sections in the editor. To comment on one, follow [../comments/commenting.md](../comments/commenting.md). To work through the comments it already has, follow [../comments/feedback.md](../comments/feedback.md).
