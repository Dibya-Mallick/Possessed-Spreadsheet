import zlib from 'node:zlib';

const SUPPORTED_FUNCTIONS = new Set(['SUM', 'AVERAGE', 'MIN', 'MAX', 'COUNT', 'COUNTA', 'IF', 'AND', 'OR', 'SUMIF', 'COUNTIF']);

function xmlDecode(value) {
  return value.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

function attrs(tag) {
  return Object.fromEntries([...tag.matchAll(/([\w:]+)="([^"]*)"/g)].map((match) => [match[1], xmlDecode(match[2])]));
}

function unzip(buffer) {
  const files = new Map();
  let offset = 0;
  while (offset + 30 <= buffer.length && buffer.readUInt32LE(offset) === 0x04034b50) {
    const method = buffer.readUInt16LE(offset + 8);
    const compressedSize = buffer.readUInt32LE(offset + 18);
    const filenameLength = buffer.readUInt16LE(offset + 26);
    const extraLength = buffer.readUInt16LE(offset + 28);
    const filename = buffer.subarray(offset + 30, offset + 30 + filenameLength).toString('utf8');
    const start = offset + 30 + filenameLength + extraLength;
    const compressed = buffer.subarray(start, start + compressedSize);
    const content = method === 0 ? compressed : method === 8 ? zlib.inflateRawSync(compressed) : null;
    if (!content) throw new Error(`Unsupported ZIP compression method ${method} in ${filename}`);
    files.set(filename, content.toString('utf8'));
    offset = start + compressedSize;
  }
  return files;
}

function parseWorksheet(xml, sheetName) {
  const dimensions = xml.match(/<dimension[^>]*ref="([^"]+)"/i)?.[1] || null;
  const rows = [...xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/gi)];
  const formulas = [];
  for (const row of rows) {
    for (const match of row[1].matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/gi)) {
      const cellAttrs = attrs(match[1]);
      const formula = match[2].match(/<f>([\s\S]*?)<\/f>/i)?.[1];
      if (formula !== undefined) formulas.push({ sheet: sheetName, cell: cellAttrs.r, formula: xmlDecode(formula), source: `${sheetName}!${cellAttrs.r}` });
    }
  }
  const firstRow = rows[0]?.[1] || '';
  const headers = [...firstRow.matchAll(/<c\b([^>]*)>[\s\S]*?<t>([\s\S]*?)<\/t>[\s\S]*?<\/c>/gi)].map((match) => ({ cell: attrs(match[1]).r, value: xmlDecode(match[2]) }));
  const validationMatches = [...xml.matchAll(/<dataValidation\b([^>]*)>([\s\S]*?)<\/dataValidation>/gi)];
  const validations = validationMatches.map((match) => ({ ...attrs(match[1]), formula: match[2].match(/<formula1>([\s\S]*?)<\/formula1>/i)?.[1] || null }));
  const warnings = [];
  for (const formula of formulas) {
    if (formula.formula.includes('#REF!')) warnings.push({ type: 'broken_reference', source: formula.source, detail: formula.formula });
    const functions = [...formula.formula.matchAll(/\b([A-Z][A-Z0-9_]*)\s*\(/gi)].map((match) => match[1].toUpperCase());
    for (const functionName of functions) if (!SUPPORTED_FUNCTIONS.has(functionName)) warnings.push({ type: 'unsupported_formula', source: formula.source, detail: functionName });
  }
  if (xml.includes('<mergeCells')) warnings.push({ type: 'merged_cells', detail: 'Merged cells require review.' });
  if (xml.includes('<externalLinks')) warnings.push({ type: 'external_links', detail: 'External workbook links require review.' });
  return {
    name: sheetName,
    visibility: /<sheet\b[^>]*state="hidden"/i.test(xml) ? 'hidden' : 'visible',
    dimensions,
    row_count: rows.length,
    candidate_table: headers.length > 0 ? { header_row: 1, columns: headers } : null,
    formula_count: formulas.length,
    formulas,
    validations,
    merged_cell_count: Number(xml.match(/<mergeCell\b/g)?.length || 0),
    warnings
  };
}

export function inspectWorkbook(buffer, { filename = 'workbook.xlsx', maxSheets = 100 } = {}) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) throw new Error('Workbook buffer is empty.');
  const files = unzip(buffer);
  const workbookXml = files.get('xl/workbook.xml');
  const relsXml = files.get('xl/_rels/workbook.xml.rels');
  if (!workbookXml || !relsXml) throw new Error('Workbook package is missing workbook metadata.');
  const relationships = Object.fromEntries([...relsXml.matchAll(/<Relationship\b([^>]*)\/>/gi)].map((match) => { const a = attrs(match[1]); return [a.Id, a.Target]; }));
  const sheets = [...workbookXml.matchAll(/<sheet\b([^>]*)\/>/gi)].slice(0, maxSheets).map((match, index) => {
    const a = attrs(match[1]);
    const target = relationships[a['r:id']] || `worksheets/sheet${index + 1}.xml`;
    const normalizedTarget = target.startsWith('/') ? target.slice(1) : `xl/${target.replace(/^xl\//, '')}`;
    const xml = files.get(normalizedTarget);
    return xml ? parseWorksheet(xml, a.name) : { name: a.name, visibility: a.state === 'hidden' ? 'hidden' : 'visible', missing_worksheet: true, warnings: [{ type: 'missing_worksheet', detail: normalizedTarget }] };
  });
  const workbookText = workbookXml.toLowerCase();
  const workbookWarnings = [];
  if (files.has('xl/vbaProject.bin')) workbookWarnings.push({ type: 'macros', detail: 'VBA project detected.' });
  if ([...files.keys()].some((name) => name.startsWith('xl/externalLinks/'))) workbookWarnings.push({ type: 'external_links', detail: 'External workbook links detected.' });
  if (workbookText.includes('#ref!')) workbookWarnings.push({ type: 'broken_reference', detail: 'Broken reference text detected in workbook metadata.' });
  return {
    filename,
    package: { format: 'xlsx', byte_size: buffer.length, file_count: files.size },
    sheet_count: sheets.length,
    sheets,
    workbook_warnings: workbookWarnings,
    feature_summary: {
      total_formulas: sheets.reduce((sum, sheet) => sum + (sheet.formula_count || 0), 0),
      total_validations: sheets.reduce((sum, sheet) => sum + (sheet.validations?.length || 0), 0),
      total_warnings: workbookWarnings.length + sheets.reduce((sum, sheet) => sum + (sheet.warnings?.length || 0), 0),
      has_hidden_sheets: sheets.some((sheet) => sheet.visibility === 'hidden'),
      has_external_links: workbookWarnings.some((warning) => warning.type === 'external_links'),
      has_macros: workbookWarnings.some((warning) => warning.type === 'macros')
    }
  };
}
