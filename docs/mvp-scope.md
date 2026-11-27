# Possessed Spreadsheet MVP Scope

## Purpose

The MVP modernizes one inventory and sales operations workbook into a reviewable, database-backed web application. It prioritizes traceability and behavioral verification over universal spreadsheet conversion.

## Demo domain

The first complete workflow covers:

- Product or item master data.
- Stock-in transactions.
- Stock-out or sales transactions.
- Reorder thresholds.
- Formula-derived stock balance, totals, and low-stock status.
- Basic data-validation lists.

The demo uses synthetic business data only.

## Supported workbook scope

- `.xlsx` workbooks within configured file-size and complexity limits.
- Workbook and sheet inspection.
- Candidate table regions with header rows and records.
- Cell references and range references.
- Formula dependency extraction.
- Basic column type, missing-value, uniqueness, and candidate-key profiling.
- Basic data validations and named ranges where they can be mapped safely.
- Human review and approval of inferred entities, relationships, validations, and calculations.

## Supported formula subset

The reference evaluator and generated application may support:

- Arithmetic operators: `+`, `-`, `*`, `/`, and parentheses.
- Direct cell and range references.
- `SUM`.
- `AVERAGE`.
- `MIN`.
- `MAX`.
- `COUNT`.
- `COUNTA`.
- `IF`.
- `AND`.
- `OR`.
- `SUMIF`.
- `COUNTIF`.
- Basic lookup patterns where their behavior can be represented deterministically and tested.

Formula behavior must define handling for blanks, invalid values, errors, dates, currency, and rounding. Unsupported or ambiguous formulas must be reported rather than silently approximated.

## Explicitly unsupported in the MVP

- VBA, macros, and Office Scripts.
- Embedded scripts or executable workbook content.
- External workbook links.
- Power Query pipelines.
- Custom add-ins.
- Complex pivot-table behavior.
- Pixel-perfect reproduction of spreadsheet formatting.
- Arbitrary Excel-function coverage beyond the supported subset.
- Fully autonomous migration without human approval.
- Universal generation of arbitrary application types from arbitrary workbooks.
- Claims of equivalence for untested inputs or unsupported features.

## Minimum product screens

1. **Upload** — accept a workbook, explain supported features, and show privacy/safety constraints.
2. **Analysis** — show sheets, dimensions, tables, formulas, dependencies, warnings, and sample data.
3. **Business-rule review** — show proposed entities, fields, relationships, calculations, source-cell evidence, and uncertainty; allow approval edits.
4. **Generated application** — operate the inventory workflow: view products, record stock movements or sales, view balances, and see low-stock alerts.
5. **Verification report** — show scenarios, expected versus actual values, passed/failed checks, unsupported features, and limitations.

## MVP acceptance criteria

- A user can upload the prepared inventory workbook.
- The system produces a deterministic inspection result.
- Supported formulas and their dependencies are visible.
- Important inferred rules cite source cells or formulas.
- A user must approve the specification before application generation.
- The generated inventory workflow persists and updates business data.
- Verification reports exact tested scenarios and does not claim universal equivalence.
- Unsupported features and unresolved assumptions are visible to the user.
