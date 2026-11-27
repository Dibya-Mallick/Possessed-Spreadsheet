# Possessed SpreadSheet
## System Architecture, Hackathon Alignment, and Kiro Development Plan

**Platform name:** Possessed SpreadSheet
**Hackathon category:** Frankenstein  
**Product positioning:** AI-powered spreadsheet-to-application modernization with behavioral verification  
**Document status:** Proposed architecture for implementation  
**Primary objective:** Turn a fragile, business-critical spreadsheet into a usable, database-backed web application while preserving and testing the spreadsheet's business rules.

---

## 1. Executive summary

Businesses often operate important workflows through spreadsheets: inventory, sales tracking, order management, staff records, budgeting, and operational reporting. These workbooks can contain years of accumulated formulas, implicit rules, fragile references, duplicated data, and manual processes. Replacing them is risky because the people who use them may understand the spreadsheet's behavior but cannot easily explain its underlying logic.

This product accepts an Excel workbook, analyzes its structure and formulas, produces a reviewable specification of the business rules, and generates a focused web application backed by a relational database. It then compares the generated application's calculations against the original workbook using representative and generated test cases.

The product is **not** an unrestricted “upload any spreadsheet and magically generate an enterprise system” promise. The MVP should support a clearly stated subset of workbooks, expose uncertainty, ask users to confirm inferred rules, and refuse to silently migrate unsupported features.

### Core product promise

> Bring us the spreadsheet your business depends on. We will explain how it works, turn its rules into a proper application, and show evidence that the new application behaves like the original.

### The differentiator

Most spreadsheet converters focus on extracting rows and generating CRUD screens. This product treats the spreadsheet as an executable legacy system:

1. **Understand** its sheets, columns, formulas, dependencies, validations, and data relationships.
2. **Specify** the inferred workflow and business rules in human-readable form.
3. **Generate** a focused application and database schema from an approved specification.
4. **Verify** important calculations and workflows against the source workbook.
5. **Deploy/export** the resulting application with a migration report and traceable assumptions.

---

## 2. Hackathon category: Frankenstein

### Why Frankenstein is the strongest fit

The solution combines technologies that usually live in separate workflows:

- Excel workbooks as informal legacy business systems.
- Spreadsheet parsing and formula dependency analysis.
- LLM-based interpretation and specification generation.
- Relational database design and application generation.
- Automated test generation and differential verification.
- A modern web interface for everyday business users.

The innovation is in connecting these parts into a single controlled modernization pipeline. It is not simply a new spreadsheet editor, nor is it reviving an obsolete technology. Excel remains actively used. The product takes an existing, widely used but fragile operational practice and stitches it to modern software engineering.

### Why not Resurrection?

Resurrection is less accurate because the project is not bringing a dead technology back to life. It is transforming a living, widely adopted tool into a safer and more maintainable system. The Frankenstein category better communicates the combination of legacy spreadsheet logic, AI reasoning, generated software, and automated verification.

---

## 3. Product scope and MVP boundaries

### Target user

A small-business owner or operations manager who maintains an important Excel workbook but does not have the time, budget, or technical skills to commission a custom application.

### Best initial workbook types

Choose one high-value workflow for the demo rather than claiming universal spreadsheet support. Recommended demo domain:

**Inventory and sales operations workbook**

Typical elements:

- Product or item master data.
- Stock-in and stock-out transactions.
- Sales/order records.
- Reorder thresholds.
- Formula-derived stock balance, totals, and low-stock status.
- Data validation lists and basic lookup formulas.

This gives the demo visible inputs, calculations, and business outcomes.

### MVP must support

- `.xlsx` upload with file-size and workbook limits.
- Workbook/sheet inventory and preview.
- Common formulas: arithmetic, `SUM`, `AVERAGE`, `MIN`, `MAX`, `COUNT`, `COUNTA`, `IF`, `AND`, `OR`, `SUMIF`, `COUNTIF`, and basic lookup patterns where feasible.
- Cell references and formula dependency extraction.
- Header and column type inference.
- Identification of likely entities, relationships, inputs, calculated fields, and validation rules.
- AI-generated business-rule specification with confidence and evidence.
- Human review and approval before application generation.
- Generated CRUD workflows and formula-backed calculations for the selected template.
- Comparison tests for a defined set of input scenarios.
- A migration report listing supported, approximated, and unsupported workbook features.

### Explicitly out of scope for the first version

- Arbitrary VBA/macros and Office Scripts.
- Perfect reproduction of every Excel function.
- Complex pivot tables, external workbook links, Power Query pipelines, and custom add-ins.
- Pixel-perfect reproduction of spreadsheet formatting.
- Fully autonomous migration without user approval.
- General-purpose generation of any arbitrary application from any arbitrary workbook.

These limits are a strength: a small, demonstrably correct migration is more credible than a broad but unreliable promise.

---

## 4. High-level system architecture

