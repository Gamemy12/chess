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
