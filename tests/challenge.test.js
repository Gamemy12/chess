import test from 'node:test';
import assert from 'node:assert/strict';
import { validateFen } from '../vendor/chess.js';
import { answer, solutions } from '../js/challenge.js';
import { LEVELS } from '../js/puzzles.js';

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
};

test('חידות: 3 רמות, 8 חידות בכל רמה, וכל מזהה מופיע פעם אחת', () => {
  assert.deepEqual(LEVELS.map(({ puzzles }) => puzzles.length), [8, 8, 8]);
  assert.deepEqual(all.map(({ id }) => id).sort(), Object.keys(SOLUTIONS).sort());
});

for (const puzzle of all) {
  test(`חידה ${puzzle.id}: עמדה חוקית, טקסטים, ובדיוק הפתרונות הצפויים`, () => {
    assert.ok(validateFen(puzzle.fen).ok);
    for (const text of [puzzle.task, puzzle.hint, puzzle.why]) assert.ok(text && text.length <= 100, text);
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
  ];
  for (const [id, text, expected] of cases) {
    const result = reply(id, text);
    assert.equal(result.solved, false, id);
    assert.match(result.text, expected);
  }
});

test('הסברים: הדוגמה של כל רמה מדגימה באמת את מה שכתוב', () => {
  const goals = [{ kind: 'capture', square: 'a6' }, { kind: 'takeFree' }, { kind: 'mate' }];
  LEVELS.forEach(({ intro }, i) => {
    assert.ok(validateFen(intro.fen).ok);
    assert.ok(intro.text.length <= 170, intro.text);
    assert.equal(answer({ fen: intro.fen, goal: goals[i] }, intro.move).solved, true);
  });
});
