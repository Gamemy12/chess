// בודק שהאתר מוכן לפרסום: כל קובץ שמישהו מפנה אליו קיים, ובדיוק באותן אותיות.
// ב-GitHub Pages האתר יושב בתת-תיקייה, ולכן כתובות שמתחילות ב-/ נשברות שם.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, normalize } from 'node:path';
import { currentVersion, savedFiles } from '../tools/version.js';

const root = join(import.meta.dirname, '..');
const read = (file) => readFileSync(join(root, file), 'utf8');
const exists = (file) => {
  const parts = normalize(file).split('/');
  return parts.every((part, i) => readdirSync(join(root, ...parts.slice(0, i))).includes(part));
};
const html = read('index.html');
const SITE = 'https://gamemy12.github.io/chess/';

test('אתר: כל הקבצים ש-index.html מפנה אליהם קיימים, בכתובות יחסיות', () => {
  const links = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(links.length > 5);
  for (const link of links) {
    assert.doesNotMatch(link, /^(\/|https?:)/, link);
    assert.ok(exists(link), link);
  }
});

test('אתר: כתובות השיתוף מלאות, והתמונה קיימת', () => {
  const content = (name) => html.match(new RegExp(`property="${name}" content="([^"]+)"`))?.[1];
  assert.equal(content('og:url'), SITE);
  assert.ok(content('og:image').startsWith(SITE));
  assert.ok(exists(content('og:image').slice(SITE.length)));
});

test('אתר: כל import מצביע על קובץ קיים, וכל תמונות הכלים קיימות', () => {
  for (const file of readdirSync(join(root, 'js'))) {
    for (const [, target] of read(`js/${file}`).matchAll(/from '([^']+)'/g)) {
      assert.match(target, /^\.\.?\//, `${file}: ${target}`);
      assert.ok(exists(join('js', target)), `${file}: ${target}`);
    }
  }
  for (const color of 'wb') for (const type of 'kqrbnp') assert.ok(exists(`pieces/${color}${type}.webp`));
});

test('אפליקציה: ב-manifest יש כל מה שצריך להתקנה, והאייקונים בגודל שכתוב', () => {
  assert.match(html, /<link rel="manifest" href="manifest\.webmanifest">/);
  const app = JSON.parse(read('manifest.webmanifest'));
  assert.ok(app.name && app.short_name);
  assert.equal(app.display, 'standalone');
  // כתובות יחסיות, כי האתר יושב בתת-תיקייה
  for (const key of ['start_url', 'scope']) assert.equal(app[key], './');
  for (const { src, sizes } of app.icons) {
    assert.ok(exists(src), src);
    const png = readFileSync(join(root, src));
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, sizes, src);
  }
  const regular = app.icons.filter((icon) => !icon.purpose).map((icon) => icon.sizes);
  assert.deepEqual(regular, ['192x192', '512x512']); // שני הגדלים ש-Chrome דורש
});

test('בלי אינטרנט: כל קובץ שהמשחק צריך נמצא ברשימה של sw.js', () => {
  const dir = (name) => readdirSync(join(root, name)).map((file) => `${name}/${file}`);
  // לא נשמרים: תמונות שרק מערכת הטלפון או וואטסאפ מבקשים
  const skipped = ['apple-touch-icon.png', 'icon-512.png', 'icon-maskable.png', 'share.jpg'];
  const needed = [
    './', 'manifest.webmanifest', 'vendor/chess.js',
    ...dir('css'), ...dir('js'), ...dir('pieces'),
    ...dir('images').filter((file) => !skipped.includes(file.slice('images/'.length))),
  ];
  assert.deepEqual(savedFiles().toSorted(), needed.toSorted());
});

test('בלי אינטרנט: מספר הגרסה ב-sw.js מתאים לקבצים', () => {
  const version = read('sw.js').match(/const VERSION = '(.*?)';/)[1];
  assert.equal(version, currentVersion(), 'המשחק השתנה. צריך להריץ: npm run version');
});
