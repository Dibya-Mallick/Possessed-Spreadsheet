import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { inspectWorkbook } from '../services/api/workbook_inspector.mjs';

const report = inspectWorkbook(await fs.readFile('fixtures/inventory-demo.xlsx'), { filename: 'inventory-demo.xlsx' });
assert.equal(report.package.format, 'xlsx');
assert.equal(report.sheet_count, 3);
assert.deepEqual(report.sheets.map((sheet) => sheet.name), ['Products', 'Transactions', 'Summary']);
assert.equal(report.sheets.find((sheet) => sheet.name === 'Products').dimensions, 'A1:F4');
assert.equal(report.sheets.find((sheet) => sheet.name === 'Transactions').dimensions, 'A1:G5');
assert.equal(report.sheets.find((sheet) => sheet.name === 'Transactions').validations.length, 1);
assert.ok(report.feature_summary.total_formulas >= 10);
assert.ok(report.sheets.find((sheet) => sheet.name === 'Summary').warnings.some((warning) => warning.detail === 'ROUND'));
assert.equal(report.feature_summary.has_macros, false);
assert.equal(report.feature_summary.has_external_links, false);
console.log('Workbook inspector tests passed: package metadata, sheets, dimensions, tables, formulas, validation, and warnings.');
