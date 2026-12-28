// מחשב את מספר הגרסה מתוכן הקבצים ש-sw.js שומר: כל שינוי בקובץ משנה את המספר.
// npm run version כותב אותו ל-sw.js. כך הטלפונים יודעים שיש גרסה חדשה.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const swPath = join(root, 'sw.js');

export function savedFiles(sw = readFileSync(swPath, 'utf8')) {
  const list = sw.match(/const FILES = \[(.*?)\];/s)[1];
  return [...list.matchAll(/'([^']+)'/g)].map((m) => m[1]);
}

export function currentVersion() {
  const hash = createHash('sha256');
  for (const file of savedFiles()) {
    hash.update(file);
    hash.update(readFileSync(join(root, file === './' ? 'index.html' : file)));
  }
  return hash.digest('hex').slice(0, 10);
}

if (process.argv[1] === import.meta.filename) {
  const version = currentVersion();
  const sw = readFileSync(swPath, 'utf8');
  writeFileSync(swPath, sw.replace(/const VERSION = '.*?';/, `const VERSION = '${version}';`));
  console.log(`הגרסה ב-sw.js: ${version}`);
}