```mermaid
flowchart TD
    U[Business user] --> FE[Next.js web application]
    FE --> API[FastAPI application API]
    API --> AUTH[Authentication and workspace access]
    API --> UP[Workbook upload service]
    UP --> FS[(Private file storage)]
    UP --> Q[Analysis job queue]

    Q --> PARSE[Workbook parser]
    PARSE --> IR[Canonical workbook model]
    IR --> FORM[Formula and dependency analyzer]
    IR --> DATA[Data and schema profiler]
    FORM --> EVID[Evidence and rule candidates]
    DATA --> EVID

    EVID --> AI[LLM interpretation service]
    AI --> SPEC[Business specification generator]
    SPEC --> REVIEW[Human review and approval UI]

    REVIEW --> GEN[Application generator]
    GEN --> DB[(Generated app PostgreSQL schema)]
    GEN --> APP[Generated application runtime]

    APP --> VERIFY[Verification engine]
    VERIFY --> BASE[Spreadsheet reference evaluator]
    VERIFY --> PROP[Property-based and scenario tests]
    BASE --> REPORT[Equivalence and migration report]
    PROP --> REPORT
    REPORT --> FE

    API --> META[(Platform PostgreSQL)]
```

### Architectural principle

Separate the **platform** from each **generated business application**.

- The platform manages users, workspaces, uploaded workbooks, analysis jobs, specifications, generation metadata, and reports.
- A generated application contains the business-specific entities, forms, workflows, and calculations inferred from the approved specification.

For the hackathon MVP, generated applications can run as isolated workspaces/modules within one application runtime. Do not build a complex multi-tenant deployment platform unless the core workflow is already complete.

---

## 5. Recommended technology stack

| Layer | Recommended technology | Responsibility and justification |
|---|---|---|
| Frontend | Next.js, React, TypeScript | Polished upload, analysis, review, generated-app, and report experiences. |
| Visual background | OriginKit `halftone-bloom` | Adds a distinctive visual treatment to the landing/hero background without making the operational interface noisy. |
| UI styling | Tailwind CSS or the project's chosen component system | Consistent spacing, typography, responsive layouts, and reusable components. |
| Backend API | Python, FastAPI, Pydantic | Python has mature spreadsheet/data tooling; FastAPI provides typed API contracts and validation. |
| Workbook parsing | `openpyxl` | Read workbook sheets, cells, formulas, data validations, named ranges, and formatting metadata from `.xlsx`. |
| Formula analysis | A dedicated formula tokenizer/parser plus dependency graph | Extract references and build a directed graph; do not rely on an LLM to calculate formulas. |
| Formula execution/reference | A constrained evaluator for supported formulas; optionally LibreOffice headless as a secondary reference for compatible workbooks | Establish expected outputs for supported cases. Clearly report evaluator limitations. |
| Data profiling | `pandas` | Infer column types, missing values, uniqueness, candidate keys, and basic distributions. |
| AI orchestration | Provider-agnostic LLM service | Convert evidence into proposed entities, workflows, and rules; keep provider/model replaceable. |
| Platform database | PostgreSQL | Store users, workspaces, workbook metadata, analysis results, approved specs, jobs, and audit events. |
| Generated app data | PostgreSQL schemas or isolated databases | Persist business records created by each generated app. |
| Background jobs | Redis + RQ/Celery, or a simple background worker for the demo | Keep workbook parsing and generation off the request-response path. |
| File storage | Local private storage for local demo; S3-compatible object storage for deployment | Store original workbooks and analysis artifacts outside public web roots. |
| Testing | Pytest, Hypothesis, Playwright | Unit, property-based, API, and end-to-end verification. |
| Deployment | One frontend service, one API/worker service, PostgreSQL, and private object storage | Simple deployment topology with clear service boundaries. |

**Stack rule:** Prefer fewer moving parts. If time is constrained, start with one FastAPI service and one worker process; add Redis only when asynchronous processing requires it.

### OriginKit background component

Install the requested component in the frontend project using:

```bash
bunx --bun originkit@latest add halftone-bloom
```

Use `halftone-bloom` as a restrained decorative background on the landing page, upload entry point, or empty state. Keep the analysis workspace, tables, forms, and verification report visually calm and high-contrast. The background must not reduce text contrast, interfere with controls, or affect performance on lower-powered devices.

---

## 6. Detailed component design

### 6.1 Frontend experience

Recommended primary navigation:

1. **Home / Workspaces** — list projects and migration status.
2. **Upload workbook** — drag-and-drop `.xlsx`, explain supported features, show privacy notice.
3. **Workbook analysis** — sheet list, row/column counts, formula counts, warnings, and sample preview.
4. **Business logic review** — proposed entities, fields, relationships, formulas, and workflow rules.
5. **Application preview** — generated forms, tables, dashboards, and key actions.
6. **Verification report** — scenario-by-scenario comparison, mismatches, unsupported features, and confidence.
7. **Export / deployment** — provide the generated app or a runnable project bundle, subject to MVP scope.

The interface should make the workflow visible as a small number of stages: **Upload → Understand → Review → Generate → Verify**. Show progress and errors explicitly. Do not display an unexplained “AI confidence score” without evidence.

### 6.2 Upload and workbook inspection service

Responsibilities:

- Accept only permitted file types and enforce size limits.
- Generate a unique workbook/job identifier.
- Store the original file privately.
- Calculate a checksum to identify duplicate uploads.
- Inspect workbook metadata without executing macros.
- Extract sheets, dimensions, formulas, named ranges, data validations, merged cells, hidden sheets/rows/columns, and external-link indicators.
- Produce a structured inspection report.

