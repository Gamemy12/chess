import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { SQUARES, isDark, squareOrder } from '../js/board.js';

test('סדר המשבצות: a8 ראשונה, a1 בתחילת השורה התחתונה, h1 אחרונה', () => {
  assert.equal(new Set(SQUARES).size, 64);
  assert.equal(SQUARES[0], 'a8');
  assert.equal(SQUARES[56], 'a1');
  assert.equal(SQUARES[63], 'h1');
});

test('צבעי המשבצות: a1 כהה, h1 בהירה, 32 מכל צבע', () => {
  assert.equal(isDark('a1'), true);
  assert.equal(isDark('h1'), false);
  assert.equal(isDark('d1'), false); // המלכה הלבנה עומדת על משבצת בהירה
  assert.equal(SQUARES.filter(isDark).length, 32);
});

test('יש ציור לכל 12 הכלים', () => {
  for (const color of 'wb') {
    for (const type of 'kqrbnp') {
      assert.ok(existsSync(new URL(`../pieces/${color}${type}.webp`, import.meta.url)), color + type);
    }
  }
});

test('לוח מסובב: השחור למטה, h8 בפינה השמאלית התחתונה', () => {
  assert.equal(squareOrder(false), SQUARES);
  const flipped = squareOrder(true);
  assert.equal(flipped[0], 'h1');
  assert.equal(flipped[56], 'h8');
  assert.equal(flipped[63], 'a8');
  assert.equal(SQUARES[0], 'a8'); // הסדר המקורי לא השתנה
});
