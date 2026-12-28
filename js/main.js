import { Game } from './game.js';
import { createBoard } from './board.js';
import { askPromotion } from './promotion.js';
import { tap } from './tap.js';

const promotionDialog = document.getElementById('promotion');

const game = new Game();
let selected = null;

const render = createBoard(document.getElementById('board'), async (square) => {
  const result = tap(game, selected, square);
  if (result.move) {
    const { from, to, promotion } = result.move;
    const piece = promotion ? await askPromotion(promotionDialog, game.turn) : undefined;
    // piece הוא null אם ביטלו את ההכתרה, ואז הרגלי נשאר במקומו
    if (piece !== null) game.move(from, to, piece);
  }
  selected = result.selected;
  render(game, selected);
});

render(game, selected);
