import { Game } from './game.js';
import { createBoard } from './board.js';
import { openDialog } from './dialog.js';
import { statusText } from './messages.js';
import { askPlayers } from './players.js';
import { askPromotion } from './promotion.js';
import { connectSettings } from './settings.js';
import { tap } from './tap.js';

const homeScreen = document.getElementById('home');
const gameScreen = document.getElementById('game');
const statusLine = document.getElementById('status');
const playersDialog = document.getElementById('players');
const settingsDialog = document.getElementById('settings');
const promotionDialog = document.getElementById('promotion');
const newGameDialog = document.getElementById('new-game-confirm');

let game = new Game();
let names = { w: '', b: '' };
let selected = null;
let started = false; // האם בוצע מהלך במשחק הנוכחי
let flipped = false; // האם השחור למטה

const settings = connectSettings(settingsDialog, render);

const drawBoard = createBoard(document.getElementById('board'), async (square) => {
  const result = tap(game, selected, square);
  if (result.move) {
    const { from, to, promotion } = result.move;
    const piece = promotion ? await askPromotion(promotionDialog, game.turn) : undefined;
    // piece הוא null אם ביטלו את ההכתרה, ואז הרגלי נשאר במקומו
    if (piece !== null && game.move(from, to, piece)) started = true;
  }
  selected = result.selected;
  render();
});

function render() {
  const status = game.status();
  // בסוף המשחק הלוח נשאר כמו שהוא, כדי שאפשר יהיה להסתכל על העמדה
  if (!settings.rotateBoard) flipped = false;
  else if (!status.over) flipped = game.turn === 'b';
  drawBoard(game, selected, { showMoves: settings.showMoves, flipped });
  statusLine.textContent = statusText(status, game.turn, names);
  statusLine.classList.toggle('check', status.check && !status.over);
  statusLine.classList.toggle('over', status.over);
}

function showGame(visible) {
  homeScreen.hidden = visible;
  gameScreen.hidden = !visible;
  scrollTo(0, 0);
}

for (const button of document.querySelectorAll('.open-settings')) {
  button.addEventListener('click', () => openDialog(settingsDialog));
}

document.getElementById('home-new-game').addEventListener('click', async () => {
  const players = await askPlayers(playersDialog);
  if (!players) return;
  names = players;
  game = new Game();
  selected = null;
  started = false;
  render();
  showGame(true);
});

document.getElementById('new-game').addEventListener('click', async () => {
  // באמצע משחק שואלים קודם, כדי שנגיעה בטעות לא תמחק אותו
  if (started && !game.status().over && (await openDialog(newGameDialog)) !== 'yes') return;
  showGame(false);
});
