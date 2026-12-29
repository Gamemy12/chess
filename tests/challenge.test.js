import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess, validateFen } from '../vendor/chess.js';
import { answer, bestReply, pinned, solutions, winsPiece } from '../js/challenge.js';
import { LEVELS } from '../js/puzzles.js';
import { targets } from '../js/teacher.js';

const all = LEVELS.flatMap(({ puzzles }) => puzzles);
const move = (text) => ({ from: text.slice(0, 2), to: text.slice(2, 4), promotion: text[4] });
const reply = (id, text) => answer(all.find((puzzle) => puzzle.id === id), move(text));

// הפתרונות של כל חידה. שינוי כאן צריך להיות מכוון
const SOLUTIONS = {
  rook: 'd1d6',
  bishop: 'b2e5',
  queen: 'd1h5',
  knight: 'f3e5',
  pawn: 'e4d5',
  king: 'g1f2',
  castling: 'e1g1',
  promotion: 'a7a8q',
  'free-rook': 'f3b7',
  'free-bishop': 'd4h4',
  'free-by-knight': 'd5f4',
  'free-black': 'e8e1',
  'save-knight': 'd4b3 d4b5 d4c2 d4c6 d4e2 d4f3 d4f5',
  'save-queen': 'd2b4',
  'save-bishop': 'b2b3 c4a2 c4a6 c4b3 c4b5 c4d3 c4d5 c4e2 c4f1',
  'save-rook': 'a8a1 a8a2 a8a3 a8a4 a8a5 a8a6 a8a7 a8b8 a8c8 a8d8 a8e8 a8f8 d7d5',
  'check-rook': 'd1d8',
  'check-safe': 'd1b3 d1d5',
  'mate-back-rank': 'd1d8',
  'mate-two-rooks': 'b1b8',
  'mate-queen-bishop': 'd3h7',
  'mate-smothered': 'g5f7',
  'mate-fools': 'd8h4',
  'mate-scholars': 'h5f7',
  'pin-bishop': 'f1b5',
  'pin-rook': 'a1e1',
  'pin-queen': 'd1b3 d1d5',
  'pinned-guard-rook': 'e1e5',
  'pinned-guard-knight': 'f3g5',
  'attack-pinned-knight': 'd4d5',
  'attack-pinned-black': 'e7e5',
  'save-pinned': 'd2d3 f2f3',
  'fork-knight': 'b5c7',
  'fork-pawn': 'd4d5',
  'fork-queen': 'e1e4',
  'fork-bishop': 'f1c4',
  'fork-rook': 'e1e5',
  'check-fork-knight': 'f5e7',
  'check-fork-queen': 'd1a4',
  'check-fork-rook': 'e8e1',
  'mate2-sacrifice': 'e2e8',
  'mate2-king-rook': 'c6c7',
  'mate2-smothered': 'c4g8',
  'mate2-boden': 'f3c6',
  'mate2-ladder': 'b4b2',
  'mate2-anastasia': 'd5e7',
  'mate2-king-queen': 'd4d3',
  'mate2-quiet': 'd2h6',
  'best-mate': 'e1e8',
  'best-queen-check': 'd1a4',
  'best-pawn': 'd5d4',
  'best-knight': 'd5c7',
  'best-pin': 'd1e1 f1e1',
  'best-promotion': 'e7e8n',
  'best-sacrifice': 'h5h7',
  'best-opera': 'b3b8',
};

test('חידות: 7 רמות, 8 חידות בכל רמה, וכל מזהה מופיע פעם אחת', () => {
  assert.deepEqual(LEVELS.map(({ puzzles }) => puzzles.length), [8, 8, 8, 8, 8, 8, 8]);
  assert.deepEqual(all.map(({ id }) => id).sort(), Object.keys(SOLUTIONS).sort());
});

for (const puzzle of all) {
  test(`חידה ${puzzle.id}: עמדה חוקית, טקסטים, ובדיוק הפתרונות הצפויים`, () => {
    assert.ok(validateFen(puzzle.fen).ok);
    for (const text of [puzzle.task, puzzle.hint, puzzle.why, puzzle.finish ?? 'אין']) assert.ok(text && text.length <= 100, text);
    assert.equal(puzzle.fen.includes(' b '), puzzle.task.includes('השחור משחק'));
    const found = solutions(puzzle).map(({ from, to, promotion = '' }) => from + to + promotion);
    assert.equal(found.sort().join(' '), SOLUTIONS[puzzle.id]);
  });
}

test('תשובה נכונה מקבלת את ההסבר של החידה', () => {
  assert.deepEqual(reply('mate-back-rank', 'd1d8').solved, true);
  assert.match(reply('mate-back-rank', 'd1d8').text, /מט בשורה האחרונה/);
});

