# Possessed Spreadsheet

Possessed Spreadsheet modernizes a focused inventory and sales workbook into a reviewable web application while testing whether important business behavior was preserved.

## Current status

Task 6 adds the versioned canonical workbook IR and a JSON IR artifact. Schema profiling and AI interpretation are intentionally not implemented yet.

## Prerequisites

- Node.js 20 or newer
- npm 10 or newer
- Python 3.11 or newer for the API service

## Local setup

```powershell
Copy-Item .env.example .env
npm install
npm run check
npm run dev
```

The current web scaffold starts at `http://127.0.0.1:3000`. Its health endpoint is `http://127.0.0.1:3000/health`.

The Python API environment will be added when API implementation begins:

```powershell
py -3 -m venv .venv
\.venv\Scripts\python -m pip install -r services\api\requirements.txt
```

## Repository layout

```text
apps/web/                 Web application scaffold
services/api/             Python API service boundary
packages/workbook-ir/     Canonical workbook model boundary
packages/app-templates/   Generated app template boundary
packages/shared-contracts/Shared schemas boundary
fixtures/                 Synthetic demo workbook and expected results
docs/                     Product and implementation documentation
scripts/                  Local generation and repository checks
```

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local web scaffold |
| `npm run api:dev` | Start the local upload API |
| `npm run inspect:demo` | Generate the demo workbook inspection artifact |
| `npm run ir:demo` | Generate the demo canonical workbook IR artifact |
| `npm run format:check` | Check repository setup files exist |
| `npm run lint` | Check JavaScript syntax and scaffold files |
| `npm test` | Validate required project paths and scripts |
| `npm run check` | Run all local scaffold checks |

Do not commit `.env`, uploaded workbooks, generated private data, or secrets.
