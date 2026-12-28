import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../js/game.js';
import { statusText } from '../js/messages.js';
import { canUndo, undoTurn } from '../js/undo.js';

for (const [loser, winner] of [['w', 'b'], ['b', 'w']]) {
  test(`נגמר הזמן ל-${loser}: היריב מנצח ואי אפשר להמשיך`, () => {
    const game = new Game();
    game.move('e2', 'e4');
    if (loser === 'w') game.move('e7', 'e5');
    game.endOnTime(loser);
    assert.deepEqual(game.status(), { over: true, reason: 'time', winner, check: false });
    for (const from of ['d2', 'g1', 'd7', 'g8']) assert.deepEqual(game.legalMoves(from), []);
    assert.equal(game.move('d2', 'd4'), false);
    assert.equal(game.move('d7', 'd5'), false);
  });
}

test('נגמר הזמן: מול מלך בודד זה תיקו, מול מלך ורגלי הפסד', () => {
  const alone = new Game('4k3/8/8/8/8/8/8/R3K3 w - - 0 1');
  alone.endOnTime('w');
  assert.equal(alone.status().reason, 'timeDraw');
  assert.equal(alone.status().winner, null);

  const other = new Game('4k3/8/8/8/8/8/8/R3K3 b - - 0 1'); // דווקא למלך הבודד נגמר הזמן
  other.endOnTime('b');
  assert.equal(other.status().winner, 'w');

  const pawn = new Game('4k3/4p3/8/8/8/8/8/R3K3 w - - 0 1');
  pawn.endOnTime('w');
  assert.equal(pawn.status().winner, 'b');
});

test('נגמר הזמן אחרי מט: המט נשאר, גם אחרי ביטול', () => {
  const game = new Game();
  for (const m of ['f2f3', 'e7e5', 'g2g4', 'd8h4']) game.move(m.slice(0, 2), m.slice(2));
  game.endOnTime('b');
  assert.equal(game.status().reason, 'checkmate');
  undoTurn(game, null);
  assert.equal(game.status().over, false);
});

test('נגמר הזמן: אין ביטול מהלך', () => {
  for (const human of [null, 'w', 'b']) {
    const game = new Game();
    for (const m of ['e2e4', 'e7e5', 'g1f3', 'b8c6']) game.move(m.slice(0, 2), m.slice(2));
    assert.equal(canUndo(game, human), true);
    game.endOnTime('w');
    assert.equal(canUndo(game, human), false);
    undoTurn(game, human);
    assert.equal(game.moveCount, 4);
  }
});

test('נגמר הזמן: הודעות', () => {
  const game = new Game();
  game.endOnTime('w');
  assert.equal(statusText(game.status(), 'w'), 'נגמר הזמן! השחור ניצח');
  assert.equal(
    statusText(game.status(), 'w', { w: 'דנה', b: 'המחשב' }),
    'נגמר הזמן! הניצחון של \u2068המחשב\u2069 (שחור)',
  );
  const draw = new Game('4k3/8/8/8/8/8/8/R3K3 w - - 0 1');
  draw.endOnTime('w');
  assert.equal(statusText(draw.status(), 'w'), 'תיקו: נגמר הזמן מול מלך בודד');
});
