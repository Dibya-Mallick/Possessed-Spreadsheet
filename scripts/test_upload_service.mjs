import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { storeWorkbook, validateWorkbook } from '../services/api/upload_service.mjs';

const root = await fs.mkdtemp(path.join(os.tmpdir(), 'possessed-upload-'));
const fixture = await fs.readFile('fixtures/inventory-demo.xlsx');
const valid = validateWorkbook({ filename: 'inventory-demo.xlsx', buffer: fixture });
assert.equal(valid.valid, true);

const stored = await storeWorkbook({ filename: 'inventory-demo.xlsx', buffer: fixture, storageRoot: root });
assert.match(stored.id, /^[0-9a-f-]{36}$/);
assert.equal(stored.checksum.length, 64);
assert.equal(path.dirname(stored.absolutePath), path.resolve(root));
if (process.platform !== 'win32') assert.equal((await fs.stat(stored.absolutePath)).mode & 0o777, 0o600);
assert.deepEqual(await fs.readFile(stored.absolutePath), fixture);

const cases = [
  ['fake.xlsx', Buffer.from('not a zip'), 'valid XLSX ZIP signature'],
  ['macro.xlsm', fixture, 'Only .xlsx workbooks'],
  ['notes.txt', fixture, 'Only .xlsx workbooks'],
  ['empty.xlsx', Buffer.alloc(0), 'empty or unreadable']
];
for (const [filename, buffer, expected] of cases) {
  const result = validateWorkbook({ filename, buffer });
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((message) => message.includes(expected)), `${filename} should mention ${expected}`);
}

const macro = Buffer.concat([fixture, Buffer.from('xl/vbaProject.bin')]);
assert.ok(validateWorkbook({ filename: 'macro.xlsx', buffer: macro }).errors.some((message) => message.includes('VBA')));
const external = Buffer.concat([fixture, Buffer.from('xl/externalLinks/externalLink1.xml')]);
assert.ok(validateWorkbook({ filename: 'linked.xlsx', buffer: external }).errors.some((message) => message.includes('External')));
console.log('Upload service tests passed: valid storage, checksum, permissions, signature, extension, macro, and external-link rejection.');
