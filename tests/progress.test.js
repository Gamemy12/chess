import test from 'node:test';
import assert from 'node:assert/strict';
import { createProgress, examPuzzles } from '../js/progress.js';
import { LEVELS } from '../js/puzzles.js';

// שמירה מדומה. device הוא מה שכתוב בטלפון
function fakeStorage(stars = {}, passed = []) {
  const storage = {
    device: { stars, passed },
    loadProgress: () => structuredClone(storage.device),
    saveProgress: (next) => { storage.device = structuredClone(next); return true; },
  };
  return storage;
}
const solve = (progress, level, count, stars = 3) => {
  for (const puzzle of LEVELS[level].puzzles.slice(0, count)) progress.record(puzzle, stars);
};

test('התקדמות: בהתחלה רק הרמה הראשונה פתוחה', () => {
  const progress = createProgress(fakeStorage());
  assert.deepEqual(LEVELS.map((_, i) => progress.isOpen(i)), [true, ...LEVELS.slice(1).map(() => false)]);
  assert.equal(progress.resumeAt(0), 0);
});

test('התקדמות: אחרי פתיחה מחדש ממשיכים מאותה חידה', () => {
  const storage = fakeStorage();
  solve(createProgress(storage), 0, 5);
  const progress = createProgress(storage);
  assert.equal(progress.resumeAt(0), 5);
  assert.equal(progress.solved(0), 5);
  assert.equal(progress.stars(0), 15);
  assert.equal(progress.isOpen(1), false);
});

test('התקדמות: רמה נפתחת רק אחרי כל 8 החידות', () => {
  const progress = createProgress(fakeStorage());
  solve(progress, 0, 7);
  assert.equal(progress.isOpen(1), false);
  solve(progress, 0, 8, 1);
  assert.equal(progress.isDone(0), true);
  assert.equal(progress.isOpen(1), true);
  assert.equal(progress.isOpen(2), false);
});

test('התקדמות: תוצאה חלשה לא מוחקת חזקה, וחזרה על רמה מתחילה במה שאפשר לשפר', () => {
  const progress = createProgress(fakeStorage());
  solve(progress, 0, 8);
  assert.equal(progress.resumeAt(0), 0); // הכול מושלם, אז מההתחלה
  progress.record(LEVELS[0].puzzles[2], 1);
  assert.equal(progress.stars(0), 24);
  const other = createProgress(fakeStorage(Object.fromEntries(
    LEVELS[0].puzzles.map(({ id }, i) => [id, i === 3 ? 2 : 3]),
  )));
  assert.equal(other.resumeAt(0), 3);
});

test('התקדמות: שתי לשוניות לא מוחקות זו לזו', () => {
  const storage = fakeStorage();
  const [first, second] = [createProgress(storage), createProgress(storage)];
  first.record(LEVELS[0].puzzles[0], 3);
  second.record(LEVELS[0].puzzles[1], 2);
  second.record(LEVELS[0].puzzles[0], 1);
  first.record(LEVELS[0].puzzles[1], 1);
  assert.deepEqual(storage.device.stars, { rook: 3, bishop: 2 });
});

test('מבחן דילוג: פותח את הרמה הבאה, בלי למחוק או לסיים את הרמה', () => {
  const storage = fakeStorage();
  const progress = createProgress(storage);
  solve(progress, 0, 2);
  assert.equal(progress.canSkip(0), true);
  progress.pass(0);
  const reopened = createProgress(storage);
  assert.deepEqual(LEVELS.map((_, i) => reopened.isOpen(i)), LEVELS.map((_, i) => i < 2));
  assert.equal(reopened.isDone(0), false);
  assert.equal(reopened.resumeAt(0), 2);
  assert.equal(reopened.canSkip(0), false);
  assert.equal(reopened.canSkip(LEVELS.length - 1), false); // אין אחריה רמה לפתוח
});

test('מבחן דילוג: תמיד 3 חידות שונות מהרמה', () => {
  for (const random of [() => 0, () => 0.999, Math.random]) {
    const chosen = examPuzzles(1, random);
    assert.equal(new Set(chosen).size, 3);
    assert.ok(chosen.every((puzzle) => LEVELS[1].puzzles.includes(puzzle)));
  }
});
