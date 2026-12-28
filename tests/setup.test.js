import test from 'node:test';
import assert from 'node:assert/strict';
import { createSetup } from '../js/setup.js';

const form = {
  mode: 'computer', level: 'easy', color: 'w', name: ' דנה ', white: ' אבא ', black: '', minutes: 0,
};

test('נגד המחשב: כל שילוב של רמה וצבע', () => {
  for (const level of ['easy', 'medium', 'hard']) {
    assert.deepEqual(createSetup({ ...form, level, color: 'w' }), {
      level, human: 'w', names: { w: 'דנה', b: 'המחשב' }, minutes: 0,
    });
    assert.deepEqual(createSetup({ ...form, level, color: 'b' }), {
      level, human: 'b', names: { w: 'המחשב', b: 'דנה' }, minutes: 0,
    });
  }
});

test('שני שחקנים: בלי רמה ובלי מחשב', () => {
  assert.deepEqual(createSetup({ ...form, mode: 'two' }), {
    level: null, human: null, names: { w: 'אבא', b: '' }, minutes: 0,
  });
});

test('שעון: הדקות עוברות למשחק בשני סוגי המשחק', () => {
  for (const mode of ['computer', 'two']) {
    for (const minutes of [0, 5, 10]) {
      assert.equal(createSetup({ ...form, mode, minutes }).minutes, minutes);
    }
  }
});
