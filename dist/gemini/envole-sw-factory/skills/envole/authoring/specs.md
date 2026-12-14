# Specs

A spec is the unit of delivery: one product change, with its requirement documents, designs, work items and tests. Before creating one, check whether it already exists with `list_specs`, or `list_org_specs` for specs across the organization.

## Writing a spec

- **`name`**: the outcome, in a few words, such as "Card refunds". Name what changes, not a team or a ticket.
- **`scope`**: `PERSONAL` for a draft only the author sees, `TEAM` for the team's delivery work, and `ORG` when other teams depend on the spec.
- **`summary`**: one sentence on what the spec delivers and for whom.
- **`description`**: the problem, who has it, and what done looks like. Leave out the solution; that belongs in designs.
- **`repositoryIds`**: link every repository the spec will change. Write-back needs these, because code references are linked by repository.
- **`signalIds`**: attach the observations, decisions or customer requests that motivated the spec. Find them with `search_knowledge_graph`.

## Tools

| Change | Tool |
|--------|------|
| Create | `create_spec` |
| Edit name, summary, description, scope or lead | `update_spec` |
| Move between `DRAFT`, `ACTIVE`, `COMPLETED` and `ARCHIVED` | `change_spec_status` |
| Link or unlink repositories | `link_spec_repositories`, `unlink_spec_repository` |
| Set or clear the project | `set_spec_project`, `clear_spec_project` |
| Attach or detach signals | `link_spec_signals`, `unlink_spec_signals` |
| Archive or restore | `archive_spec`, `restore_spec` |
| Delete | `delete_spec` |

Only archive, restore or delete a spec when the user asks. Deleting can't be undone, so confirm with the user first, naming the spec.
