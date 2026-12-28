// בודק שהאתר מוכן לפרסום: כל קובץ שמישהו מפנה אליו קיים, ובדיוק באותן אותיות.
// ב-GitHub Pages האתר יושב בתת-תיקייה, ולכן כתובות שמתחילות ב-/ נשברות שם.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, normalize } from 'node:path';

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
