import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../js/game.js';
import { canUndo, undoTurn } from '../js/undo.js';
import { SQUARES } from '../js/board.js';

// כל מה שרואים מבחוץ: תור, כלים, מהלכים חוקיים ומצב המשחק
const snapshot = (game) => JSON.stringify([
  game.turn,
  game.status(),
  game.lastMove ?? null,
  SQUARES.map((s) => [game.pieceAt(s) ?? null, game.legalMoves(s)]),
]);

function play(game, moves) {
  for (const m of moves.split(' ')) {
    assert.equal(game.move(m.slice(0, 2), m.slice(2, 4), m[4]), true, m);
  }
}

// מבצע מהלך אחד, מבטל, ומוודא שהכול חזר בדיוק
function assertUndone(fen, move) {
  const game = new Game(fen);
  const before = snapshot(game);
  play(game, move);
  assert.notEqual(snapshot(game), before);
  assert.equal(game.undo(), true);
  assert.equal(snapshot(game), before, move);
}

test('אין מה לבטל בתחילת משחק', () => {
  const game = new Game();
  const before = snapshot(game);
  assert.equal(game.undo(), false);
  assert.equal(snapshot(game), before);
});

test('ביטול מהלך רגיל והכאה', () => {
  assertUndone(undefined, 'e2e4');
  assertUndone('4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1', 'e4d5');
});

test('ביטול הצרחה מחזיר גם את הצריח וגם את הזכות להצריח', () => {
  const fen = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';
  assertUndone(fen, 'e1g1');
  assertUndone(fen, 'e1c1');
  assertUndone(fen, 'e1e2');
});

test('ביטול הכאה דרך הילוכו מחזיר את הרגלי שהוכה', () => {
  assertUndone('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', 'e5d6');
});

test('ביטול הכתרה מחזיר רגלי', () => {
  assertUndone('7k/P7/8/8/8/8/8/K7 w - - 0 1', 'a7a8q');
});

test('ביטול אחרי מט מאפשר להמשיך לשחק', () => {
  const game = new Game();
  play(game, 'f2f3 e7e5 g2g4 d8h4');
  assert.equal(game.status().reason, 'checkmate');
  assert.equal(game.undo(), true);
  assert.equal(game.status().over, false);
  assert.equal(game.turn, 'b');
  play(game, 'd7d5');
});

test('חזרה משולשת נספרת נכון אחרי ביטול', () => {
  const game = new Game();
  play(game, 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1');
  for (let i = 0; i < 3; i++) {
    play(game, 'f6g8');
    assert.equal(game.status().reason, 'threefold');
    game.undo();
    assert.equal(game.status().over, false);
  }
});

test('ביטול כל המהלכים מחזיר לעמדת הפתיחה', () => {
  const game = new Game();
  const start = snapshot(game);
  play(game, 'e2e4 d7d5 e4d5 d8d5 b1c3 d5e5');
  while (game.undo());
  assert.equal(snapshot(game), start);
});

test('המהלך האחרון מתעדכן במהלך ובביטול', () => {
  const game = new Game();
  assert.equal(game.lastMove, undefined);
  play(game, 'e2e4 d7d5');
  assert.deepEqual(game.lastMove, { from: 'd7', to: 'd5' });
  assert.equal(game.move('e4', 'e6'), false); // מהלך שנדחה לא נרשם
  assert.deepEqual(game.lastMove, { from: 'd7', to: 'd5' });
  game.undo();
  assert.deepEqual(game.lastMove, { from: 'e2', to: 'e4' });
});

test('ביטול במשחק לשניים: מהלך אחד בכל לחיצה', () => {
  const game = new Game();
  assert.equal(canUndo(game, null), false);
  play(game, 'e2e4 e7e5');
  undoTurn(game, null);
  assert.equal(game.moveCount, 1);
  undoTurn(game, null);
  undoTurn(game, null); // אין מה לבטל, לא קורה כלום
  assert.equal(snapshot(game), snapshot(new Game()));
});

test('ביטול נגד המחשב: המהלך שלי והתשובה חוזרים יחד', () => {
  const game = new Game();
  play(game, 'e2e4 e7e5 g1f3 b8c6');
  undoTurn(game, 'w');
  assert.equal(game.moveCount, 2);
  assert.equal(game.turn, 'w');
});

test('ביטול נגד המחשב: כשהוא חושב חוזר רק המהלך שלי', () => {
  const game = new Game();
  play(game, 'e2e4 e7e5 g1f3');
  undoTurn(game, 'w');
  assert.equal(game.moveCount, 2);
  assert.equal(game.turn, 'w');
});

test('ביטול כשאני שחור: הפתיחה של המחשב נשארת', () => {
  const game = new Game();
  assert.equal(canUndo(game, 'b'), false);
  play(game, 'e2e4');
  assert.equal(canUndo(game, 'b'), false);
  play(game, 'e7e5 g1f3');
  undoTurn(game, 'b');
  assert.equal(game.moveCount, 1);
  assert.equal(game.turn, 'b');
  undoTurn(game, 'b');
  assert.equal(game.moveCount, 1);
});

test('ביטול אחרי מט, גם כשניצחתי וגם כשהפסדתי', () => {
  const mate = 'f2f3 e7e5 g2g4 d8h4'; // מט של השחור
  const won = new Game();
  play(won, mate);
  assert.equal(won.status().over, true);
  undoTurn(won, 'b');
  assert.deepEqual([won.moveCount, won.turn, won.status().over], [3, 'b', false]);
  const lost = new Game();
  play(lost, mate);
  undoTurn(lost, 'w');
  assert.deepEqual([lost.moveCount, lost.turn, lost.status().over], [2, 'w', false]);
});
