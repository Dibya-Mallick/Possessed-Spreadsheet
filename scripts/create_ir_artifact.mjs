import fs from 'node:fs/promises';
import path from 'node:path';
import { inspectWorkbook } from '../services/api/workbook_inspector.mjs';
import { createWorkbookIR } from '../packages/workbook-ir/index.mjs';

const workbookPath = 'fixtures/inventory-demo.xlsx';
const inspectionPath = 'fixtures/inspection/inventory-demo-inspection.json';
const outputPath = 'fixtures/ir/inventory-demo-ir.json';
const workbook = await fs.readFile(workbookPath);
const inspection = JSON.parse(await fs.readFile(inspectionPath, 'utf8'));
const ir = createWorkbookIR(inspection, workbook, { workbookId: 'wb_inventory_demo' });
await fs.mkdir(path.dirname(outputPath), { recursive: true });
await fs.writeFile(outputPath, `${JSON.stringify(ir, null, 2)}\n`, 'utf8');
console.log(`Created ${outputPath}`);
