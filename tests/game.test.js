import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../js/game.js';

const FILES = 'abcdefgh';
const SQUARES = [...FILES].flatMap((f) => [1, 2, 3, 4, 5, 6, 7, 8].map((r) => f + r));

const targets = (game, from) => game.legalMoves(from).map((m) => m.to).sort();
const snapshot = (game) => JSON.stringify([game.turn, SQUARES.map((s) => game.pieceAt(s) ?? null)]);

// "e2e4 e7e5" => מבצע את המהלכים ומוודא שכולם חוקיים
function play(game, moves) {
  for (const m of moves.split(' ')) {
    assert.equal(game.move(m.slice(0, 2), m.slice(2, 4), m[4]), true, `המהלך ${m} אמור להיות חוקי`);
  }
  return game;
}

test('פתיחה: תור הלבן, 20 מהלכים אפשריים', () => {
  const game = new Game();
  assert.equal(game.turn, 'w');
  assert.equal(SQUARES.flatMap((s) => targets(game, s)).length, 20);
  assert.deepEqual(targets(game, 'e2'), ['e3', 'e4']);
  assert.deepEqual(targets(game, 'g1'), ['f3', 'h3']);
});

test('מהלך לא חוקי נדחה והלוח לא משתנה', () => {
  const game = new Game();
  const before = snapshot(game);
  for (const [from, to] of [
    ['e2', 'e5'], // רגלי שלוש משבצות
    ['a1', 'a3'], // צריח מעל רגלי
    ['e7', 'e5'], // לא תורו של השחור
    ['e4', 'e5'], // משבצת ריקה
    ['d1', 'd2'], // הכאת כלי של עצמי
  ]) {
    assert.equal(game.move(from, to), false, `${from}-${to}`);
  }
  assert.equal(snapshot(game), before);
});

test('כלי מרותק למלך לא יכול לזוז', () => {
  const game = new Game('4r1k1/8/8/8/8/8/4N3/4K3 w - - 0 1');
  assert.deepEqual(targets(game, 'e2'), []);
  assert.equal(game.move('e2', 'c3'), false);
});

test('בשח חייבים להגיב לשח', () => {
  const game = new Game('4r1k1/8/8/8/8/8/P7/4K3 w - - 0 1');
  assert.equal(game.status().check, true);
  assert.equal(game.move('a2', 'a3'), false);
  assert.equal(game.move('e1', 'd1'), true);
});

test('הצרחה קצרה: גם הצריח זז', () => {
  const game = play(new Game('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'), 'e1g1');
  assert.equal(game.pieceAt('g1').type, 'k');
  assert.equal(game.pieceAt('f1').type, 'r');
  assert.equal(game.pieceAt('h1'), undefined);
});

test('הצרחה ארוכה: גם הצריח זז', () => {
  const game = play(new Game('r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1'), 'e8c8');
  assert.equal(game.pieceAt('c8').type, 'k');
  assert.equal(game.pieceAt('d8').type, 'r');
  assert.equal(game.pieceAt('a8'), undefined);
});

test('הצרחה אסורה: בשח, דרך שח, אל שח, כשהדרך חסומה', () => {
  for (const [name, fen] of [
    ['בשח', '4r1k1/8/8/8/8/8/8/4K2R w K - 0 1'],
    ['דרך שח', '5rk1/8/8/8/8/8/8/4K2R w K - 0 1'],
    ['אל שח', '6rk/8/8/8/8/8/8/4K2R w K - 0 1'],
    ['חסומה', '6k1/8/8/8/8/8/8/4KB1R w K - 0 1'],
  ]) {
    assert.equal(new Game(fen).move('e1', 'g1'), false, name);
  }
});

test('הצרחה אסורה אחרי שהמלך זז וחזר', () => {
  const game = play(new Game('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'), 'e1e2 a8b8 e2e1 b8a8');
  assert.equal(game.move('e1', 'g1'), false);
});

test('הכאה דרך הילוכו: הרגלי שהוכה יורד מהלוח', () => {
  const game = play(new Game(), 'e2e4 a7a6 e4e5 d7d5');
  assert.deepEqual(game.legalMoves('e5').find((m) => m.to === 'd6'), {
    to: 'd6', capture: true, promotion: false,
  });
  play(game, 'e5d6');
  assert.equal(game.pieceAt('d5'), undefined);
  assert.equal(game.pieceAt('d6').color, 'w');
});

