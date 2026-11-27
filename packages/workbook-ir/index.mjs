import crypto from 'node:crypto';

export const WORKBOOK_IR_SCHEMA_VERSION = '1.0.0';

function inferColumnType(header) {
  const value = String(header).toLowerCase();
  if (/(date|time)/.test(value)) return 'date';
  if (/(quantity|count|stock|level|price|total|amount)/.test(value)) return 'number';
  if (/(id|sku|code)/.test(value)) return 'identifier';
  return 'string';
}

function parseCellReference(token, defaultSheet) {
  const cleaned = token.replace(/\$/g, '');
  const separator = cleaned.lastIndexOf('!');
  if (separator === -1) return { sheet: defaultSheet, cell: cleaned };
  return { sheet: cleaned.slice(0, separator).replace(/^'|'$/g, ''), cell: cleaned.slice(separator + 1) };
}

function extractReferences(formula, defaultSheet) {
  const tokens = formula.match(/(?:(?:'[^']+'|[A-Za-z_][A-Za-z0-9_ ]*)!)?\$?[A-Z]{1,3}\$?\d+(?::(?:(?:'[^']+'|[A-Za-z_][A-Za-z0-9_ ]*)!)?\$?[A-Z]{1,3}\$?\d+)?/g) || [];
  return [...new Set(tokens)].map((token) => {
    const range = token.split(':');
    return { reference: token, start: parseCellReference(range[0], defaultSheet), end: range[1] ? parseCellReference(range[1], defaultSheet) : null };
  });
}

function ensure(condition, message) {
  if (!condition) throw new Error(`Invalid workbook IR: ${message}`);
}

export function validateWorkbookIR(ir) {
  ensure(ir && ir.schema_version === WORKBOOK_IR_SCHEMA_VERSION, 'unsupported schema version');
  ensure(typeof ir.workbook.id === 'string' && ir.workbook.id.length > 0, 'workbook.id is required');
  ensure(Array.isArray(ir.workbook.sheets), 'workbook.sheets must be an array');
  ensure(Array.isArray(ir.formulas) && Array.isArray(ir.dependency_edges), 'formula collections are required');
  ensure(Array.isArray(ir.validation_rules) && Array.isArray(ir.unsupported_features), 'feature collections are required');
  for (const sheet of ir.workbook.sheets) {
    ensure(typeof sheet.name === 'string', 'sheet.name is required');
    ensure(Array.isArray(sheet.tables), `sheet.tables is required for ${sheet.name}`);
  }
  return true;
}

export function createWorkbookIR(inspection, buffer, { workbookId = null } = {}) {
  const fileHash = crypto.createHash('sha256').update(buffer).digest('hex');
  const id = workbookId || `wb_${fileHash.slice(0, 16)}`;
  const formulas = inspection.sheets.flatMap((sheet) => (sheet.formulas || []).map((formula) => ({
    id: `${sheet.name}!${formula.cell}`,
    sheet: sheet.name,
    cell: formula.cell,
    formula: formula.formula,
    expression: { type: 'formula', source: formula.formula },
    references: extractReferences(formula.formula, sheet.name)
  })));
  const dependencyEdges = formulas.flatMap((formula) => formula.references.map((reference) => ({
    source: { sheet: formula.sheet, cell: formula.cell },
    target: reference.start,
    reference: reference.reference
  })));
  const sheets = inspection.sheets.map((sheet) => ({
    name: sheet.name,
    visibility: sheet.visibility || 'visible',
    dimensions: sheet.dimensions,
    tables: sheet.candidate_table ? [{
      id: `${sheet.name}!table1`,
      source_range: sheet.dimensions,
      header_row: sheet.candidate_table.header_row,
      columns: sheet.candidate_table.columns.map((column) => ({
        name: column.value,
        source_cell: column.cell,
        inferred_type: inferColumnType(column.value),
        nullable: true,
        unique: false
      })),
      row_count: Math.max(0, (sheet.row_count || 1) - 1)
    }] : [],
    merged_cell_count: sheet.merged_cell_count || 0
  }));
  const candidateEntities = sheets.flatMap((sheet) => sheet.tables.map((table) => ({
    id: `entity_${sheet.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    name: sheet.name,
    source_table: table.id,
    evidence: [{ type: 'candidate_table', source: `${sheet.name}!${table.source_range}` }]
  })));
  const validationRules = inspection.sheets.flatMap((sheet) => (sheet.validations || []).map((validation, index) => ({
    id: `${sheet.name}!validation${index + 1}`,
    sheet: sheet.name,
    range: validation.sqref || null,
    type: validation.type || null,
    formula: validation.formula
  })));
  const unsupportedFeatures = [
    ...inspection.workbook_warnings.map((warning) => ({ id: `workbook:${warning.type}`, feature: warning.type, severity: 'high', source: 'workbook', detail: warning.detail })),
    ...inspection.sheets.flatMap((sheet) => (sheet.warnings || []).map((warning, index) => ({ id: `${sheet.name}:${warning.type}:${index + 1}`, feature: warning.type, severity: 'medium', source: warning.source || sheet.name, detail: warning.detail })))
  ];
  const ir = {
    schema_version: WORKBOOK_IR_SCHEMA_VERSION,
    workbook: { id, filename: inspection.filename, file_hash: fileHash, byte_size: inspection.package.byte_size, sheets },
    formulas,
    dependency_edges: dependencyEdges,
    validation_rules: validationRules,
    candidate_entities: candidateEntities,
    candidate_relationships: [],
    unsupported_features: unsupportedFeatures,
    inspection_summary: inspection.feature_summary
  };
  validateWorkbookIR(ir);
  return ir;
}
