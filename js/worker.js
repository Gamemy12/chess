// רץ ברקע (Web Worker), בנפרד מהמסך. מקבל משחק ורמה ומחזיר את המהלך של המחשב.
import { Chess } from '../vendor/chess.js';
import { chooseMove } from './engine.js';

self.onmessage = ({ data: { pgn, level, limit } }) => {
  const end = performance.now() + limit;
  const chess = new Chess();
  chess.loadPgn(pgn);
  self.postMessage(chooseMove(chess, level, Math.random, () => performance.now() > end));
};
