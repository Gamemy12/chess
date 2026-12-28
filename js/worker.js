// רץ ברקע (Web Worker), בנפרד מהמסך. מקבל משחק ורמה ומחזיר את המהלך של המחשב.
// אם קיבל גם played, הוא משווה את המהלך הזה למהלך הטוב ביותר.
import { Chess } from '../vendor/chess.js';
import { chooseMove, compareMoves } from './engine.js';

self.onmessage = ({ data: { pgn, level, limit, played, best } }) => {
  const end = performance.now() + limit;
  const timeUp = () => performance.now() > end;
  const chess = new Chess();
  chess.loadPgn(pgn);
  self.postMessage(played
    ? compareMoves(chess, played, Math.random, timeUp, best)
    : chooseMove(chess, level, Math.random, timeUp));
};
