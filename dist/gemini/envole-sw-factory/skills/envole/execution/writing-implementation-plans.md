# Writing the implementation plan

The plan turns what you read in Envole into concrete changes to this repository. The designs define the components, models and contracts that must exist, and the plan says where each one goes and how it is built and tested.

`init-work-item.sh` creates `implementation-plan.md` from a template. The template's italic lines are prompts: replace every one with content specific to this work item. A finished plan contains no italic prompt lines and no `[title]` stubs.

## Sections

1. **Summary.** In one to three sentences, say what this work item delivers and the approach you'll take.
2. **Acceptance-criterion trace.** Write one row for each acceptance criterion the work item covers, with these columns:
   - the criterion's `displayId`;
   - the code that will satisfy it;
   - the test that will prove it;
   - the Envole test ID, or `none`.

   Every criterion gets a row.
3. **Binding decisions.** List every ADR, component boundary, model or contract from the designs that constrains this work. For each one, name the design it comes from and say how it constrains the code. Leave out decisions that don't touch this work item.
4. **Reuse and file structure.**
   - **Reuse:** the existing files, services, utilities, schemas and tests you will reuse or import. For each one, say whether you'll use it as it is, extract it into something shared, or follow it as a pattern.
   - **Files:** then list the files you will create or change, grouped by module or layer, following the repository's own layout. Leave out incidental edits such as import order or formatting.
5. **Components and flow.**
   - Name the components the designs require, then the supporting pieces that make them work cleanly.
   - Give the public interfaces before the bodies: names, parameters, return types, request and response shapes, model fields and events.
   - Turn the design's relationships into call flow: which component calls which, in what order, and what data crosses each boundary.
6. **Steps.** List ordered steps, each of which leaves the code reviewable and ideally compiling. Note which steps are independent of each other.
7. **Testing.** Name the suites to run or extend (unit, integration, end-to-end, contract), the test files and cases you'll add, the scenarios that matter, and the exact commands to run them. Take flags and environment setup from the repository's own testing guidance.
8. **Open questions.** List anything ambiguous, contradictory or missing:
   - an unclear acceptance criterion;
   - a design that contradicts the code;
   - two designs that disagree;
   - work that only an out-of-scope item could do.

   For each one, record its answer, who gave it, and the comment thread that holds it in Envole, if any.
9. **Deviations.** Note any departure from a design. Each one must have the user's agreement before it is built.
10. **Follow-ups.** Note what you noticed that falls outside the work item's scope. You don't build any of it.

## Rules

- **Reuse before writing new code.** When existing code almost fits, decide in the plan whether to use it directly, extract it, or follow it.
- **Prefer structure that will hold up** to the shortest path, as long as it stays within scope.
- **Don't plan improvements that fall outside the work item's scope.**
