# Review

Review the change in a separate pass, kept apart from the work that built it. The review checks the change against the work item, its acceptance criteria, its designs, the repository's conventions, the build and tests, the behaviour users see, and security. Each pass appends a round to `review-log.md` and ends in a verdict.

## 1. Scope the change

List the paths this work changed. Diff from the merge base of the current branch with the branch it will merge into, through to the current tip. The branch it merges into is the pull request's base when a pull request exists, and the repository's default branch otherwise. Include uncommitted changes. Leave out `.swe-factory/` itself.

## 2. Run the review

**With subagents.** If the platform supports subagents, delegate the review to the `envole-reviewer` agent this plugin ships, or to a general subagent given that agent's instructions:
- Split the changed paths into a few coherent buckets, by layer, module or top-level directory, so that each one fits a focused pass.
- Start one reviewer per bucket. Give each reviewer:
  - the work item ID and spec ID;
  - the path to `.swe-factory/<spec-slug>/WI-<number>/`;
  - its bucket of paths.
- Reviewers fetch the requirements and designs from Envole themselves. Don't summarize them for the reviewers: the point of the review is to check the work without leaning on the implementer's account of it.

**Without subagents.** Run the same dimensions yourself, inline. Start by re-reading the acceptance criteria and designs through MCP, not your notes.

### Dimensions

- **Requirements:** every acceptance criterion in the plan's trace is satisfied by the code, and proved by a test that exists and passes.
- **Design:** the components, paths, models, contracts and ADRs match the designs, and any deviation is recorded and agreed.
- **Scope:** nothing outside `inScope` was built, and everything `inScope` asks for is there.
- **Architecture and conventions:** placement, naming, layering, dependencies, error handling, logging and reuse match the repository. The repository's own guidance (`CLAUDE.md`, `AGENTS.md`, contributor docs and lint config) decides what correct looks like, and it overrides general taste.
- **Tests and build:** the build, lint, type checks and the relevant test suites pass. Name each command you ran. Record failures that already existed before the change; don't hide them.
- **User-facing behaviour:** whenever the change is visible from outside (UI, API responses, CLI output, emails, exports), exercise it and record the evidence. For browser apps, use a browser tool if one is available.
- **Security and data safety**, where relevant: authentication, authorization, input validation, secrets, personal data, migrations and destructive operations.

## 3. Record the round

Append a new round to `review-log.md`, copying the template's structure; earlier rounds stay as they are. Give each finding:
- its severity, **blocking** or **advisory**;
- the file or area;
- its dimension;
- what failed.

Close the round with the totals and a verdict, `APPROVED` or `CHANGES_REQUESTED`. A round with no blocking findings is `APPROVED`.

## 4. Act on the verdict

- **`APPROVED`:** go back to [execute-work-item.md](execute-work-item.md) and continue at step 6.
- **`CHANGES_REQUESTED`:** fix every blocking finding, then run another full round. With subagents, use fresh reviewers.

If a finding needs a product or policy judgement, or sits outside the work item's scope, stop looping and ask the user. When the reviewer is a subagent, it owns the verdict: the implementer acts on it rather than reviewing its own work again.
