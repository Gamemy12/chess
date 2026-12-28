import test from 'node:test';
import assert from 'node:assert/strict';
import { Clock, formatTime } from '../js/clock.js';

const MINUTE = 60_000;

// זמן מדומה: pass מקדם אותו בלי לחכות
function setup(times = { w: 5 * MINUTE, b: 5 * MINUTE }) {
  let time = 1234;
  const now = () => time;
  return { clock: new Clock(times, now), now, pass: (ms) => { time += ms; } };
}

test('שעון: לא רץ לפני שמפעילים אותו', () => {
  const { clock, pass } = setup();
  pass(MINUTE);
  assert.equal(clock.running, null);
  assert.deepEqual(clock.times, { w: 5 * MINUTE, b: 5 * MINUTE });
});

test('שעון: רק השעון של מי שתורו רץ', () => {
  const { clock, pass } = setup();
  clock.run('w');
  pass(10_000);
  assert.deepEqual(clock.times, { w: 290_000, b: 300_000 });
  clock.run('b');
  pass(4_000);
  assert.deepEqual(clock.times, { w: 290_000, b: 296_000 });
  clock.run('w');
  pass(1_000);
  assert.deepEqual(clock.times, { w: 289_000, b: 296_000 });
});

test('שעון: עצירה והמשך, והזמן שביניהם לא יורד', () => {
  const { clock, pass } = setup();
  clock.run('w');
  pass(3_000);
  clock.stop();
  pass(60 * MINUTE);
  clock.stop(); // עצירה כפולה לא משנה כלום
  assert.deepEqual(clock.times, { w: 297_000, b: 300_000 });
  clock.run('w');
  pass(2_000);
  assert.equal(clock.left('w'), 295_000);
});

test('שעון: הפעלה חוזרת של אותו צבע לא מוסיפה ולא גורעת זמן', () => {
  const { clock, pass } = setup();
  for (let i = 0; i < 10; i++) {
    clock.run('w');
    pass(100);
  }
  assert.equal(clock.left('w'), 299_000);
});

for (const [color, other] of [['w', 'b'], ['b', 'w']]) {
  test(`שעון: נגמר הזמן ל-${color}`, () => {
    const { clock, pass } = setup({ w: 1_000, b: 1_000 });
    clock.run(color);
    pass(999);
    assert.equal(clock.expired, null);
    pass(1);
    assert.equal(clock.expired, color);
    pass(5_000); // גם אם שמנו לב מאוחר, הזמן לא יורד מתחת ל-0
    assert.equal(clock.left(color), 0);

    clock.run(other); // אחרי הסוף שום שעון לא רץ
    pass(5_000);
    assert.equal(clock.running, null);
    assert.equal(clock.left(other), 1_000);
    assert.equal(clock.expired, color);
  });
}

test('שעון: אפשר לשמור ולהמשיך מאותה נקודה', () => {
  const { clock, now, pass } = setup();
  clock.run('w');
  pass(1_500);
  const saved = JSON.parse(JSON.stringify(clock.times));
  pass(60 * MINUTE); // הדף סגור
  const restored = new Clock(saved, now);
  assert.deepEqual(restored.times, { w: 298_500, b: 300_000 });
  assert.equal(restored.running, null);
});

test('תצוגת זמן', () => {
  assert.equal(formatTime(10 * MINUTE), '10:00');
  assert.equal(formatTime(5 * MINUTE - 1), '5:00');
  assert.equal(formatTime(247_000), '4:07');
  assert.equal(formatTime(59_001), '1:00');
  assert.equal(formatTime(1), '0:01');
  assert.equal(formatTime(0), '0:00');
});
