import test from 'node:test';
import assert from 'node:assert/strict';
import { createSetup } from '../js/setup.js';

const form = {
  mode: 'computer', level: 'easy', color: 'w', name: ' דנה ', white: ' אבא ', black: '', minutes: 0, learn: false,
};

test('נגד המחשב: כל שילוב של רמה וצבע', () => {
  for (const level of ['easy', 'medium', 'hard']) {
    assert.deepEqual(createSetup({ ...form, level, color: 'w' }), {
      level, human: 'w', names: { w: 'דנה', b: 'המחשב' }, minutes: 0, learn: false,
    });
    assert.deepEqual(createSetup({ ...form, level, color: 'b' }), {
      level, human: 'b', names: { w: 'המחשב', b: 'דנה' }, minutes: 0, learn: false,
    });
  }
});

test('שני שחקנים: בלי רמה ובלי מחשב', () => {
  assert.deepEqual(createSetup({ ...form, mode: 'two' }), {
    level: null, human: null, names: { w: 'אבא', b: '' }, minutes: 0, learn: false,
  });
});

test('שעון: הדקות עוברות למשחק בשני סוגי המשחק', () => {
  for (const mode of ['computer', 'two']) {
    for (const minutes of [0, 5, 10]) {
      assert.equal(createSetup({ ...form, mode, minutes }).minutes, minutes);
    }
  }
});

test('מצב לימוד: רק נגד המחשב, ותמיד בלי שעון', () => {
  const computer = createSetup({ ...form, learn: true, minutes: 10 });
  assert.equal(computer.learn, true);
  assert.equal(computer.minutes, 0);
  const two = createSetup({ ...form, mode: 'two', learn: true, minutes: 10 });
  assert.equal(two.learn, false);
  assert.equal(two.minutes, 10);
});
