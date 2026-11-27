# Pre-Kiro Development Task Plan

This plan is for building the project before Kiro credits are available. It deliberately avoids Kiro-specific work and focuses on producing a working, testable vertical slice that can later be documented and refined in Kiro.

## Target outcome

Have a local demo that can:

1. Accept the prepared inventory/sales `.xlsx` workbook.
2. Inspect its sheets, tables, formulas, and warnings.
3. Produce a deterministic intermediate representation (IR).
4. Show an evidence-backed business-rule specification.
5. Generate or run one inventory application template.
6. Compare application results with spreadsheet reference results.
7. Display a clear verification report.

Use synthetic demo data throughout.

## Sequential tasks

### 1. Freeze the MVP contract

- Confirm the demo domain: products, stock-in, stock-out/sales, reorder threshold, and stock balance.
- Write down the supported formula subset: arithmetic, `SUM`, `AVERAGE`, `MIN`, `MAX`, `COUNT`, `COUNTA`, `IF`, `AND`, `OR`, `SUMIF`, `COUNTIF`, and basic lookups where feasible.
- List explicit unsupported features: VBA, macros, external links, Power Query, complex pivots, and unsupported formulas.
- Define the minimum screens: upload, analysis, rule review, generated app, and verification report.

**Done when:** `docs/mvp-scope.md` states what the demo supports and refuses.

### 2. Prepare the demo workbook and expected results

- Create `fixtures/inventory-demo.xlsx` with realistic but synthetic data.
- Include products, transactions, thresholds, formulas, a validation list, and at least one intentionally unsupported or suspicious feature.
- Create expected outputs for several normal, boundary, and invalid scenarios.
- Record the source cell/range for every important calculated value.

**Done when:** another person can understand the workbook without verbal explanation, and expected results are stored in `fixtures/expected-results/`.

### 3. Set up the repository and local run commands

- Create the frontend and backend folders described in the architecture.
- Add environment examples, dependency files, formatting, linting, and test commands.
- Add a README with one-command local startup instructions where practical.
- Add `.gitignore` entries for uploads, secrets, local databases, generated artifacts, and environment files.

**Done when:** a clean checkout can install dependencies and start the local project using documented commands.

### 4. Implement secure workbook upload and storage

- Accept only `.xlsx` files within a defined size limit.
- Validate the file signature, not only the filename extension.
- Store uploads outside the public frontend directory with a generated ID and checksum.
- Reject malformed, oversized, macro-enabled, or excessively complex workbooks.
- Never execute macros, embedded scripts, or external links.

**Done when:** valid uploads are stored privately and invalid or unsafe inputs receive useful errors.

### 5. Build deterministic workbook inspection

- Extract workbook and sheet metadata.
- Detect dimensions, hidden sheets/rows/columns, merged cells, named ranges, data validations, formulas, and external-link indicators.
- Identify candidate header rows and table regions.
- Produce a JSON inspection artifact with warnings and source locations.

**Done when:** the demo workbook produces the same inspection artifact on repeated runs.

### 6. Define and implement the canonical workbook IR

- Add typed models for workbook, sheet, table, column, cell formula, dependency edge, validation rule, candidate entity, and unsupported feature.
- Convert inspection output into the IR.
- Version the IR schema.
- Add serialization/deserialization tests and fixture snapshots.

**Done when:** downstream code consumes the IR rather than raw `openpyxl` objects or ad hoc dictionaries.

### 7. Implement formula parsing and dependency analysis

- Parse the supported formulas into expression trees.
- Extract cell and range references.
- Build a directed dependency graph.
- Detect repeated formula patterns, broken references, circular references, and constants embedded in formulas.
- Preserve source-cell locations for every parsed rule.

**Done when:** the UI or a generated artifact can show how a key result, such as stock balance, depends on source cells.

### 8. Implement a constrained reference evaluator

- Evaluate the supported formula subset deterministically.
- Define behavior for blanks, type coercion, errors, dates, currency, and rounding.
- Return structured errors for unsupported functions instead of guessing.
- Add unit tests for every supported function and important edge case.

**Done when:** expected values can be calculated without an LLM and unsupported formulas are explicitly reported.

### 9. Add data and schema profiling

- Infer column types, nullability, uniqueness, candidate keys, enumerated values, and likely relationships.
- Distinguish input columns from calculated columns.
- Detect duplicate records and missing required values.
- Attach evidence and confidence to each inference.

**Done when:** the profiler produces a reviewable proposal for products, transactions, and calculated fields.

### 10. Create the evidence-backed business specification

