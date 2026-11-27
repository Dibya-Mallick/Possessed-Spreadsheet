import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

export const XLSX_SIGNATURE = Buffer.from([0x50, 0x4b, 0x03, 0x04]);
export const DEFAULT_MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const DEFAULT_MAX_ZIP_ENTRIES = 2000;

function hasSignature(buffer) {
  return buffer.subarray(0, XLSX_SIGNATURE.length).equals(XLSX_SIGNATURE);
}

function zipEntryNames(buffer) {
  const text = buffer.toString('latin1');
  return [...text.matchAll(/[\x00-\x20]((?:xl|docProps|_rels)\/[A-Za-z0-9_./-]+\.xml|xl\/vbaProject\.bin|xl\/externalLinks\/[^\x00\"']+)/g)]
    .map((match) => match[1]);
}

export function validateWorkbook({ filename, buffer, maxBytes = DEFAULT_MAX_UPLOAD_BYTES, maxZipEntries = DEFAULT_MAX_ZIP_ENTRIES }) {
  const errors = [];
  const safeName = path.basename(filename || '');
  const extension = path.extname(safeName).toLowerCase();

  if (!safeName || !['.xlsx'].includes(extension)) errors.push('Only .xlsx workbooks are accepted.');
  if (extension === '.xlsm' || extension === '.xltm') errors.push('Macro-enabled workbooks are not accepted.');
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) errors.push('The uploaded file is empty or unreadable.');
  else {
    if (buffer.length > maxBytes) errors.push(`The workbook exceeds the ${maxBytes}-byte upload limit.`);
    if (!hasSignature(buffer)) errors.push('The file does not have a valid XLSX ZIP signature.');
    const entries = zipEntryNames(buffer);
    if (entries.length > maxZipEntries) errors.push(`The workbook exceeds the ${maxZipEntries}-entry complexity limit.`);
    const lower = buffer.toString('latin1').toLowerCase();
    if (lower.includes('xl/vbaproject.bin') || lower.includes('vba project')) errors.push('VBA and embedded macros are not accepted.');
    if (lower.includes('xl/externallinks/') || lower.includes('externalbook')) errors.push('External workbook links are not accepted.');
    if (!lower.includes('xl/workbook.xml')) errors.push('The ZIP does not contain a workbook definition.');
  }

  return { valid: errors.length === 0, errors, filename: safeName };
}

export async function storeWorkbook({ filename, buffer, storageRoot = process.env.UPLOAD_DIR || path.resolve('storage/uploads') }) {
  const validation = validateWorkbook({ filename, buffer });
  if (!validation.valid) {
    const error = new Error('Workbook upload rejected.');
    error.code = 'INVALID_WORKBOOK';
    error.details = validation.errors;
    throw error;
  }

  await fs.mkdir(storageRoot, { recursive: true });
  const id = crypto.randomUUID();
  const checksum = crypto.createHash('sha256').update(buffer).digest('hex');
  const storageKey = `${id}.xlsx`;
  const absolutePath = path.resolve(storageRoot, storageKey);
  const resolvedRoot = path.resolve(storageRoot);
  if (!absolutePath.startsWith(`${resolvedRoot}${path.sep}`)) throw new Error('Unsafe storage path.');
  await fs.writeFile(absolutePath, buffer, { flag: 'wx', mode: 0o600 });
  return { id, filename: validation.filename, checksum, size: buffer.length, storageKey, absolutePath };
}
