import test from 'node:test';
import assert from 'node:assert/strict';
import { lessonView, prepareLesson } from '../js/lesson.js';

const lesson = prepareLesson('1. e4 e5', { from: 'g1', to: 'f3' });
const base = { over: false, computerTurn: false, hint: { from: 'g1', to: 'f3' }, lesson, revealed: false };

test('מורה בתיבה: קודם רמז קטן עם כפתור, ואז ההסבר המלא', () => {
  assert.deepEqual(lessonView(base), { text: 'כדאי לחפש מהלך עם הפרש.', button: 'הראה לי למה' });
  const full = lessonView({ ...base, revealed: true });
  assert.match(full.text, /^הפרש מ-/);
  assert.equal(full.button, '');
});

test('מורה בתיבה: חיפוש, תקלה, תור המחשב וסוף המשחק', () => {
  const empty = { ...base, lesson: null };
  assert.match(lessonView({ ...empty, hint: 'thinking' }).text, /מחפש/);
  assert.match(lessonView({ ...empty, hint: null }).text, /מחפש/);
  assert.equal(lessonView({ ...empty, hint: 'failed', revealed: true }).button, 'לנסות שוב');
  assert.match(lessonView({ ...empty, hint: null, computerTurn: true }).text, /תור המחשב/);
  assert.match(lessonView({ ...empty, over: true }).text, /נגמר/);
});
