const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'fixtures', 'inventory-demo.xlsx');
fs.mkdirSync(path.dirname(output), { recursive: true });

function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function colName(n) {
  let result = '';
  while (n > 0) {
    const remainder = (n - 1) % 26;
    result = String.fromCharCode(65 + remainder) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result;
}

function cell(ref, value, type = 'str', formula = null) {
  if (formula) {
    return `<c r="${ref}"><f>${esc(formula)}</f><v>${esc(value ?? '')}</v></c>`;
  }
  if (type === 'number') return `<c r="${ref}"><v>${value}</v></c>`;
  return `<c r="${ref}" t="inlineStr"><is><t>${esc(value ?? '')}</t></is></c>`;
}

function sheetXml(rows, validations = '') {
  const body = rows.map((row, rowIndex) => {
    const cells = row.map((value, colIndex) => {
      const ref = `${colName(colIndex + 1)}${rowIndex + 1}`;
      if (value && typeof value === 'object' && value.formula) {
        return cell(ref, value.cached, value.type || 'number', value.formula);
      }
      return cell(ref, value, typeof value === 'number' ? 'number' : 'str');
    }).join('');
    return `<row r="${rowIndex + 1}">${cells}</row>`;
  }).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <dimension ref="A1:${colName(Math.max(...rows.map(r => r.length)))}${rows.length}"/>
  <sheetData>${body}</sheetData>${validations}
</worksheet>`;
}

const products = [
  ['SKU', 'Product Name', 'Category', 'Unit Price', 'Reorder Level', 'Opening Stock'],
  ['P-100', 'Pumpkin Spice Syrup', 'Beverage', 12.5, 10, 40],
  ['P-200', 'Midnight Coffee Beans', 'Beverage', 18, 8, 25],
  ['P-300', 'Copper Mug', 'Equipment', 22, 5, 12],
];

const transactions = [
  ['Transaction ID', 'Date', 'SKU', 'Type', 'Quantity', 'Unit Price', 'Line Total'],
  ['T-001', '2026-10-01', 'P-100', 'IN', 20, 12.5, { formula: 'E2*F2', cached: 250 }],
  ['T-002', '2026-10-02', 'P-100', 'OUT', 15, 12.5, { formula: 'E3*F3', cached: 187.5 }],
  ['T-003', '2026-10-03', 'P-200', 'OUT', 5, 18, { formula: 'E4*F4', cached: 90 }],
  ['T-004', '2026-10-04', 'P-300', 'IN', 3, 22, { formula: 'E5*F5', cached: 66 }],
];

const summary = [
  ['SKU', 'Opening Stock', 'Stock In', 'Stock Out', 'Stock Balance', 'Reorder Level', 'Low Stock?', 'Average Unit Price'],
  ['P-100', 40, { formula: 'SUMIF(Transactions!C2:C5,A2,Transactions!E2:E5)', cached: 20 }, { formula: 'SUMIF(Transactions!C2:C5,A2,Transactions!E2:E5)-20', cached: 15 }, { formula: 'B2+C2-D2', cached: 45 }, 10, { formula: 'IF(E2<=F2,"YES","NO")', cached: 'NO', type: 'str' }, { formula: 'AVERAGE(Transactions!F2:F3)', cached: 12.5 }],
  ['P-200', 25, { formula: 'SUMIF(Transactions!C2:C5,A3,Transactions!E2:E5)', cached: 0 }, { formula: 'SUMIF(Transactions!C2:C5,A3,Transactions!E2:E5)', cached: 5 }, { formula: 'B3+C3-D3', cached: 20 }, 8, { formula: 'IF(E3<=F3,"YES","NO")', cached: 'NO', type: 'str' }, { formula: 'AVERAGE(Transactions!F4:F4)', cached: 18 }],
  ['P-300', 12, { formula: 'SUMIF(Transactions!C2:C5,A4,Transactions!E2:E5)', cached: 3 }, { formula: 'SUMIF(Transactions!C2:C5,A4,Transactions!E2:E5)', cached: 0 }, { formula: 'B4+C4-D4', cached: 15 }, 5, { formula: 'IF(E4<=F4,"YES","NO")', cached: 'NO', type: 'str' }, { formula: 'ROUND(AVERAGE(Transactions!F5:F5),2)', cached: 22 }],
];

const validations = '<dataValidations count="1"><dataValidation type="list" allowBlank="0" sqref="D2:D100"><formula1>"IN,OUT"</formula1></dataValidation></dataValidations>';

const files = {
  '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet3.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
  '_rels/.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
  'xl/workbook.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Products" sheetId="1" r:id="rId1"/><sheet name="Transactions" sheetId="2" r:id="rId2"/><sheet name="Summary" sheetId="3" r:id="rId3"/></sheets></workbook>`,
  'xl/_rels/workbook.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet3.xml"/></Relationships>`,
  'xl/worksheets/sheet1.xml': sheetXml(products),
  'xl/worksheets/sheet2.xml': sheetXml(transactions, validations),
  'xl/worksheets/sheet3.xml': sheetXml(summary),
};

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

const chunks = [];
const central = [];
let offset = 0;
for (const [name, text] of Object.entries(files)) {
  const nameBuffer = Buffer.from(name);
  const data = Buffer.from(text);
  const crc = crc32(data);
  const local = Buffer.alloc(30 + nameBuffer.length);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4); local.writeUInt16LE(0, 6); local.writeUInt16LE(0, 8);
  local.writeUInt16LE(0, 10); local.writeUInt16LE(0, 12); local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(data.length, 18); local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(nameBuffer.length, 26); local.writeUInt16LE(0, 28);
  nameBuffer.copy(local, 30);
  chunks.push(local, data);
  const entry = Buffer.alloc(46 + nameBuffer.length);
  entry.writeUInt32LE(0x02014b50, 0); entry.writeUInt16LE(20, 4); entry.writeUInt16LE(20, 6);
  entry.writeUInt16LE(0, 8); entry.writeUInt16LE(0, 10); entry.writeUInt16LE(0, 12); entry.writeUInt16LE(0, 14);
  entry.writeUInt32LE(crc, 16); entry.writeUInt32LE(data.length, 20); entry.writeUInt32LE(data.length, 24);
  entry.writeUInt16LE(nameBuffer.length, 28); entry.writeUInt16LE(0, 30); entry.writeUInt16LE(0, 32);
  entry.writeUInt16LE(0, 34); entry.writeUInt16LE(0, 36); entry.writeUInt32LE(0, 38); entry.writeUInt32LE(offset, 42);
  nameBuffer.copy(entry, 46); central.push(entry); offset += local.length + data.length;
}
const centralDirectory = Buffer.concat(central);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(0, 4); end.writeUInt16LE(0, 6);
end.writeUInt16LE(central.length ? central.length / central[0].length : 0, 8);
end.writeUInt16LE(Object.keys(files).length, 8); end.writeUInt16LE(Object.keys(files).length, 10);
end.writeUInt32LE(centralDirectory.length, 12); end.writeUInt32LE(offset, 16); end.writeUInt16LE(0, 20);
fs.writeFileSync(output, Buffer.concat([...chunks, centralDirectory, end]));
console.log(`Created ${output}`);
