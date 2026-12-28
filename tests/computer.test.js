import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../vendor/chess.js';
import { Computer } from '../js/computer.js';
import { Game } from '../js/game.js';

// worker מדומה: הבדיקה מחליטה מתי הוא עונה
function setup() {
  const workers = [];
  const computer = new Computer(() => {
    const worker = {
      sent: [],
      closed: false,
      postMessage(data) { this.sent.push(data); },
      terminate() { this.closed = true; },
    };
    workers.push(worker);
    return worker;
  });
  return { computer, workers };
}
const MOVE = { from: 'e7', to: 'e5' };

test('מחשב: שולח את המשחק והרמה ומחזיר את התשובה', async () => {
  const { computer, workers } = setup();
  const answer = computer.think('1. e4', 'easy');
  assert.equal(computer.thinking, true);
  assert.equal(workers[0].sent[0].pgn, '1. e4');
  assert.equal(workers[0].sent[0].level, 'easy');
  assert.ok(workers[0].sent[0].limit < 3000);
  workers[0].onmessage({ data: MOVE });
  assert.deepEqual(await answer, MOVE);
  assert.equal(computer.thinking, false);
});

test('מחשב: אותו worker משמש למהלך הבא', async () => {
  const { computer, workers } = setup();
  for (let i = 0; i < 2; i++) {
    const answer = computer.think('', 'hard');
    workers[0].onmessage({ data: MOVE });
    await answer;
  }
  assert.equal(workers.length, 1);
});

test('מחשב: עצירה מחזירה null, סוגרת את ה-worker ואין תשובה מאוחרת', async () => {
  const { computer, workers } = setup();
  const answer = computer.think('', 'hard');
  computer.cancel();
  assert.equal(await answer, null);
  assert.equal(computer.thinking, false);
  assert.equal(workers[0].closed, true);
  assert.equal(workers[0].onmessage, null);

  const next = computer.think('', 'hard'); // אפשר לחשוב שוב מיד
  assert.equal(workers.length, 2);
  workers[1].onmessage({ data: MOVE });
  assert.deepEqual(await next, MOVE);
});

test('מחשב: עצירה בלי חשיבה לא עושה כלום', () => {
  const { computer, workers } = setup();
  computer.cancel();
  assert.equal(workers.length, 0);
});

test('מחשב: תקלה ב-worker מדווחת, ואפשר לנסות שוב', async () => {
  const { computer, workers } = setup();
  const answer = computer.think('', 'hard');
  workers[0].onerror({ message: 'boom' });
  await assert.rejects(answer, /boom/);
  assert.equal(computer.thinking, false);
  computer.think('', 'hard');
  assert.equal(workers.length, 2);
});

test('מחשב: השוואת מהלך נשלחת עם המהלך הטוב, ומשאירה זמן לתשובת המחשב', async () => {
  const { computer, workers } = setup();
  const answer = computer.compare('1. e4', MOVE, { from: 'c7', to: 'c5' });
  const { limit, ...sent } = workers[0].sent[0];
  assert.deepEqual(sent, { pgn: '1. e4', played: MOVE, best: { from: 'c7', to: 'c5' } });
  workers[0].onmessage({ data: { loss: 0 } });
  assert.deepEqual(await answer, { loss: 0 });
  computer.think('1. e4', 'hard');
  assert.ok(limit + workers[0].sent[1].limit < 3000);
});

test('PGN של המשחק משחזר עמדה וחזרות', () => {
  const game = new Game();
  for (const m of ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8']) {
    game.move(m.slice(0, 2), m.slice(2, 4));
  }
  const chess = new Chess();
  chess.loadPgn(game.pgn);
  assert.equal(chess.isThreefoldRepetition(), true);

  chess.loadPgn(new Game().pgn); // גם משחק בלי מהלכים
  assert.equal(chess.moves().length, 20);
});
