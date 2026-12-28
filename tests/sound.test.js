import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../js/game.js';
import { tap } from '../js/tap.js';
import { soundFor } from '../js/sound.js';

function soundAfter(fen, from, to) {
  const game = new Game(fen);
  const { move } = tap(game, from, to);
  game.move(move.from, move.to);
  return soundFor(game.status(), move.capture);
}

test('צליל לכל סוג מהלך', () => {
  assert.equal(soundAfter(undefined, 'e2', 'e4'), 'move');
  assert.equal(soundAfter('4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1', 'e4', 'd5'), 'capture');
  assert.equal(soundAfter('4k3/8/8/8/8/8/8/R3K3 w - - 0 1', 'a1', 'a8'), 'check');
});

test('הכאה עם שח נשמעת כשח, ומט או תיקו נשמעים כסיום', () => {
  assert.equal(soundAfter('n3k3/8/8/8/8/8/8/R3K3 w - - 0 1', 'a1', 'a8'), 'check');
  assert.equal(soundAfter('7k/8/6K1/8/8/8/8/R7 w - - 0 1', 'a1', 'a8'), 'end');
  assert.equal(soundAfter('7k/8/8/8/8/8/1r6/K7 w - - 0 1', 'a1', 'b2'), 'end');
});
