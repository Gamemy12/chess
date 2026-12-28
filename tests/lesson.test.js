import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../vendor/chess.js';
import { compareMoves } from '../js/engine.js';
import { lessonView, prepareFeedback, prepareLesson } from '../js/lesson.js';

const lesson = prepareLesson('1. e4 e5', { from: 'g1', to: 'f3' });
const good = { rating: 'good', title: 'מהלך טוב!', text: 'סיבה.' };
const mistake = { rating: 'mistake', title: 'אפשר טוב יותר.', text: 'סיבה.' };
const base = {
  over: false, computerTurn: false, paused: false, feedback: null, hint: { from: 'g1', to: 'f3' }, lesson, revealed: false,
};
const view = (change) => {
  const { buttons, ...rest } = lessonView({ ...base, ...change });
  return { ...rest, actions: buttons.map(({ action }) => action) };
};

test('תיבת המורה: קודם רמז קטן עם כפתור, ואז ההסבר המלא במקום המשוב', () => {
  assert.deepEqual(view({ feedback: good }), {
    feedback: good, text: 'כדאי לחפש מהלך עם הפרש.', actions: ['hint'],
  });
  const full = view({ feedback: good, revealed: true });
  assert.match(full.text, /^הפרש מ-/);
  assert.equal(full.feedback, null);
  assert.deepEqual(full.actions, []);
});

test('תיבת המורה: חיפוש, תקלה ותור המחשב', () => {
  const empty = { lesson: null, hint: null };
  assert.match(view({ ...empty, hint: 'thinking' }).text, /מחפש/);
  assert.match(view(empty).text, /מחפש/);
  assert.deepEqual(view({ ...empty, hint: 'failed', revealed: true }).actions, ['hint']);
  assert.match(view({ ...empty, computerTurn: true }).text, /תור המחשב/);
  assert.match(view({ ...empty, computerTurn: true, feedback: 'checking' }).text, /בודק/);
  assert.equal(view({ ...empty, computerTurn: true, feedback: good }).feedback, good);
});

test('תיבת המורה: אחרי טעות אפשר לנסות שוב או להמשיך', () => {
  const waiting = { computerTurn: true, paused: true, feedback: mistake, hint: null, lesson: null };
  assert.deepEqual(view(waiting), { feedback: mistake, text: '', actions: ['retry', 'continue'] });
});

test('תיבת המורה: בסוף המשחק אפשר לנסות שוב רק אם הייתה טעות', () => {
  assert.deepEqual(view({ over: true, feedback: mistake }).actions, ['retry']);
  assert.deepEqual(view({ over: true, feedback: good }).actions, []);
  assert.match(view({ over: true }).text, /נגמר/);
});

test('משוב: מהמשחק שלפני המהלך ועד לטקסט', () => {
  const chess = new Chess();
  for (const move of ['f3', 'e5']) chess.move(move);
  const played = { from: 'g2', to: 'g4' };
  const result = prepareFeedback(chess.pgn(), played, compareMoves(chess, played));
  assert.equal(result.rating, 'mistake');
  assert.equal(result.title, 'אפשר טוב יותר.');
  assert.match(result.text, /יכול לתת מט/);
});
