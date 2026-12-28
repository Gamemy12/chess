import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../vendor/chess.js';
import { LEVELS, chooseMove, evaluate } from '../js/engine.js';

// מספרים "אקראיים" קבועים, כדי שכל הרצה תיתן אותה תוצאה
function seeded(seed) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

const names = Object.keys(LEVELS);
const text = ({ from, to, promotion = '' }) => from + to + promotion;

test('ניקוד: עמדת הפתיחה שווה, ויתרון תלוי במי שתורו', () => {
  assert.equal(evaluate(new Chess()), 0);
  assert.ok(evaluate(new Chess('4k3/8/8/8/8/8/8/Q3K3 w - - 0 1')) > 800);
  assert.ok(evaluate(new Chess('4k3/8/8/8/8/8/8/Q3K3 b - - 0 1')) < -800);
});

const MATES = [
  ['לבן, צריח', '7k/8/6K1/8/8/8/8/R7 w - - 0 1'],
  ['לבן, מלכה', 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4'],
  ['לבן, הכתרה', '7k/P5pp/8/8/8/8/8/K7 w - - 0 1'],
  ['לבן, פרש', '6rk/6pp/8/6N1/8/8/8/K7 w - - 0 1'],
  ['שחור, מלכה', 'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq g3 0 2'],
  ['שחור, צריח', '4r1k1/8/8/8/8/8/5PPP/6K1 b - - 0 1'],
];
for (const level of names) {
  test(`${level}: מוצא מט במהלך אחד`, () => {
    for (const [name, fen] of MATES) {
      for (const seed of [1, 2, 3]) {
        const chess = new Chess(fen);
        chess.move(chooseMove(chess, level, seeded(seed)));
        assert.equal(chess.isCheckmate(), true, name);
      }
    }
  });
}

test('קשה: מוצא מט בשני מהלכים', () => {
  const chess = new Chess('6k1/5ppp/8/8/8/8/R7/1R5K w - - 0 1'); // שני צריחים בשורה האחרונה
  chess.move(chooseMove(chess, 'hard', seeded(1)));
  if (!chess.isCheckmate()) {
    chess.move(chess.moves()[0]);
    chess.move(chooseMove(chess, 'hard', seeded(1)));
  }
  assert.equal(chess.isCheckmate(), true);
});

test('בינוני וקשה: לא מקריבים מלכה תמורת רגלי מוגן', () => {
  const fen = '4k3/8/2p5/3p4/8/8/8/3QK3 w - - 0 1';
  for (const level of ['medium', 'hard']) {
    assert.notEqual(text(chooseMove(new Chess(fen), level, seeded(1))), 'd1d5', level);
  }
});

test('בינוני וקשה: מכים כלי שאינו מוגן', () => {
  const fen = '4k3/8/8/3q4/8/8/8/3RK3 w - - 0 1';
  for (const level of ['medium', 'hard']) {
    assert.equal(text(chooseMove(new Chess(fen), level, seeded(1))), 'd1d5', level);
  }
});

test('מי שמנצח לא נותן פט', () => {
  // מלכה ל-f7 היא פט
  for (const level of names) {
    for (const seed of [1, 2, 3, 4, 5]) {
      const chess = new Chess('7k/8/6K1/8/8/8/8/5Q2 w - - 0 1');
      chess.move(chooseMove(chess, level, seeded(seed)));
      assert.equal(chess.isStalemate(), false, level);
    }
  }
});

test('קל: לא משחק תמיד אותו מהלך', () => {
  const moves = [1, 2, 3, 4, 5, 6, 7, 8].map((s) => text(chooseMove(new Chess(), 'easy', seeded(s))));
  assert.ok(new Set(moves).size > 2);
});

test('אחרי סוף המשחק אין מהלך', () => {
  assert.equal(chooseMove(new Chess('R6k/8/6K1/8/8/8/8/8 b - - 0 1'), 'hard'), null);
});

// chess.move זורקת שגיאה על מהלך לא חוקי, ולכן מספיק לשחק עם המהלכים שנבחרו
for (const [white, black, plies] of [['easy', 'medium', 60], ['medium', 'easy', 60], ['hard', 'easy', 12]]) {
  test(`${white} נגד ${black}: רק מהלכים חוקיים, והלוח חוזר למצבו אחרי החשיבה`, () => {
    const chess = new Chess();
    const random = seeded(7);
    for (let i = 0; i < plies && !chess.isGameOver(); i++) {
      const before = chess.fen() + chess.history();
      const move = chooseMove(chess, chess.turn() === 'w' ? white : black, random);
      assert.equal(chess.fen() + chess.history(), before);
      chess.move(move);
    }
  });
}

const BUSY = 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1';

test('נגמר הזמן: תמיד יש מהלך חוקי, והלוח חוזר למצבו', () => {
  // עוצרים בנקודות שונות: מיד, ואחרי מספר הולך וגדל של בדיקות
  for (const checks of [0, 1, 2, 10, 50, 200, 1000]) {
    const chess = new Chess(BUSY);
    let count = 0;
    const move = chooseMove(chess, 'hard', seeded(1), () => count++ >= checks);
    assert.equal(chess.fen(), BUSY, `אחרי ${checks} בדיקות`);
    chess.move(move); // זורקת שגיאה אם אינו חוקי
  }
});

test('נגמר הזמן: מט במהלך אחד נמצא גם בלי זמן', () => {
  const chess = new Chess(MATES[0][1]);
  chess.move(chooseMove(chess, 'hard', seeded(1), () => true));
  assert.equal(chess.isCheckmate(), true);
});

test('נגמר הזמן: החשיבה נעצרת קרוב למגבלה', () => {
  const start = performance.now();
  chooseMove(new Chess(BUSY), 'hard', seeded(1), () => performance.now() - start > 100);
  assert.ok(performance.now() - start < 400);
});
