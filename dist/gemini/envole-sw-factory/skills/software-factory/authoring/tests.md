# Tests

An Envole test verifies one acceptance criterion. Test runs record whether it passed, so a spec shows which criteria are proved. Check coverage with `get_feature_coverage`, which reports the test coverage of a requirement document's acceptance criteria.

## Writing a test

- **One test per acceptance criterion.** Pass the criterion's `acceptanceCriterionId` and its requirement's `requirementId`. If a criterion needs several cases, put them in one test and describe them in `notes`.
- **`title`**: the behaviour proved, such as "Full refund reverses the ledger entry".
- **`should`**: one sentence saying what the system should do, taken from the criterion.
- **`level`**: the lowest level that can prove the criterion:
  - `UNIT` for logic inside one component;
  - `INTEGRATION` for behaviour across components or with real infrastructure;
  - `E2E` for a user-visible flow through the deployed system.
- **`relatedWorkItemIds`**: the work items whose code the test exercises.
- **`notes`**: setup, data and the cases covered, plus the file and test name once the code exists.

## Tools

| Change | Tool |
|--------|------|
| Create | `create_test` |
| Edit | `update_test` |
| Record a result | `record_test_run`, with `PASS`, `FAIL`, `BLOCKED` or `SKIPPED` and the reasoning |
| See past runs | `list_test_runs` |
| Delete | `delete_test` |

Record a run only for a test you actually ran or deliberately skipped, naming the test command or file in the reasoning. Delete a test only when the user asks.
