import assert from 'node:assert/strict';
import test from 'node:test';
import { saveForOffline } from '../js/offline.js';

// דפדפן מדומה: controller הוא הגרסה הפעילה, waiting הגרסה שמחכה
async function start({ controller = null, waiting = null } = {}) {
  const log = [];
  const button = new EventTarget();
  const bar = { hidden: true, querySelector: () => button };
  const page = Object.assign(new EventTarget(), { hidden: false });
  const makeWorker = () => Object.assign(new EventTarget(), { postMessage: (text) => log.push(text) });
  const registration = Object.assign(new EventTarget(), {
    waiting: waiting && makeWorker(),
    installing: null,
    update: async () => { log.push('check'); throw new Error('אין אינטרנט'); },
  });
  const serviceWorker = Object.assign(new EventTarget(), { controller, register: async () => registration });
  await saveForOffline(bar, { serviceWorker, page, reload: () => log.push('reload') });
  const download = () => {
    const worker = makeWorker();
    registration.installing = worker;
    registration.dispatchEvent(new Event('updatefound'));
    assert.equal(bar.hidden, true, 'ההורדה עוד לא נגמרה');
    registration.installing = null;
    registration.waiting = worker;
    worker.dispatchEvent(new Event('statechange'));
  };
  return { log, bar, button, page, registration, serviceWorker, download };
}

test('עדכון: בביקור הראשון אין הודעה', async () => {
  const { bar, serviceWorker, log } = await start();
  serviceWorker.controller = {};
  serviceWorker.dispatchEvent(new Event('controllerchange'));
  assert.equal(bar.hidden, true);
  assert.deepEqual(log, []);
});

test('עדכון: ההודעה מופיעה רק כשההורדה הסתיימה, והדף נטען מחדש רק אחרי לחיצה', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { bar, button, serviceWorker, download, log } = await start({ controller: {} });
  assert.equal(bar.hidden, true);
  download();
  assert.equal(bar.hidden, false);
  assert.deepEqual(log, []);
  button.dispatchEvent(new Event('click'));
  assert.deepEqual(log, ['update']);
  serviceWorker.dispatchEvent(new Event('controllerchange'));
  assert.deepEqual(log, ['update', 'reload']);
});

test('עדכון: גרסה שירדה בביקור קודם מוצגת מיד', async () => {
  assert.equal((await start({ controller: {}, waiting: true })).bar.hidden, false);
});

test('עדכון: אם הגרסה החדשה לא מגיבה, הדף נטען מחדש בכל זאת', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { button, log } = await start({ controller: {}, waiting: true });
  button.dispatchEvent(new Event('click'));
  t.mock.timers.tick(5000);
  assert.deepEqual(log, ['update', 'reload']);
});

test('עדכון: לחיצה בלשונית אחרת לא טוענת מחדש את הלשונית הזאת, ורק מציגה כפתור', async () => {
  const { bar, button, serviceWorker, log } = await start({ controller: {} });
  serviceWorker.dispatchEvent(new Event('controllerchange'));
  assert.equal(bar.hidden, false);
  assert.deepEqual(log, []);
  button.dispatchEvent(new Event('click'));
  assert.deepEqual(log, ['reload']);
});

test('עדכון: בכל חזרה לאפליקציה בודקים שוב, גם אם אין אינטרנט', async () => {
  const { page, log } = await start({ controller: {} });
  page.hidden = true;
  page.dispatchEvent(new Event('visibilitychange'));
  assert.deepEqual(log, []);
  page.hidden = false;
  page.dispatchEvent(new Event('visibilitychange'));
  assert.deepEqual(log, ['check']);
});
