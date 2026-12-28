import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../js/game.js';
import { tap } from '../js/tap.js';

const NOTHING = { selected: null, move: null };

test('נגיעה בכלי שתורו בוחרת אותו', () => {
  assert.deepEqual(tap(new Game(), null, 'e2'), { selected: 'e2', move: null });
});

test('נגיעה בכלי של היריב או במשבצת ריקה לא בוחרת כלום', () => {
  assert.deepEqual(tap(new Game(), null, 'e7'), NOTHING);
  assert.deepEqual(tap(new Game(), null, 'e4'), NOTHING);
});

test('נגיעה ביעד חוקי מבצעת מהלך', () => {
  assert.deepEqual(tap(new Game(), 'e2', 'e4'), {
    selected: null, move: { from: 'e2', to: 'e4', promotion: false, capture: false },
  });
});

test('נגיעה ביעד לא חוקי מבטלת את הבחירה בלי מהלך', () => {
  assert.deepEqual(tap(new Game(), 'e2', 'e5'), NOTHING);
  assert.deepEqual(tap(new Game(), 'e2', 'e7'), NOTHING);
});

test('נגיעה בכלי אחר שלי מחליפה בחירה, ונגיעה חוזרת מבטלת', () => {
  assert.deepEqual(tap(new Game(), 'e2', 'g1'), { selected: 'g1', move: null });
  assert.deepEqual(tap(new Game(), 'e2', 'e2'), NOTHING);
});

test('מהלך הכתרה מסומן ככזה', () => {
  const game = new Game('7k/P7/8/8/8/8/8/K7 w - - 0 1');
  assert.equal(tap(game, 'a7', 'a8').move.promotion, true);
});

test('אחרי סוף המשחק אי אפשר לבחור כלי', () => {
  const game = new Game('R6k/8/6K1/8/8/8/8/8 b - - 0 1'); // מט
  assert.equal(game.status().over, true);
  assert.deepEqual(tap(game, null, 'h8'), NOTHING);
});
