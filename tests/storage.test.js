import test from 'node:test';
import assert from 'node:assert/strict';
import { SQUARES } from '../js/board.js';
import { Clock } from '../js/clock.js';
import { Game } from '../js/game.js';
import { createStorage } from '../js/storage.js';

// localStorage מדומה
function fakeStore() {
  const map = new Map();
  return {
    map,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: (key) => { map.delete(key); },
  };
}

const COMPUTER = { level: 'hard', human: 'b', names: { w: 'המחשב', b: 'דנה "המלכה" <b>' }, minutes: 5 };
const TWO = { level: null, human: null, names: { w: '', b: '' }, minutes: 0 };

function played(moves, game = new Game()) {
  for (const m of moves.split(' ').filter(Boolean)) {
    assert.equal(game.move(m.slice(0, 2), m.slice(2, 4), m[4]), true, m);
  }
  return game;
}

const snapshot = (game) => JSON.stringify([
  game.turn, game.status(), game.lastMove ?? null, game.moveCount, game.pgn,
  SQUARES.map((s) => [game.pieceAt(s) ?? null, game.legalMoves(s)]),
]);

// שומר, "סוגר את הדף", וטוען מחדש
function reopen(game, setup, times) {
  const store = fakeStore();
  assert.equal(createStorage(store).saveGame(game, setup, times), true);
  return createStorage(store).loadGame();
}

const GAMES = {
  'בלי מהלכים': '',
  'אמצע משחק': 'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6',
  'אחרי הצרחה': 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 e1g1',
  'הכאה דרך הילוכו אפשרית עכשיו': 'e2e4 a7a6 e4e5 d7d5',
  'אחרי הכתרה לפרש': 'a2a4 b7b5 a4b5 a7a6 b5a6 c8b7 a6b7 h7h6 b7a8n',
  'המלך זז וחזר, אסור להצריח': 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 e1e2 a7a6 e2e1 a6a5',
};
for (const [name, moves] of Object.entries(GAMES)) {
  test(`שמירה וטעינה: ${name}`, () => {
    const game = played(moves);
    const loaded = reopen(game, TWO, null);
    assert.equal(snapshot(loaded.game), snapshot(game));
    // וגם כל הביטולים אחורה זהים
    while (game.undo()) {
      loaded.game.undo();
      assert.equal(snapshot(loaded.game), snapshot(game));
    }
  });
}

test('שמירה וטעינה: חזרה משולשת שהתחילה לפני הסגירה נספרת', () => {
  const { game } = reopen(played('g1f3 g8f6 f3g1 f6g8 g1f3 g8f6'), TWO, null);
  played('f3g1', game);
  assert.equal(game.status().over, false);
  played('f6g8', game);
  assert.equal(game.status().reason, 'threefold');
});

test('שמירה וטעינה: רמה, צבע, שמות וזמנים', () => {
  let time = 0;
  const clock = new Clock({ w: 300_000, b: 300_000 }, () => time);
  clock.run('w');
  time += 12_345;
  const loaded = reopen(played('e2e4'), COMPUTER, clock.times);
  time += 3_600_000; // הדף היה סגור שעה
  assert.deepEqual(loaded.setup, COMPUTER);
  assert.deepEqual(new Clock(loaded.times, () => time).times, { w: 287_655, b: 300_000 });
});

test('טעינה: אין משחק, משחק שנגמר ומשחק שנמחק', () => {
  const store = fakeStore();
  const storage = createStorage(store);
  assert.equal(storage.loadGame(), null);
  storage.saveGame(played('f2f3 e7e5 g2g4 d8h4'), TWO, null);
  assert.equal(storage.loadGame(), null);
  storage.saveGame(played('e2e4'), COMPUTER, { w: 0, b: 1000 }); // נגמר הזמן
  assert.equal(storage.loadGame(), null);
  storage.saveGame(played('e2e4'), TWO, null);
  assert.notEqual(storage.loadGame(), null);
  storage.clearGame();
  assert.equal(storage.loadGame(), null);
});