Security requirements:

- Treat uploaded workbooks as untrusted input.
- Do not execute VBA or embedded content.
- Validate file signatures in addition to filename extensions.
- Apply upload limits and processing timeouts.
- Keep original files private and authorize every download.
- Never send a workbook to an external AI provider without clearly disclosed user consent and an appropriate data-handling configuration.

### 6.3 Canonical workbook model

Do not pass raw workbook contents directly into an LLM and ask it to invent an application. First normalize the workbook into a deterministic intermediate representation (IR).

Suggested IR concepts:

- `Workbook`: workbook ID, file hash, sheet metadata, defined names, detected features.
- `Sheet`: name, dimensions, visibility, candidate table regions.
- `Table`: source sheet/range, header row, columns, records.
- `Column`: source range, inferred type, nullability, uniqueness, sample values.
- `CellFormula`: cell address, formula text, parsed expression, referenced cells.
- `DependencyEdge`: source cell and dependent cell.
- `ValidationRule`: range, allowed values, formula, or validation type.
- `CandidateEntity`: inferred business entity and evidence.
- `CandidateRelationship`: inferred relationship and evidence.
- `UnsupportedFeature`: feature name, affected location, severity, explanation.

The IR creates a boundary between workbook parsing and AI interpretation. It also makes analysis reproducible and testable.

### 6.4 Formula and dependency analyzer

This is a core technical differentiator.

- Parse supported formulas into an expression tree.
- Extract cell and range references.
- Build a directed dependency graph.
- Identify formula chains, repeated formula patterns, circular references, constants embedded in formulas, and broken references.
- Group repeated formulas into candidate calculated fields.
- Preserve source locations so every proposed rule can be traced back to cells.

Do not ask the LLM to execute formulas. Use deterministic code for parsing and evaluation wherever possible. The LLM may explain a formula in business language, but its explanation must cite the formula and source cells that support it.

### 6.5 Data and schema profiler

Use deterministic profiling to propose:

- Candidate primary keys.
- Candidate foreign keys and relationships.
- Column data types.
- Required/optional fields.
- Enumerated values.
- Duplicate and missing-value patterns.
- Date, currency, quantity, and identifier fields.
- Input columns versus calculated columns.

Treat inferred schema as a proposal, not truth. For example, a unique column is not automatically a primary key; a repeated text value is not automatically a foreign key.

### 6.6 AI interpretation and specification generator

The AI service receives a compact evidence package, not an unbounded dump of the workbook.

Inputs:

- Canonical workbook IR.
- Formula ASTs and dependency summaries.
- Data profiling results.
- Sample records, with sensitive values masked where possible.
- Unsupported-feature warnings.
- Product constraints and supported application templates.

Outputs:

- Proposed entities and attributes.
- Proposed relationships.
- Business-rule explanations.
- User workflows and roles.
- Validation rules.
- Calculation definitions.
- Open questions and ambiguities.
- Confidence and source evidence for each inference.

Require structured output validated against Pydantic/JSON schemas. Reject malformed or unsupported output and request a correction. The model must not silently convert an ambiguous inference into a production rule.

### 6.7 Human approval gate

Before generation, users must be able to:

- Rename entities and fields.
- Confirm or reject relationships.
- Edit business-rule descriptions.
- Confirm which columns are user inputs and which are calculated.
- Resolve ambiguities.
- See source-cell evidence for important calculations.
- Review unsupported features.

This approval gate is essential to trust, correctness, and a credible demo. It also makes the product useful to non-technical business owners.

### 6.8 Application generator

Generate from the **approved specification**, not directly from the workbook.

Generation outputs:

- Database schema and migration.
- Pydantic models and API routes.
- CRUD screens and forms.
- Input validation.
- Formula-backed computed fields.
- Basic role-aware access rules.
- A generated application manifest linking each generated artifact to its specification version.

Prefer a small set of reliable templates over unconstrained code generation. For example, the inventory template can generate products, stock movements, sales, and reorder alerts. This makes the result coherent and testable.

### 6.9 Verification engine

Verification is the product's strongest differentiator.

For every supported calculated field or workflow:

1. Select representative input scenarios from the source workbook.
2. Establish expected results using the source workbook/reference evaluator.
3. Run equivalent inputs through the generated application logic.
4. Compare values using type-aware rules and defined tolerances.
5. Record mismatches with source-cell and generated-rule references.
6. Block “verified” status when required checks fail.

Report at least:

- Number of rules analyzed.
- Number of rules supported.
- Number of scenarios executed.
- Passed and failed comparisons.
- Unsupported formulas/features.
- Known limitations and unresolved assumptions.

Do not claim mathematical equivalence for all possible workbook inputs. State exactly which supported rules and test scenarios were verified.

---

## 7. Data model

A practical platform-level relational model:

