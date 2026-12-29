import test from 'node:test';
import assert from 'node:assert/strict';
import { Attempt } from '../js/attempt.js';
import { LEVELS } from '../js/puzzles.js';

const puzzle = LEVELS[2].puzzles.find(({ id }) => id === 'mate-back-rank');
const RIGHT = { from: 'd1', to: 'd8' };
const WRONG = { from: 'd1', to: 'd7' };

test('ניסיון: פתרון ראשון בלי עזרה שווה 3 כוכבים, והמהלך נשאר על הלוח', () => {
  const attempt = new Attempt(puzzle);
  attempt.play(RIGHT);
  assert.equal(attempt.solved, true);
  assert.equal(attempt.stars, 3);
  assert.deepEqual(attempt.message, { kind: 'solved', text: puzzle.why });
  assert.equal(attempt.game.pieceAt('d8').type, 'r');
  assert.equal(attempt.canHint, false);
});

test('ניסיון: טעות נשארת לרגע על הלוח, הכלי חוזר וההסבר נשאר', () => {
  const attempt = new Attempt(puzzle);
  attempt.play(WRONG);
  assert.equal(attempt.wrong, true);
  assert.equal(attempt.game.pieceAt('d7').type, 'r');
  attempt.takeBack();
  attempt.takeBack(); // פעם נוספת לא משנה כלום
  assert.equal(attempt.game.pieceAt('d1').type, 'r');
  assert.equal(attempt.message.kind, 'wrong');
  attempt.play(RIGHT);
  assert.equal(attempt.stars, 2);
});

test('ניסיון: קודם רמז במילים, אחר כך המהלך על הלוח, ואף פעם לא פחות מכוכב', () => {
  const attempt = new Attempt(puzzle);
  assert.equal(attempt.shownMove, null);
  attempt.hint();
  assert.deepEqual(attempt.message, { kind: 'hint', text: puzzle.hint });
  assert.equal(attempt.shownMove, null);
  assert.equal(attempt.stars, 2);
  attempt.hint();
  assert.deepEqual([attempt.shownMove.from, attempt.shownMove.to], ['d1', 'd8']);
  assert.equal(attempt.canHint, false);
  for (let i = 0; i < 3; i += 1) {
    attempt.play(WRONG);
    attempt.takeBack();
  }
  assert.equal(attempt.stars, 1);
});

test('ניסיון: רמז באמצע טעות קודם מחזיר את הכלי', () => {
  const attempt = new Attempt(puzzle);
  attempt.play(WRONG);
  attempt.hint();
  assert.equal(attempt.wrong, false);
  assert.equal(attempt.game.pieceAt('d1').type, 'r');
  assert.equal(attempt.stars, 1);
});

const TWO = LEVELS.flatMap(({ puzzles }) => puzzles).find(({ id }) => id === 'mate2-sacrifice');

test('שני מהלכים: היריב עונה, ואז נשאר לתת מט', () => {
  const attempt = new Attempt(TWO);
  attempt.reply(); // עוד אין על מה לענות
  attempt.play({ from: 'e2', to: 'e8' });
  assert.deepEqual([attempt.replying, attempt.solved, attempt.canHint], [true, false, false]);
  attempt.reply();
  assert.equal(attempt.replying, false);
  assert.deepEqual(attempt.game.lastMove, { from: 'd8', to: 'e8' });
  assert.match(attempt.message.text, /היריב שיחק: הצריח מ-.*d8.* עכשיו לתת מט/);
  attempt.play({ from: 'e1', to: 'e8' });
  assert.equal(attempt.solved, true);
  assert.equal(attempt.stars, 3);
  assert.equal(attempt.message.text, TWO.why);
});

test('שני מהלכים: טעות במהלך השני מחזירה רק אותו, והרמזים מתחילים מחדש', () => {
  const attempt = new Attempt(TWO);
  attempt.hint();
  attempt.play({ from: 'e2', to: 'e8' });
  attempt.reply();
  assert.equal(attempt.hinted, false);
  attempt.play({ from: 'h2', to: 'h3' });
  attempt.takeBack();
  assert.equal(attempt.game.pieceAt('e8').color, 'b');
  attempt.hint();
  assert.equal(attempt.message.text, TWO.finish);
  attempt.hint();
  assert.deepEqual([attempt.shownMove.from, attempt.shownMove.to], ['e1', 'e8']);
  attempt.play({ from: 'e1', to: 'e8' });
  assert.equal(attempt.stars, 1);
});

test('רמז שמסמן הכתרה לכלי שאינו מלכה אומר גם במה לבחור', () => {
  const puzzle = LEVELS.flatMap(({ puzzles }) => puzzles).find(({ id }) => id === 'best-promotion');
  const attempt = new Attempt(puzzle);
  attempt.hint();
  attempt.hint();
  assert.match(attempt.message.text, /בוחרים פרש/);
  assert.ok(attempt.message.text.length <= 100);
  attempt.play({ from: 'e7', to: 'e8', promotion: 'n' });
  assert.equal(attempt.solved, true);
});