- Define a versioned JSON schema for entities, fields, relationships, validations, calculations, workflows, ambiguities, and unsupported features.
- Initially generate a deterministic specification from the IR and profiling output.
- If an LLM is available, add it only as an interpretation layer over the compact evidence package; validate its output against the schema.
- Require every important rule to cite source cells/formulas.

**Done when:** the specification can be reviewed without opening the original workbook and no rule lacks evidence or an uncertainty status.

### 11. Build the review and approval workflow

- Display entities, fields, relationships, calculations, warnings, and source-cell evidence.
- Allow editing names/descriptions and accepting or rejecting proposed rules.
- Require explicit approval before generation.
- Save immutable specification versions and approval metadata.

**Done when:** a user can approve a complete inventory specification and the approved version is the only input to generation.

### 12. Implement the inventory application template

- Create database tables for products, stock movements, sales, and configuration.
- Implement typed API routes and validation.
- Build screens for listing products, recording movements/sales, viewing stock balance, and showing low-stock alerts.
- Keep generated behavior template-based and predictable rather than attempting arbitrary code generation.

**Done when:** a user can operate the inventory workflow without editing the workbook.

### 13. Connect generated calculations to the approved specification

- Map approved calculation definitions to application services.
- Apply the same rounding, blank handling, validation, and threshold rules as the reference evaluator.
- Store a manifest linking generated fields/routes/screens to specification IDs.

**Done when:** every generated calculation has a traceable specification reference.

### 14. Implement differential verification

- Select representative scenarios from the workbook and add boundary scenarios.
- Calculate expected outputs using the reference evaluator.
- Run equivalent inputs through the generated application logic.
- Compare values with type-aware equality and declared tolerances.
- Record source rule, expected value, actual value, status, and failure details.

**Done when:** the report distinguishes passed, failed, unsupported, and not-run checks and never labels incomplete verification as verified.

### 15. Add property-based and regression tests

- Use Hypothesis for properties such as stock balance conservation, rejected transactions not changing state, reorder threshold behavior, and transaction splitting invariance.
- Persist every discovered failure as a regression fixture.
- Add API and end-to-end tests for the main happy path.

**Done when:** at least one meaningful property-based test is demonstrated and all known failures have regression coverage.

### 16. Build the end-to-end frontend flow

- Implement the stages: Upload → Understand → Review → Generate → Verify.
- Add loading, empty, error, retry, and unsupported-feature states.
- Use a calm, high-contrast operational workspace; reserve decorative treatment for the landing/entry screen.
- Add the `halftone-bloom` component only after the functional flow is stable.

**Done when:** a new user can complete the demo without narration or direct database access.

### 17. Harden security and reliability

- Add authorization checks around workbooks, specifications, generated apps, and reports.
- Add processing timeouts and complexity limits.
- Keep secrets out of source control.
- Add audit events for approvals, generation, and verification.
- Add deletion of uploaded files and derived artifacts.

**Done when:** the README documents the threat model and the demo does not use real customer data.

### 18. Package the Kiro handoff

- Create `.kiro/` directories only when ready, using the architecture's proposed steering, specs, agents, hooks, and settings structure.
- Convert completed decisions into small Kiro specs rather than attempting to spec the entire project at once.
- Preserve test results, screenshots, demo data, known limitations, and architecture decisions.
- Prepare `docs/kiro-usage-report.md` with placeholders for actual Kiro evidence; do not claim Kiro features were used before they were used.

**Done when:** Kiro can begin from a runnable, tested codebase with a clear backlog and evidence of current behavior.

## Recommended stopping point before Kiro

If time is very limited, finish tasks 1–10 first. That gives you the project's strongest technical foundation: a fixed scope, a reproducible workbook model, formula dependencies, deterministic evaluation, and an evidence-backed specification.

If you can continue, finish tasks 11–15 as well. That gives you a complete backend vertical slice and makes Kiro useful for refinement, UI polish, hooks, specialized agents, and presentation readiness rather than basic project rescue.

## Kiro-ready handoff checklist

- [ ] Local setup works from the README.
- [ ] Demo workbook and expected results are committed.
- [ ] Inspection and IR artifacts are reproducible.
- [ ] Supported formulas and limitations are documented.
- [ ] Approved specification is versioned.
- [ ] Inventory workflow has automated tests.
- [ ] Verification report includes both successes and limitations.
- [ ] No secrets or real customer data are committed.
- [ ] Remaining work is written as small, independently testable tasks.
- [ ] Every pre-Kiro architectural assumption is recorded for review.
