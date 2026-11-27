import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const files = [
  'apps/web/server.mjs',
  'scripts/create_inventory_demo_xlsx.js',
  'scripts/check_format.mjs',
  'scripts/lint_setup.mjs',
  'scripts/test_setup.mjs'
];
for (const file of files) {
  if (!fs.existsSync(path.join(root, file))) throw new Error(`Missing JavaScript file: ${file}`);
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}
console.log(`JavaScript syntax lint passed for ${files.length} files.`);
