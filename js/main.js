import { Game } from './game.js';
import { createBoard } from './board.js';
import { tap } from './tap.js';

const game = new Game();
let selected = null;

const render = createBoard(document.getElementById('board'), (square) => {
  const result = tap(game, selected, square);
  selected = result.selected;
  if (result.move) {
    const { from, to } = result.move;
    game.move(from, to, 'q'); // זמני: הכתרה תמיד למלכה, עד שיהיה חלון בחירה
  }
  render(game, selected);
});

render(game, selected);
