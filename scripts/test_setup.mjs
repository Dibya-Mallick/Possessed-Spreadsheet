import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const requiredPaths = [
  'apps/web/package.json',
  'apps/web/server.mjs',
  'services/api/requirements.txt',
  'services/api/README.md',
  'packages/workbook-ir/README.md',
  'packages/app-templates/README.md',
  'packages/shared-contracts/README.md'
];
for (const entry of requiredPaths) {
  if (!fs.existsSync(path.join(root, entry))) throw new Error(`Missing scaffold path: ${entry}`);
}
const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
for (const command of ['dev', 'format:check', 'lint', 'test']) {
  if (!packageJson.scripts[command]) throw new Error(`Missing npm script: ${command}`);
}
console.log(`Repository scaffold test passed for ${requiredPaths.length} paths.`);
