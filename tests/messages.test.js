import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../js/game.js';
import { hintText, statusText } from '../js/messages.js';

// כל הודעה נבדקת מעמדה אמיתית, ולא מסטטוס שהומצא לבדיקה
const cases = [
  ['פתיחה', undefined, '', 'תור הלבן'],
  ['תור השחור', undefined, 'e2e4', 'תור השחור'],
  ['שח', '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8', 'שח! תור השחור'],
  ['מט, הלבן ניצח', '7k/8/6K1/8/8/8/8/R7 w - - 0 1', 'a1a8', 'מט! הלבן ניצח'],
  ['מט, השחור ניצח', undefined, 'f2f3 e7e5 g2g4 d8h4', 'מט! השחור ניצח'],
  ['פט לשחור', '7k/8/6K1/8/8/8/8/5Q2 w - - 0 1', 'f1f7', 'תיקו: פט, לשחור אין מהלך חוקי'],
  ['פט ללבן', '5q2/8/8/8/8/6k1/8/7K b - - 0 1', 'f8f2', 'תיקו: פט, ללבן אין מהלך חוקי'],
  ['חוסר בכלים', '7k/8/8/8/8/8/1r6/K7 w - - 0 1', 'a1b2', 'תיקו: אין מספיק כלים לתת מט'],
  ['חזרה משולשת', undefined, 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8', 'תיקו: אותה עמדה חזרה 3 פעמים'],
  ['50 מהלכים', '7k/8/8/8/8/8/8/K6R w - - 99 80', 'a1b1', 'תיקו: 50 מהלכים בלי הכאה או רגלי'],
];

for (const [name, fen, moves, expected] of cases) {
  test(`הודעה: ${name}`, () => {
    const game = new Game(fen);
    for (const m of moves.split(' ').filter(Boolean)) {
      assert.equal(game.move(m.slice(0, 2), m.slice(2, 4)), true, m);
    }
    assert.equal(statusText(game.status(), game.turn), expected);
  });
}

const NAMES = { w: 'דנה', b: 'Tom' };
const named = [
  ['תור', undefined, 'e2e4', 'תור \u2068Tom\u2069 (שחור)'],
  ['מט', undefined, 'f2f3 e7e5 g2g4 d8h4', 'מט! הניצחון של \u2068Tom\u2069 (שחור)'],
  ['פט', '5q2/8/8/8/8/6k1/8/7K b - - 0 1', 'f8f2', 'תיקו: פט, \u2068דנה\u2069 בלי מהלך חוקי'],
];

for (const [name, fen, moves, expected] of named) {
  test(`הודעה עם שמות: ${name}`, () => {
    const game = new Game(fen);
    for (const m of moves.split(' ')) game.move(m.slice(0, 2), m.slice(2, 4));
    assert.equal(statusText(game.status(), game.turn, NAMES), expected);
  });
}

test('הודעה: שם רק לשחקן אחד', () => {
  const game = new Game();
  assert.equal(statusText(game.status(), game.turn, { w: '', b: 'Tom' }), 'תור הלבן');
});

test('הודעה: המחשב חושב, גם כשהוא בשח, אבל לא אחרי הסוף', () => {
  const names = { w: '', b: 'המחשב' };
  const game = new Game('4k3/8/8/8/8/8/8/R3K3 w - - 0 1');
  game.move('a1', 'b1');
  assert.equal(statusText(game.status(), 'b', names, true), 'המחשב חושב...');
  game.undo();
  game.move('a1', 'a8');
  assert.equal(statusText(game.status(), 'b', names, true), 'שח! המחשב חושב...');
  const over = new Game('R6k/8/6K1/8/8/8/8/8 b - - 0 1');
  assert.equal(statusText(over.status(), 'b', names, true), 'מט! הלבן ניצח');
});

test('רמז: מהלך רגיל, הצרחה והכתרה', () => {
  const text = (hint, type) => hintText(hint, type).replace(/[\u2068\u2069]/g, '');
  assert.equal(text({ from: 'g1', to: 'f3' }, 'n'), 'רמז: הפרש מ-g1 ל-f3');
  assert.equal(text({ from: 'e1', to: 'g1' }, 'k'), 'רמז: הצרחה, המלך ל-g1');
  assert.equal(text({ from: 'e8', to: 'c8' }, 'k'), 'רמז: הצרחה, המלך ל-c8');
  assert.equal(text({ from: 'e1', to: 'f1' }, 'k'), 'רמז: המלך מ-e1 ל-f1');
  assert.equal(text({ from: 'a7', to: 'a8', promotion: 'q' }, 'p'), 'רמז: הרגלי מ-a7 ל-a8, ולהפוך למלכה');
  assert.equal(text('thinking'), 'מחפש רמז...');
  assert.equal(text('failed'), 'לא נמצא רמז, אפשר לנסות שוב');
});