test('טעינה: מידע מקולקל לא מפיל את המשחק', () => {
  const store = fakeStore();
  const storage = createStorage(store);
  storage.saveGame(played('e2e4'), COMPUTER, { w: 1000, b: 1000 });
  const [key, good] = [...store.map][0];
  assert.notEqual(storage.loadGame(), null);

  const change = (edit) => {
    const data = JSON.parse(good);
    edit(data);
    return JSON.stringify(data);
  };
  const broken = [
    '', '{', 'null', '5', '"x"', '[]', '{}', good.slice(0, -5),
    change((d) => { d.version = 99; }),
    change((d) => { d.pgn = '1. e4 e4'; }),
    change((d) => { d.pgn = 'שלום'; }),
    change((d) => { delete d.pgn; }),
    change((d) => { d.pgn = 7; }),
    change((d) => { d.setup = null; }),
    change((d) => { d.setup.level = 'toString'; }),
    change((d) => { d.setup.human = 'x'; }),
    change((d) => { d.setup.human = null; }),
    change((d) => { delete d.setup.names; }),
    change((d) => { d.setup.names.b = 3; }),
    change((d) => { d.setup.minutes = 7; }),
    change((d) => { d.times = null; }),
    change((d) => { d.times.w = '1000'; }),
    change((d) => { d.times.w = -1; }),
    change((d) => { d.times.b = 9_999_999; }),
  ];
  for (const text of broken) {
    store.map.set(key, text);
    assert.equal(storage.loadGame(), null, text);
  }
});

test('שמירה חסומה או מלאה: בלי שגיאות', () => {
  const fail = () => { throw new Error('blocked'); };
  for (const store of [undefined, null, { getItem: fail, setItem: fail, removeItem: fail }]) {
    const storage = createStorage(store ?? null);
    assert.equal(storage.saveGame(new Game(), TWO, null), false);
    assert.equal(storage.loadGame(), null);
    storage.clearGame();
    assert.equal(storage.savePrefs({ muted: true }), false);
    assert.deepEqual(storage.loadPrefs(), {});
  }
});

test('הגדרות: נשמרות, וערכים לא תקינים נזרקים', () => {
  const store = fakeStore();
  const storage = createStorage(store);
  assert.deepEqual(storage.loadPrefs(), {});
  storage.savePrefs({ showMoves: false, rotateBoard: true, muted: 'yes' });
  assert.deepEqual(createStorage(store).loadPrefs(), { showMoves: false, rotateBoard: true });
  storage.saveGame(new Game(), TWO, null);
  storage.clearGame(); // מחיקת המשחק לא נוגעת בהגדרות
  assert.equal(storage.loadPrefs().rotateBoard, true);
});

test('שמירה וטעינה: מצב לימוד נשמר, ומשחק ישן בלי השדה עדיין נטען', () => {
  const learn = { ...COMPUTER, minutes: 0, learn: true };
  assert.equal(reopen(played('e2e4'), learn, null).setup.learn, true);
  assert.ok(reopen(played('e2e4'), { ...COMPUTER, minutes: 0 }, null));
  for (const broken of [{ ...learn, learn: 'yes' }, { ...TWO, learn: true }]) {
    assert.equal(reopen(played('e2e4'), broken, null), null);
  }
  assert.equal(reopen(played('e2e4'), { ...learn, minutes: 5 }, { w: 1000, b: 1000 }), null);
});

test('התקדמות: נשמרת בנפרד מהמשחק, וערכים מקולקלים לא נטענים', () => {
  const store = fakeStore();
  const empty = { stars: {}, passed: [] };
  const progress = { stars: { rook: 3, bishop: 1 }, passed: ['beginner'] };
  assert.deepEqual(createStorage(store).loadProgress(), empty);
  assert.equal(createStorage(store).saveProgress(progress), true);
  createStorage(store).clearGame();
  assert.deepEqual(createStorage(store).loadProgress(), progress);
  store.map.set('chess:journey', '{"version":1,"stars":{"rook":2,"queen":9,"pawn":"3","king":null},"passed":["soldier",3]}');
  assert.deepEqual(createStorage(store).loadProgress(), { stars: { rook: 2 }, passed: ['soldier'] });
  for (const broken of ['{', 'null', '{"version":1}', '{"version":1,"stars":7,"passed":"x"}']) {
    store.map.set('chess:journey', broken);
    assert.deepEqual(createStorage(store).loadProgress(), empty);
  }
  assert.equal(createStorage(undefined).saveProgress(empty), false);
});
