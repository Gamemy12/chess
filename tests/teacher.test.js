import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../vendor/chess.js';
import { compareMoves } from '../js/engine.js';
import { badFact, explain, goodFacts, nudge, review, sentence } from '../js/teacher.js';

const parse = (uci) => ({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
const clean = (text) => text.replace(/[\u2068\u2069]/g, '');
const kinds = (fen, move) => goodFacts(new Chess(fen), parse(move)).map((fact) => fact.kind);
const judge = (fen, move) => {
  const chess = new Chess(fen);
  const result = review(chess, parse(move), compareMoves(chess, parse(move), () => 0.5));
  assert.equal(chess.fen(), new Chess(fen).fen()); // הלוח חוזר למצבו
  return { ...result, text: clean(result.text) };
};
const START = undefined;

// [שם, עמדה, מהלך, העובדה שחייבת להופיע]
const GOOD = [
  ['מט', '7k/8/6K1/8/8/8/8/R7 w - - 0 1', 'a1a8', 'mate'],
  ['הכתרה', '8/P6k/8/8/8/8/8/K7 w - - 0 1', 'a7a8q', 'promotion'],
  ['הכאה בלי תגובה', '4k3/8/8/3r4/8/8/8/3RK3 w - - 0 1', 'd1d5', 'winsFree'],
  ['הכאה משתלמת', '4k3/8/4p3/3r4/8/2N5/8/4K3 w - - 0 1', 'c3d5', 'wins'],
  ['החלפה שווה', '4k3/8/4p3/3n4/8/2N5/8/4K3 w - - 0 1', 'c3d5', 'trade'],
  ['יציאה משח', '4k3/8/8/8/8/8/8/r3K3 w - - 0 1', 'e1e2', 'escapesCheck'],
  ['הצלת כלי', '4k3/8/8/4p3/3N4/8/8/4K3 w - - 0 1', 'd4f3', 'saves'],
  ['איום על כלי', '4k3/7p/8/8/r7/8/1P6/4K3 w - - 0 1', 'b2b3', 'threatens'],
  ['מזלג', '6k1/8/8/2r1r3/8/8/1P1P4/1K6 w - - 0 1', 'd2d4', 'fork'],
  ['איום במט', '7k/8/5K2/8/8/8/8/R7 w - - 0 1', 'f6g6', 'threatensMate'],
  ['שח', '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8', 'check'],
  ['הצרחה', 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'e1g1', 'castles'],
  ['פיתוח', START, 'g1f3', 'develops'],
  ['שליטה במרכז', START, 'b1c3', 'guardsCenter'],
  ['רגלי במרכז', START, 'e2e4', 'takesCenter'],
  ['פתיחת דרך', START, 'e2e3', 'opens'],
  ['רגלי מתקדם', '7k/8/P7/8/8/8/8/K7 w - - 0 40', 'a6a7', 'advances'],
  ['מלך למרכז', '7k/7p/8/8/8/8/P7/K7 w - - 0 40', 'a1b2', 'kingToCenter'],
];
for (const [name, fen, move, kind] of GOOD) {
  test(`מורה, מהלך טוב: ${name}`, () => {
    assert.ok(kinds(fen, move).includes(kind), kinds(fen, move).join());
  });
}

test('מורה: שח שתוקף באותו זמן את המלכה', () => {
  const chess = new Chess('4k3/8/8/1N1q4/8/8/8/4K3 w - - 0 1');
  const fact = goodFacts(chess, parse('b5c7')).find(({ kind }) => kind === 'checkAndAttack');
  assert.deepEqual(fact, { kind: 'checkAndAttack', type: 'q', square: 'd5' });
});

test('מורה: כלי מרותק לא נחשב כמגן', () => {
  // הרגלי ב-e7 מרותק למלך, ולכן הפרש ב-d6 בטוח
  assert.ok(kinds('4k3/4p3/3r4/8/4N3/8/4R3/4K3 w - - 0 1', 'e4d6').includes('winsFree'));
  // בלי הריתוק אפשר להכות בחזרה
  assert.ok(!kinds('4k3/4p3/3r4/8/4N3/8/8/4K3 w - - 0 1', 'e4d6').includes('winsFree'));
});

test('מורה: לא משבחים פיתוח או איום של כלי שאפשר לקחת', () => {
  const facts = kinds('rnbqkbnr/pppppp1p/8/6p1/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 2', 'g1h3');
  assert.ok(facts.includes('develops'));
  const bad = kinds('rnbqkbnr/ppppp1pp/8/8/5p2/8/PPPPPPPP/RNBQKBNR w KQkq - 0 2', 'b1c3');
  assert.ok(bad.includes('develops'));
  const taken = kinds('rnbqkbnr/pppp1ppp/8/8/4p3/8/PPPPPPPP/RNBQKBNR w KQkq - 0 2', 'g1f3');
  assert.ok(!taken.includes('develops'));
});

test('מורה: רמז קטן לא מגלה את המשבצת', () => {
  const chess = new Chess();
  assert.equal(clean(nudge(chess, parse('g1f3'))), 'כדאי לחפש מהלך עם הפרש.');
  const castling = new Chess('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  assert.equal(nudge(castling, parse('e1g1')), 'כדאי לחשוב איך לשמור על המלך.');
});

test('מורה: הסבר למהלך מומלץ, לכל היותר שתי סיבות', () => {
  assert.equal(
    clean(explain(new Chess(), parse('g1f3'))),
    'הפרש מ-g1 ל-f3. הפרש יוצא מהשורה הראשונה ונכנס למשחק. מכאן הפרש שולט על משבצות במרכז.',
  );
  assert.match(clean(explain(new Chess(), parse('a2a3'))), /אין לו סיבה אחת בולטת/);
});

test('משוב: מהלך פתיחה רגיל אינו טעות', () => {
  for (const move of ['e2e4', 'd2d4', 'g1f3']) assert.notEqual(judge(START, move).rating, 'mistake');
});

test('משוב: החמצת מט', () => {
  const { rating, text } = judge('7k/8/6K1/8/8/8/8/R7 w - - 0 1', 'a1b1');
  assert.equal(rating, 'mistake');
  assert.match(text, /^היה כאן מט במהלך אחד\. עדיף היה: הצריח מ-a1 ל-a8/);
});

test('משוב: מהלך שמאפשר ליריב מט', () => {
  const { rating, text } = judge('rnbqkbnr/pppp1ppp/8/4p3/8/5P2/PPPPP1PP/RNBQKBNR w KQkq - 0 2', 'g2g4');
  assert.equal(rating, 'mistake');
  assert.match(text, /^עכשיו היריב יכול לתת מט: המלכה ל-h4\./);
});

test('משוב: כלי שנכנס לסכנה, כלי שנשאר בה, והכאה שהוחמצה', () => {
  const into = judge('4k3/8/4p3/8/8/8/3Q4/4K3 w - - 0 1', 'd2d5');
  assert.equal(into.rating, 'mistake');
  assert.match(into.text, /^היריב יכול לקחת את המלכה ב-d5 ולהרוויח/);
  const left = judge('4k3/p7/8/4p3/3Q4/8/P7/4K3 w - - 0 1', 'a2a3');
  assert.match(left.text, /^המלכה ב-d4 הייתה בסכנה, והיריב עדיין יכול לקחת אותה/);
  const missed = judge('4k3/8/8/3q4/8/8/P7/3RK3 w - - 0 1', 'a2a3');
  assert.equal(missed.rating, 'mistake');
});

test('משוב: פט במקום ניצחון', () => {
  const { rating, text } = judge('7k/8/6K1/8/8/8/8/5Q2 w - - 0 1', 'f1f7');
  assert.equal(rating, 'mistake');
  assert.match(text, /מט|תיקו/);
});

test('משוב: חזרה משולשת היא טעות למי שמוביל, ולא למי שמפסיד', () => {
  const repeat = (moves, last) => {
    const chess = new Chess('k7/8/8/8/8/8/8/K2Q4 w - - 0 1');
    for (const move of moves.split(' ')) chess.move(parse(move));
    return review(chess, parse(last), compareMoves(chess, parse(last), () => 0.5));
  };
  const losing = repeat('d1d2 a8b8 d2d1 b8a8 d1d2 a8b8 d2d1', 'b8a8');
  assert.notEqual(losing.rating, 'mistake');
  const winning = repeat('d1d2 a8b8 d2d3 b8a8 d3d2 a8b8 d2d3 b8a8', 'd3d2');
  assert.equal(winning.rating, 'mistake');
  assert.match(winning.text, /^המהלך הזה מסיים את המשחק בתיקו/);
});

test('משוב: הסבר חלקי שמסביר רק מעט מההפסד לא מוצג', () => {
  // הרגלי ב-d4 בסכנה, אבל ההפסד גדול בהרבה מרגלי
  const chess = new Chess('4k3/8/8/4p3/3P4/8/8/4K3 w - - 0 1');
  const best = parse('d4e5');
  const reply = null;
  assert.equal(badFact(chess, parse('e1e2'), { best, loss: 900, reply }), null);
  assert.equal(badFact(chess, parse('e1e2'), { best, loss: 150, reply }).kind, 'leftInDanger');
});

test('השוואה: המהלך הטוב ביותר מפסיד 0, וההשוואה לא משנה את המשחק', () => {
  const chess = new Chess();
  chess.move('e4');
  const pgn = chess.pgn();
  const { best } = compareMoves(chess, parse('a7a6'), () => 0.5);
  assert.equal(compareMoves(chess, best, () => 0.5).loss, 0);
  assert.equal(chess.pgn(), pgn);
});

test('השוואה: משתמשת במהלך הטוב שכבר נמצא, ולא מחפשת שוב', () => {
  const best = parse('g1f3');
  assert.equal(compareMoves(new Chess(), parse('a2a3'), () => 0.5, undefined, best).best, best);
});

test('השוואה: נעצרת בזמן, ועדיין מזהה טעות גסה', () => {
  const chess = new Chess('4k3/8/4p3/8/8/8/3Q4/4K3 w - - 0 1');
  const { loss, reply } = compareMoves(chess, parse('d2d5'), () => 0.5, () => true);
  assert.ok(loss > 500, String(loss));
  assert.equal(reply.to, 'd5');
});

test('מורה: לכל עובדה יש משפט, בלי מילים חסרות', () => {
  let state = 7;
  const random = () => { state = (state * 48271) % 2147483647; return state / 2147483647; };
  for (let game = 0; game < 4; game++) {
    const chess = new Chess();
    while (!chess.isGameOver() && chess.moveNumber() < 30) {
      const moves = chess.moves({ verbose: true });
      const move = moves[Math.floor(random() * moves.length)];
      for (const fact of goodFacts(chess, move)) assert.doesNotMatch(sentence(fact), /undefined|null/);
      chess.move(move);
    }
  }
});
