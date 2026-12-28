import { Game } from './game.js';
import { drawBoard } from './board.js';

const game = new Game();
drawBoard(document.getElementById('board'), game);