test('טעות מקבלת סיבה שמתאימה למהלך', () => {
  const cases = [
    ['mate-back-rank', 'h2h3', /לא נותן שח/],
    ['mate-two-rooks', 'a7a8', /לברוח ל-.*h7/],
    ['mate-scholars', 'h5e5', /לחסום/],
    ['check-safe', 'd1d8', /לקחת את המלכה ב-.*d8/],
    ['free-rook', 'e1e5', /לקחת את הצריח ב-.*e5/],
    ['free-by-knight', 'd5c7', /כלי יקר יותר/],
    ['save-knight', 'h2h3', /לקחת את הפרש ב-.*d4/],
    ['promotion', 'a7a8n', /עדיף מלכה/],
    ['castling', 'e1f1', /הצרחה/],
    ['best-mate', 'd2d5', /יש כאן מהלך חזק יותר/],
    ['best-opera', 'b3a4', /יש כאן מהלך חזק יותר/],
    ['best-sacrifice', 'e7g8', /יכול לקחת את הפרש/],
    ['mate2-sacrifice', 'e2e7', /היריב יכול לענות: .* אחרי זה אין מט/],
    ['pin-bishop', 'f1e2', /הפרש עדיין לא מרותק/],
    ['pin-queen', 'd1g4', /הצריח עדיין לא מרותק/],
    ['attack-pinned-black', 'c7c5', /יכול לברוח/],
    ['attack-pinned-knight', 'h2h3', /אף רגלי/],
    ['fork-knight', 'h3h4', /לא תוקף שני כלים/],
    ['check-fork-rook', 'e8b8', /תוקף את הרץ, אבל/],
    ['check-fork-queen', 'd1e2', /לצאת ממנו/],
  ];
  for (const [id, text, expected] of cases) {
    const result = reply(id, text);
    assert.equal(result.solved, false, id);
    assert.match(result.text, expected);
  }
});

test('הסברים: הדוגמה של כל רמה מדגימה באמת את מה שכתוב', () => {
  const goals = [{ kind: 'capture', square: 'a6' }, { kind: 'takeFree' }, { kind: 'mate' }, { kind: 'pin', square: 'e6' },
    { kind: 'fork', squares: ['b6', 'e7'] }, { kind: 'mateIn2' }, { kind: 'mate' }];
  LEVELS.forEach(({ intro }, i) => {
    assert.ok(validateFen(intro.fen).ok);
    assert.ok(intro.text.length <= 170, intro.text);
    assert.equal(answer({ fen: intro.fen, goal: goals[i] }, intro.move).solved, true);
  });
});

test('ריתוק: רק כלי שמסתיר את המלך מתוקף נחשב מרותק', () => {
  const at = (fen) => pinned(new Chess(fen));
  assert.deepEqual(at('4k3/8/2n5/1B6/8/8/8/6K1 b - - 0 1'), ['c6']);
  assert.deepEqual(at('4k3/3p4/2n5/1B6/8/8/8/6K1 b - - 0 1'), []); // שני כלים בדרך
  assert.deepEqual(at('4k3/8/2n5/1N6/8/8/8/6K1 b - - 0 1'), []); // פרש לא מרתק
  // בחידות הריתוק שום כלי לא מרותק לפני המהלך, ובחידות השומר והתקיפה כבר יש כלי מרותק
  const rival = (fen) => fen.replace(/ [wb] /, (turn) => (turn === ' w ' ? ' b ' : ' w '));
  for (const { id, fen } of LEVELS[3].puzzles) {
    assert.equal(at(id === 'save-pinned' ? fen : rival(fen)).length > 0, !id.startsWith('pin-'), id);
  }
});

test('מזלג: מהלך אחר שבאמת מרוויח כלי לא נפסל כטעות', () => {
  for (const puzzle of LEVELS[4].puzzles) {
    const right = solutions(puzzle).map(({ from, to }) => from + to);
    const chess = new Chess(puzzle.fen);
    for (const { from, to, promotion } of chess.moves({ verbose: true })) {
      const next = new Chess(puzzle.fen);
      next.move({ from, to, promotion });
      if (!targets(next).length && winsPiece(next)) assert.ok(right.includes(from + to), `${puzzle.id} ${from}${to}`);
    }
  }
});

test('מט בשני מהלכים: אין מט כבר במהלך הראשון, ויש רמז לשני החלקים', () => {
  for (const { fen, goal, finish, id } of all) {
    assert.equal(goal.kind === 'mateIn2', Boolean(finish), id);
    if (goal.kind === 'mateIn2') assert.ok(!new Chess(fen).moves().some((san) => san.endsWith('#')), id);
  }
});

test('מט בשני מהלכים: היריב בוחר תשובה שמשאירה הכי מעט דרכים לתת מט', () => {
  // אחרי Kd8 או Ke8 או Kf8 יש מט, ותמיד חוזרת אותה תשובה
  const fen = '8/1R2k3/R7/8/8/8/6PP/6K1 b - - 0 1';
  assert.deepEqual(bestReply(fen), bestReply(fen));
  assert.equal(bestReply(fen).from, 'e7');
});

test('מט בשני מהלכים: פט הוא לא פתרון', () => {
  const stalemate = { fen: '7k/8/5K2/8/8/8/8/6Q1 w - - 0 1', goal: { kind: 'mateIn2' } };
  const result = answer(stalemate, move('g1g6'));
  assert.equal(result.solved, false);
  assert.match(result.text, /תיקו/);
});

test('חידות מעורבות: המשימה וההסבר אחרי טעות לא מגלים את הנושא', () => {
  for (const puzzle of LEVELS.at(-1).puzzles) {
    assert.equal(puzzle.secret, true);
    assert.match(puzzle.task, /^(השחור משחק\. )?למצוא את המהלך הטוב ביותר\.$/);
    for (const { from, to, promotion } of new Chess(puzzle.fen).moves({ verbose: true })) {
      const { solved, text } = answer(puzzle, { from, to, promotion });
      if (!solved) assert.match(text, /מהלך חזק יותר|היריב יכול לקחת/, `${puzzle.id} ${from}${to}`);
    }
  }
});
