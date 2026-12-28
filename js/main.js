import { Game } from './game.js';
import { createBoard } from './board.js';
import { openDialog } from './dialog.js';
import { statusText } from './messages.js';
import { askPromotion } from './promotion.js';
import { tap } from './tap.js';

const statusLine = document.getElementById('status');
const promotionDialog = document.getElementById('promotion');
const newGameDialog = document.getElementById('new-game-confirm');

let game = new Game();
let selected = null;
let started = false; // האם בוצע מהלך במשחק הנוכחי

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
  drawBoard(game, selected);
  statusLine.textContent = statusText(status, game.turn);
  statusLine.classList.toggle('check', status.check && !status.over);
  statusLine.classList.toggle('over', status.over);
}

document.getElementById('new-game').addEventListener('click', async () => {
  // באמצע משחק שואלים קודם, כדי שנגיעה בטעות לא תמחק אותו
  if (started && !game.status().over && (await openDialog(newGameDialog)) !== 'yes') return;
  game = new Game();
  selected = null;
  started = false;
  render();
});

render();
