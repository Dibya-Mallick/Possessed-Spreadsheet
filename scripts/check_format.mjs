import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const requiredFiles = ['package.json', '.gitignore', '.env.example', '.editorconfig'];
for (const file of requiredFiles) {
  if (!fs.existsSync(path.join(root, file))) throw new Error(`Missing required file: ${file}`);
}
console.log(`Format preflight passed for ${requiredFiles.length} repository files.`);