test('הכאה דרך הילוכו מותרת רק מיד', () => {
  const game = play(new Game(), 'e2e4 a7a6 e4e5 d7d5 h2h3 h7h6');
  assert.equal(game.move('e5', 'd6'), false);
});

test('הכתרה לכל אחד מארבעת הכלים', () => {
  for (const piece of ['q', 'r', 'b', 'n']) {
    const game = new Game('7k/P7/8/8/8/8/8/K7 w - - 0 1');
    assert.deepEqual(game.legalMoves('a7'), [{ to: 'a8', capture: false, promotion: true }]);
    assert.equal(game.move('a7', 'a8', piece), true);
    assert.deepEqual(game.pieceAt('a8'), { type: piece, color: 'w' });
  }
});

test('הכתרה בלי בחירת כלי, או למלך, נדחית', () => {
  const game = new Game('7k/P7/8/8/8/8/8/K7 w - - 0 1');
  assert.equal(game.move('a7', 'a8'), false);
  assert.equal(game.move('a7', 'a8', 'k'), false);
  assert.equal(game.pieceAt('a7').type, 'p');
});

test('מט: מט הסנדלר, הלבן מנצח ואין עוד מהלכים', () => {
  const game = play(new Game(), 'e2e4 e7e5 f1c4 b8c6 d1h5 g8f6 h5f7');
  assert.deepEqual(game.status(), { over: true, reason: 'checkmate', winner: 'w', check: true });
  assert.equal(game.move('a7', 'a6'), false);
});

test('מט: מט הטיפשים, השחור מנצח', () => {
  const game = play(new Game(), 'f2f3 e7e5 g2g4 d8h4');
  assert.equal(game.status().reason, 'checkmate');
  assert.equal(game.status().winner, 'b');
});

test('תיקו: פט', () => {
  const game = play(new Game('7k/8/6K1/8/8/8/8/5Q2 w - - 0 1'), 'f1f7');
  assert.deepEqual(game.status(), { over: true, reason: 'stalemate', winner: null, check: false });
});

test('תיקו: חזרה משולשת, רק בפעם השלישית, ואז המשחק נעצר', () => {
  const game = play(new Game(), 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1');
  assert.equal(game.status().over, false);
  play(game, 'f6g8');
  assert.equal(game.status().reason, 'threefold');
  assert.deepEqual(game.legalMoves('e2'), []);
  assert.equal(game.move('e2', 'e4'), false);
});

test('תיקו: 50 מהלכים לכל צד, ואז המשחק נעצר', () => {
  const game = new Game('7k/8/8/8/8/8/8/K6R w - - 98 80');
  play(game, 'a1b1');
  assert.equal(game.status().over, false);
  play(game, 'h8g8');
  assert.equal(game.status().reason, 'fifty');
  assert.equal(game.move('h1', 'h2'), false);
});

test('הכאה או מהלך רגלי מאפסים את ספירת 50 המהלכים', () => {
  const game = play(new Game('7k/8/8/8/8/8/P7/K6R w - - 99 80'), 'a2a3');
  assert.equal(game.status().over, false);
});

test('מט במהלך ה-50 הוא ניצחון ולא תיקו', () => {
  const game = play(new Game('7k/8/6K1/8/8/8/8/R7 w - - 99 80'), 'a1a8');
  assert.equal(game.status().reason, 'checkmate');
});

test('תיקו: חוסר בכלים', () => {
  for (const [name, fen] of [
    ['מלך מול מלך', '7k/8/8/8/8/8/8/K7 w - - 0 1'],
    ['מלך ורץ מול מלך', '7k/8/8/8/8/8/8/KB6 w - - 0 1'],
    ['מלך ופרש מול מלך', '7k/8/8/8/8/8/8/KN6 w - - 0 1'],
  ]) {
    assert.equal(new Game(fen).status().reason, 'insufficient', name);
  }
  assert.equal(new Game('7k/8/8/8/8/8/P7/K7 w - - 0 1').status().over, false, 'רגלי מספיק');
  assert.equal(new Game('7k/8/8/8/8/8/8/KR6 w - - 0 1').status().over, false, 'צריח מספיק');
});

test('עמדת מבחן מוכרת (Kiwipete): בדיוק 48 מהלכים חוקיים', () => {
  const game = new Game('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1');
  assert.equal(SQUARES.flatMap((s) => targets(game, s)).length, 48);
});
