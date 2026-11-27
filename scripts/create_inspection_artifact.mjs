import fs from 'node:fs/promises';
import path from 'node:path';
import { inspectWorkbook } from '../services/api/workbook_inspector.mjs';

const workbookPath = 'fixtures/inventory-demo.xlsx';
const outputPath = 'fixtures/inspection/inventory-demo-inspection.json';
const buffer = await fs.readFile(workbookPath);
const report = inspectWorkbook(buffer, { filename: path.basename(workbookPath) });
await fs.mkdir(path.dirname(outputPath), { recursive: true });
await fs.writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(`Created ${outputPath}`);