```mermaid
erDiagram
    USER ||--o{ WORKSPACE_MEMBER : joins
    WORKSPACE ||--o{ WORKSPACE_MEMBER : has
    WORKSPACE ||--o{ PROJECT : contains
    PROJECT ||--o{ WORKBOOK : uploads
    WORKBOOK ||--o{ ANALYSIS_JOB : analyzed_by
    ANALYSIS_JOB ||--o{ ANALYSIS_ARTIFACT : produces
    WORKBOOK ||--o{ SPECIFICATION : informs
    SPECIFICATION ||--o{ SPEC_VERSION : versions
    SPEC_VERSION ||--o{ GENERATED_APP : generates
    GENERATED_APP ||--o{ VERIFICATION_RUN : tested_by
    VERIFICATION_RUN ||--o{ TEST_RESULT : contains
    USER ||--o{ AUDIT_EVENT : performs
```

Suggested tables:

| Table | Important fields |
|---|---|
| `users` | `id`, `email`, `created_at` |
| `workspaces` | `id`, `name`, `owner_id` |
| `workspace_members` | `workspace_id`, `user_id`, `role` |
| `projects` | `id`, `workspace_id`, `name`, `status` |
| `workbooks` | `id`, `project_id`, `storage_key`, `file_hash`, `status` |
| `analysis_jobs` | `id`, `workbook_id`, `status`, `started_at`, `finished_at` |
| `analysis_artifacts` | `id`, `job_id`, `artifact_type`, `storage_key` |
| `specifications` | `id`, `workbook_id`, `current_version_id` |
| `spec_versions` | `id`, `specification_id`, `content_json`, `approved_by`, `approved_at` |
| `generated_apps` | `id`, `spec_version_id`, `template`, `status`, `build_reference` |
| `verification_runs` | `id`, `generated_app_id`, `status`, `summary_json` |
| `test_results` | `id`, `verification_run_id`, `rule_id`, `expected`, `actual`, `status` |
| `audit_events` | `id`, `actor_id`, `workspace_id`, `action`, `metadata`, `created_at` |

Generated business data should be separated from platform metadata. For the demo, use a dedicated PostgreSQL schema per generated app or a clearly namespaced set of tables. Enforce workspace authorization at every platform API boundary.

---

## 8. API design

Example REST endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/workbooks` | Upload a workbook and create an analysis job |
| `GET` | `/api/workbooks/{id}` | Get workbook status and metadata |
| `GET` | `/api/workbooks/{id}/inspection` | Get sheet and feature inspection |
| `GET` | `/api/workbooks/{id}/analysis` | Get parsed IR and profiling summary |
| `POST` | `/api/workbooks/{id}/analyze` | Start or retry analysis |
| `GET` | `/api/specifications/{id}` | Retrieve proposed specification |
| `PATCH` | `/api/specifications/{id}` | Edit proposed rules/entities |
| `POST` | `/api/specifications/{id}/approve` | Approve a specification version |
| `POST` | `/api/specifications/{id}/generate` | Generate application from approved version |
| `GET` | `/api/apps/{id}` | Retrieve generated app metadata |
| `POST` | `/api/apps/{id}/verify` | Start verification |
| `GET` | `/api/apps/{id}/verification` | Retrieve verification report |
| `GET` | `/api/apps/{id}/export` | Download generated project bundle |

Use background job IDs for long-running analysis/generation. The frontend should poll a job-status endpoint or use server-sent events if time permits. Validate all request and response payloads.

---

## 9. End-to-end workflow

```mermaid
sequenceDiagram
    actor User
    participant UI as Next.js UI
    participant API as FastAPI
    participant Worker as Analysis Worker
    participant Parser as Workbook Analyzer
    participant AI as LLM Service
    participant DB as PostgreSQL
    participant Verify as Verification Engine

    User->>UI: Upload .xlsx
    UI->>API: POST workbook
    API->>DB: Save workbook metadata and job
    API-->>UI: Job ID
    API->>Worker: Queue analysis
    Worker->>Parser: Inspect and normalize workbook
    Parser-->>Worker: IR, formulas, profile, warnings
    Worker->>AI: Evidence package
    AI-->>Worker: Proposed business specification
    Worker->>DB: Save analysis and spec draft
    UI->>API: Fetch analysis/spec
    API-->>UI: Findings and reviewable rules
    User->>UI: Edit and approve spec
    UI->>API: Approve specification
    API->>Worker: Generate application
    Worker->>DB: Save generated app metadata
    Worker->>Verify: Run scenario and property tests
    Verify-->>Worker: Results and mismatches
    Worker->>DB: Save verification report
    UI->>API: Fetch generated app and report
    API-->>UI: App preview and verification evidence
