import test from 'node:test';
import assert from 'node:assert/strict';
import { createSetup } from '../js/setup.js';

const form = {
  mode: 'computer', level: 'easy', color: 'w', name: ' דנה ', white: ' אבא ', black: '',
};

test('נגד המחשב: כל שילוב של רמה וצבע', () => {
  for (const level of ['easy', 'medium', 'hard']) {
    assert.deepEqual(createSetup({ ...form, level, color: 'w' }), {
      level, human: 'w', names: { w: 'דנה', b: 'המחשב' },
    });
    assert.deepEqual(createSetup({ ...form, level, color: 'b' }), {
      level, human: 'b', names: { w: 'המחשב', b: 'דנה' },
    });
  }
});

test('שני שחקנים: בלי רמה ובלי מחשב', () => {
  assert.deepEqual(createSetup({ ...form, mode: 'two' }), {
    level: null, human: null, names: { w: 'אבא', b: '' },
  });
});