```

### Demo path

Use one prepared inventory workbook with intentionally meaningful formulas and a few realistic imperfections. Demonstrate:

1. Upload workbook.
2. Show detected sheets, formula counts, and warnings.
3. Open a proposed business rule and trace it to source cells.
4. Correct or approve one AI inference.
5. Generate the inventory application.
6. Add a stock movement or sale.
7. Show updated stock and reorder status.
8. Run verification and show passing comparisons.
9. Demonstrate one deliberately introduced mismatch or unsupported formula and show that the system reports it instead of claiming success.

The mismatch demonstration is particularly valuable: it proves the verification layer is real rather than decorative.

---

## 10. Kiro-first development strategy

The hackathon asks judges to evaluate not only the final application but also how Kiro was used. The repository should therefore make the Kiro workflow visible and reproducible.

### 10.1 Primary surface: Kiro IDE

Use Kiro IDE as the main development environment because the project requires frequent code inspection, debugging, spec execution, and UI iteration.

Use the other surfaces only when they add a clear benefit:

- **Kiro CLI:** run or inspect focused agent tasks from the terminal and support repeatable terminal workflows.
- **Kiro Web:** optional for a separate task or remote session; do not introduce it just to claim multi-surface usage.
- **Kiro Crew:** optional exploration only if available and useful for autonomous, longer-running work. It is not required for the MVP.

Kiro documents a shared agent harness across its surfaces, while each surface adds a different working environment. Avoid presenting them as separate AI systems. See the official [Kiro documentation](https://kiro.dev/docs/).

### 10.2 Spec-driven development

Create one project spec for each major capability, rather than asking Kiro to build the whole product in one prompt.

Suggested spec sequence:

1. `workbook-ingestion`
   - Requirements: safe upload, metadata extraction, job lifecycle, file validation.
   - Design: upload API, private storage, workbook metadata.
   - Tasks: upload endpoint, validation, storage adapter, tests.

2. `workbook-understanding`
   - Requirements: workbook IR, formula extraction, dependency graph, profiling, unsupported-feature report.
   - Design: parser modules and typed IR.
   - Tasks: parser, formula tokenizer, graph, profiling, fixtures.

3. `business-specification`
   - Requirements: evidence-grounded AI interpretation, structured output, uncertainty, human review.
   - Design: LLM adapter, Pydantic schemas, review API/UI.
   - Tasks: prompt contract, schema validation, review interface.

4. `application-generation`
   - Requirements: generate only from approved specs, supported template, database persistence.
   - Design: template-based generator and generated-app manifest.
   - Tasks: schema generation, API/form generation, preview.

5. `behavioral-verification`
   - Requirements: source-vs-generated comparisons, property-based tests, mismatch report.
   - Design: reference evaluator, scenario runner, tolerance policy.
   - Tasks: test-case generation, comparison engine, report UI.

6. `demo-polish-and-security`
   - Requirements: clear onboarding, responsive interface, authorization, error states, demo readiness.
   - Tasks: end-to-end tests, accessibility checks, performance and security review.

For every spec, review the requirements, design, and task breakdown before execution. Execute small task groups and inspect diffs. This is more reliable than one large vibe-coding prompt because it creates explicit acceptance criteria and a reviewable implementation plan.

### 10.3 Steering documents

Store project steering under `.kiro/steering/`.

Recommended files:

| File | Purpose |
|---|---|
| `product.md` | Product goal, target user, MVP scope, non-goals, UX principles |
| `architecture.md` | Service boundaries, data flow, dependency rules, generation constraints |
| `backend.md` | FastAPI conventions, Pydantic schemas, error handling, async job patterns |
| `frontend.md` | Next.js conventions, component structure, accessibility, visual design |
| `data-and-formulas.md` | Canonical IR, supported formula subset, deterministic evaluation rules |
| `ai-safety.md` | Evidence-grounded output, structured schemas, uncertainty, human approval |
| `testing.md` | Pytest, Hypothesis, fixtures, differential tests, acceptance criteria |
| `security.md` | Upload safety, authorization, secret handling, private storage, data retention |

Use `always` inclusion for short, critical rules and `fileMatch` or `auto` inclusion for specialized guidance where supported. Keep steering concise and actionable. For custom agents, explicitly attach the relevant steering resources; Kiro's documentation notes that steering is not automatically included in custom agents.

### 10.4 Custom agents

Create focused agents with narrow responsibilities. Each agent should have a defined scope, allowed tools, expected outputs, and explicit rules about what it must not do.

**A. Spreadsheet Analyst**
- Inspects workbook IR, formula graphs, and profiling results.
- Produces candidate entities, relationships, and business rules with cell-level evidence.
- Must not execute formulas or invent unsupported workbook behavior.

**B. Application Architect**
- Converts an approved specification into a generation plan.
- Reviews entity relationships, API contracts, and template compatibility.
- Must not modify the approved business rules without an explicit spec change.

**C. Verification Engineer**
- Creates scenario tests and Hypothesis properties.
- Reviews mismatches and generates reproducible failing examples.
- Must not mark a migration verified when required checks fail.

**D. UI Engineer** (optional)
- Implements the review and generated-app experience.
- Follows frontend steering and accessibility requirements.
- Must not weaken validation or hide uncertainty to make the interface look cleaner.

Do not create agents merely to increase the count. Demonstrate how delegation improves separation of concerns and how their outputs are reviewed.

### 10.5 Agent hooks

Use hooks to automate repeatable quality checks. Keep hooks fast and deterministic.

| Hook | Trigger | Action | Benefit |
|---|---|---|---|
| Backend quality gate | After changes to `backend/**/*.py` | Run Ruff and targeted Pytest | Catch style and regression issues close to the change |
| Frontend quality gate | After changes to frontend source files | Run ESLint and TypeScript checks | Prevent broken UI code from accumulating |
| Formula parser regression | After changes to formula analyzer files | Run formula parser and dependency-graph fixture tests | Protect the core business-logic extraction path |
| Spec task completion | After a spec task completes | Run the task's targeted test suite and summarize failures | Make task completion evidence-based |
| Generated artifact check | After generator changes | Build a sample app and validate its schema/API contract | Catch broken templates before demo time |

Use shell-command hooks for deterministic commands and agent-prompt hooks when contextual analysis is genuinely needed. Do not run the entire test suite after every keystroke; scope hooks by file pattern and event. Confirm exact event names and configuration against the installed Kiro version.

### 10.6 MCP integrations

MCP should extend the development workflow, not become an unnecessary runtime dependency.

Potential integrations:

- **GitHub MCP:** inspect issues, pull requests, repository state, and change history.
- **PostgreSQL MCP:** inspect development schema and validate generated migrations against a local development database.
- **Filesystem MCP:** useful only if the built-in workspace tools do not adequately cover a specific workflow.
- **Documentation/search MCP:** retrieve current library documentation when implementing less familiar integrations.

Use least-privilege credentials and a development database. Never connect an agent to production customer workbooks or production databases for the hackathon demo. Do not let an MCP tool bypass the application's own authorization model.

### 10.7 Kiro Powers

Explore relevant Powers from Kiro's catalog where they directly support the stack—for example, a PostgreSQL, GitHub, or deployment-related Power if available and suitable. Powers can bundle knowledge, skills, and MCP integrations and activate relevant capabilities on demand.

Record:

- Power name and version/source.
- Which task activated it.
- Which bundled skill or MCP capability was used.
- What work it improved.
- Any limitations encountered.

Do not claim a Power was used unless it was actually installed and used. A small number of relevant integrations is stronger than a long list of unused tools.

### 10.8 Property-based testing (PBT)

Use Hypothesis to test general properties of the generated business logic, not just a few hard-coded examples.

Example inventory properties:

- Stock balance equals opening stock plus stock-in minus stock-out for valid transactions.
- Stock balance never changes when a transaction is rejected.
- A sale cannot reduce available stock below zero if negative stock is disallowed.
- Reordering is triggered exactly when stock is at or below the configured threshold.
- Splitting one stock-in transaction into two transactions with the same total quantity produces the same final stock balance.
- Adding a zero-quantity transaction does not change the stock balance, if zero-quantity transactions are permitted.
- Totals are consistent with line-item quantities and unit prices under the defined rounding policy.

For spreadsheet equivalence, generate valid input combinations within supported ranges, calculate expected results through the reference evaluator, and compare them with the generated application logic. Persist failing examples as regression fixtures.

PBT complements example-based tests; it does not prove equivalence for every possible workbook or formula.

---

## 11. Security, privacy, and reliability

The application processes business data. Security must be visible in both the architecture and demo.

- Require authentication before accessing saved workspaces.
- Enforce workspace-level authorization on every workbook, spec, app, and report request.
- Store uploads in private storage; never expose raw storage paths.
- Validate file type, file signature, size, and workbook complexity.
- Set processing timeouts and resource limits to mitigate malformed or extremely large workbooks.
- Do not execute macros, embedded scripts, or external workbook links.
- Keep secrets in environment variables or a managed secret store; never commit them.
- Use parameterized database operations and validate generated identifiers.
- Require user approval before generation and before any destructive migration.
- Keep an audit trail of approvals, specification versions, generation runs, and verification results.
- Provide a deletion path for uploaded workbooks and derived artifacts.
- Disclose whether workbook content is sent to an external model provider and minimize/redact data where possible.

For the hackathon, use synthetic business data in the demonstration workbook.

---

## 12. UI and design direction

### Visual identity

Use the requested OriginKit `halftone-bloom` component to give the landing page a distinctive visual signature. The product should feel like a serious business tool, not a playful spreadsheet toy.

### Design principles

- **Clarity over decoration:** the user should always know which stage they are in.
- **Evidence over magic:** show the source cells and formulas behind inferred rules.
- **Progressive disclosure:** show a concise summary first, with deeper technical details available on demand.
- **Explicit uncertainty:** distinguish confirmed, inferred, unsupported, and user-approved rules.
- **Trustworthy status:** never show “verified” when required checks are incomplete or failing.
- **Responsive and accessible:** clear contrast, keyboard-accessible controls, readable tables, and useful empty/error states.

### Important screens

1. Landing page with a single primary action: upload a workbook.
2. Upload and supported-feature explanation.
3. Workbook analysis dashboard.
4. Business-rule review with source-cell evidence.
5. Generated application preview.
6. Verification report with pass/fail details.
7. Export or completion screen.

---

## 13. Hackathon judging criteria: design-to-score justification

The five criteria are equally weighted. The architecture should deliberately produce demonstrable evidence for each one.

| Judging criterion | Design decision | What judges should see in the demo/submission |
|---|---|---|
| Potential Impact | Target a real operational problem: fragile business spreadsheets | A believable inventory/sales workbook, a concrete failure risk, and a working replacement workflow |
| Technological Implementation | Deterministic parsing + AI interpretation + generated app + differential/PBT verification | Formula dependency graph, structured spec, generated app, automated tests, and a real verification report |
| Design | Focused five-stage workflow and polished Next.js interface | Clear upload, analysis, review, generation, and verification screens; useful loading, empty, and error states |
| Innovation / Idea | Treat a spreadsheet as an executable legacy system and verify behavior after modernization | Traceable formula-to-rule mapping and source-vs-generated calculation comparison |
| Presentation | End-to-end story with visible proof, not a slide-only concept | A short live workflow: upload → inspect → approve → generate → operate → verify |

### Why the verification engine matters to the score

A basic converter can be copied by combining file parsing and CRUD generation. The verification engine makes the proposition more differentiated: the product is not only generating software, it is producing evidence that selected business behavior has been preserved.

### Why the scope matters

Judges value a functioning, focused solution. A reliable inventory workflow with clear boundaries is more compelling than a universal converter that fails on common edge cases. Build one complete vertical slice before adding more workbook categories.

---

## 14. Implementation roadmap and priorities

### Phase 1 — Vertical-slice foundation

- Create the Next.js and FastAPI projects.
- Add the OriginKit `halftone-bloom` background to the landing page.
- Implement workbook upload and private local storage.
- Parse workbook sheets, dimensions, formulas, and basic data tables.
- Display a workbook inspection summary.

**Exit condition:** A user can upload a prepared workbook and see a reliable inspection report.

### Phase 2 — Business logic understanding

- Implement the canonical workbook IR.
- Parse the supported formula subset.
- Build formula dependency graphs.
- Profile tables and columns.
- Generate a structured, evidence-backed business specification.
- Build the human review/approval interface.

**Exit condition:** A user can inspect and approve the inferred inventory rules, with evidence.

### Phase 3 — Application generation

- Implement one inventory application template.
- Generate schema/migrations from an approved spec.
- Generate forms, tables, and calculations.
- Persist stock movements and sales.
- Show the generated application inside the platform.

**Exit condition:** A user can operate the generated inventory app without editing the original workbook.

### Phase 4 — Verification

- Create source workbook test scenarios.
- Implement deterministic reference evaluation for supported formulas.
- Compare generated app calculations.
- Add Hypothesis properties.
- Build a clear verification report with failures and limitations.

**Exit condition:** A user can see which supported rules passed, which failed, and which could not be verified.

### Phase 5 — Polish and presentation

- Add authentication/workspace access if not already complete.
- Improve responsive behavior and accessibility.
- Add meaningful loading, failure, and recovery states.
- Prepare a clean demo workbook with realistic data.
- Record a complete demo video.
- Capture Kiro specs, steering, hooks, custom agents, MCP/Powers usage, and test evidence.

**Exit condition:** A new judge can understand the problem and watch the entire product workflow without verbal guesswork.

### Priority order if time becomes limited

1. Upload and inspect workbook.
2. Formula extraction and evidence-backed business-rule review.
3. One generated inventory application.
4. Verification report.
5. Visual polish.
6. Optional MCP/Powers and advanced integrations.

Do not sacrifice the verification engine to add more generated application types.

---

## 15. Demo script and presentation narrative

Suggested 3-minute structure:

**0:00–0:25 — The problem**  
“Many small businesses run critical operations through spreadsheets. A formula breaks, a row is overwritten, or the person who understands the workbook leaves—and the business is exposed.”

**0:25–0:45 — The product**  
“This platform reverse-engineers the workbook, turns its business logic into a reviewable specification, generates a web application, and verifies that key calculations still behave as expected.”

**0:45–1:15 — Upload and understand**  
Upload the prepared inventory workbook. Show detected tables, formulas, dependencies, and one unsupported-feature warning.

**1:15–1:40 — Review the specification**  
Open a rule such as stock balance or reorder threshold. Show its source-cell evidence. Approve the proposed specification.

**1:40–2:10 — Generate and operate**  
Open the generated inventory application. Add a stock movement or sale. Show the updated stock balance and low-stock state.

**2:10–2:35 — Verify**  
Run the verification suite. Show passing comparisons and, if possible, one intentionally failing scenario that the system catches.

**2:35–3:00 — Kiro and impact**  
Briefly show the Kiro spec, steering files, hooks, and one focused custom agent. Close with the impact: “We are not asking businesses to trust an AI-generated replacement blindly. We show them what we inferred, let them approve it, and test the behavior before they move.”

### Presentation rule

The video must show the product working end to end. Use slides only to frame the problem or explain architecture briefly. Do not spend most of the video showing code or listing tools.

---

## 16. Repository structure

Suggested monorepo:

```text
Kiroween Hackathon 2026/
├── .kiro/
│   ├── steering/
│   │   ├── product.md
│   │   ├── architecture.md
│   │   ├── backend.md
│   │   ├── frontend.md
│   │   ├── data-and-formulas.md
│   │   ├── ai-safety.md
│   │   ├── testing.md
│   │   └── security.md
│   ├── specs/
│   │   ├── workbook-ingestion/
│   │   ├── workbook-understanding/
│   │   ├── business-specification/
│   │   ├── application-generation/
│   │   └── behavioral-verification/
│   ├── agents/
│   │   ├── spreadsheet-analyst.json
│   │   ├── application-architect.json
│   │   └── verification-engineer.json
│   ├── hooks/
│   └── settings/
│       └── mcp.json
├── apps/
│   └── web/
├── services/
│   └── api/
│       ├── app/
│       │   ├── api/
│       │   ├── auth/
│       │   ├── workbooks/
│       │   ├── analysis/
│       │   ├── formulas/
│       │   ├── specifications/
│       │   ├── generation/
│       │   └── verification/
│       └── tests/
├── packages/
│   ├── workbook-ir/
│   ├── app-templates/
│   └── shared-contracts/
├── fixtures/
│   ├── inventory-demo.xlsx
│   └── expected-results/
├── docs/
│   ├── architecture.md
│   ├── demo-script.md
│   └── kiro-usage-report.md
├── .env.example
├── README.md
└── LICENSE
```

Adjust this structure to the actual Kiro version and project configuration. Keep secrets, uploaded customer workbooks, generated private data, and local environment files out of Git.

---

## 17. Risks and mitigations

| Risk | Why it matters | Mitigation |
|---|---|---|
| Formula complexity | Excel has a very large formula surface | Declare a supported subset; report unsupported formulas; never silently approximate |
| Incorrect AI inference | A plausible explanation may still be wrong | Attach source evidence, structured validation, confidence/ambiguity flags, and human approval |
| Generated code defects | A generated app can compile but behave incorrectly | Use fixed templates, typed contracts, automated builds, and verification tests |
| Workbook security | Uploaded files may be malformed or contain unsafe content | Validate uploads, limit resources, avoid macro execution, and store privately |
| Scope expansion | Universal conversion is too large for a hackathon | Deliver one complete inventory/sales vertical slice |
| False equivalence claims | A handful of tests cannot prove all possible behavior | Report exact rules/scenarios tested and avoid claiming universal equivalence |
| AI latency/cost | Large workbooks can create expensive prompts | Use deterministic preprocessing, compact evidence packages, caching, and limits |
| Demo fragility | External services or live AI calls can fail | Prepare a known workbook, persist a successful run, and provide a controlled retry/fallback path without faking results |

---

## 18. Definition of done

The MVP is ready to submit when all of the following are true:

- [ ] A user can upload the prepared `.xlsx` workbook.
- [ ] The system produces a deterministic workbook inspection report.
- [ ] Supported formulas are parsed and their dependencies are visible.
- [ ] The AI proposes a structured business specification with source evidence.
- [ ] The user can edit and approve the specification.
- [ ] The platform generates a usable inventory application from the approved specification.
- [ ] The generated application persists and updates business data.
- [ ] The verification engine compares supported calculations against reference results.
- [ ] At least one property-based test is demonstrated.
- [ ] Unsupported workbook features and failed checks are visible to the user.
- [ ] The UI is responsive and understandable without narration.
- [ ] The repository has setup instructions and a visible open-source license.
- [ ] The demo video shows the complete workflow.
- [ ] The Kiro usage write-up includes actual specs, steering, hooks, agents, MCP/Powers, and testing evidence used during development.

---

## 19. Kiro usage evidence to preserve during development

Maintain `docs/kiro-usage-report.md` as the project evolves. Capture real evidence rather than writing this retrospectively.

For each major Kiro feature, record:

| Kiro capability | Evidence to capture |
|---|---|
| Specs | Requirements/design/tasks for each feature and one example of a requirement catching a missed edge case |
| Steering | Actual steering files and a before/after example of improved agent consistency |
| Hooks | Hook configuration, trigger, command/action, and an example issue it caught |
| Custom agents | Agent definitions, assigned tasks, outputs, and how outputs were reviewed |
| MCP | Server/tool used, permissions, task enabled, and why built-in tools were insufficient |
| Powers | Installed Power, activation/use case, bundled capability used, and result |
| PBT | Hypothesis properties, generated failing example if any, and regression test added |
| Kiro surfaces | IDE as primary surface; CLI/Web/Crew only if actually used, with a concrete comparison |

A strong Kiro write-up explains **what changed in the development process because of each feature**, not merely that the feature was enabled.

---

## 20. Final recommendation

Build this as a **Frankenstein project: an AI-assisted legacy spreadsheet modernization platform with behavioral verification**.

Keep the MVP narrow: inventory and sales operations, one workbook format, a declared formula subset, one generated application template, and a real verification report.

The most important product decision is to make verification a first-class feature. The most important engineering decision is to separate deterministic workbook analysis from AI interpretation. The most important Kiro decision is to develop through small, reviewable specs supported by steering, hooks, specialized agents, and tests.

If those three decisions are executed well, the project will have a clear real-world problem, a differentiated technical contribution, a polished end-to-end experience, and concrete evidence of thoughtful Kiro usage.

---

## References

- Kiro documentation: https://kiro.dev/docs/
- Kiro IDE: https://kiro.dev/docs/ide/
- Kiro Specs: https://kiro.dev/docs/specs/
- Kiro Steering: https://kiro.dev/docs/steering/
- Kiro Hooks: https://kiro.dev/docs/hooks/
- Kiro Custom Agents: https://kiro.dev/docs/agents/
- Kiro MCP: https://kiro.dev/docs/mcp/
- Kiro Powers: https://kiro.dev/docs/powers/
- OriginKit component installation: `bunx --bun originkit@latest add halftone-bloom`
