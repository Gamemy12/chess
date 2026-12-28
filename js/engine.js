// המוח של המחשב: בודק מהלכים קדימה (minimax עם alpha-beta) ובוחר את הטוב ביותר.
// את המהלכים החוקיים הוא מקבל תמיד מ-chess.js.

// depth: כמה מהלכים קדימה. noise: כמה הבחירה אקראית (100 = שווי של רגלי).
// recapture: האם להמשיך לבדוק החלפת כלים שנקטעה באמצע.
export const LEVELS = {
  easy: { depth: 1, noise: 150, recapture: false },
  medium: { depth: 2, noise: 0, recapture: true },
  hard: { depth: 3, noise: 0, recapture: true },
};

const VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const PAWN_ADVANCE = [0, 0, 5, 10, 25, 50, 90, 0];
const MATE = 100000;
const TIME_UP = Symbol('time up'); // נזרק מתוך החיפוש כדי לעצור אותו מיד

// כמה טוב לכלי לעמוד במשבצת. file ו-rank מ-0 עד 7, ו-rank 0 היא השורה הראשונה שלו.
function placement(type, file, rank, endgame) {
  const center = 3.5 - Math.max(Math.abs(file - 3.5), Math.abs(rank - 3.5)); // 0 בשוליים, 3 במרכז
  switch (type) {
    case 'p': return PAWN_ADVANCE[rank] + (rank >= 3 && (file === 3 || file === 4) ? 15 : 0);
    case 'n': return center * 12;
    case 'b': return center * 8;
    case 'r': return rank === 6 ? 15 : 0;
    case 'q': return center * 3;
    default: // מלך: מוגן בפינה באמצע המשחק, פעיל במרכז בסיום
      if (endgame) return center * 12;
      return rank === 0 ? (file <= 2 || file === 6 ? 25 : 0) : -20 * rank;
  }
}

// ניקוד העמדה מנקודת המבט של מי שתורו. חיובי = מצבו טוב.
export function evaluate(chess) {
  const pieces = chess.board().flat().filter(Boolean);
  let heavy = 0; // שווי הכלים בלי רגלים, משני הצדדים
  for (const { type } of pieces) if (type !== 'p') heavy += VALUES[type];
  const endgame = heavy <= 2600;

  let score = 0; // מנקודת המבט של הלבן
  const kings = {};
  for (const { type, color, square } of pieces) {
    const file = square.charCodeAt(0) - 97;
    const row = Number(square[1]) - 1;
    const rank = color === 'w' ? row : 7 - row;
    const value = VALUES[type] + placement(type, file, rank, endgame);
    score += color === 'w' ? value : -value;
    if (type === 'k') kings[color] = [file, row];
  }
  // בסיום, מי שמוביל דוחק את מלך היריב לשוליים ומקרב את המלך שלו. כך מגיעים למט.
  if (endgame && Math.abs(score) > 300) {
    const [file, row] = score > 0 ? kings.b : kings.w;
    const fromCenter = Math.abs(file - 3.5) + Math.abs(row - 3.5);
    const distance = Math.abs(kings.w[0] - kings.b[0]) + Math.abs(kings.w[1] - kings.b[1]);
    score += Math.sign(score) * (fromCenter * 20 - distance * 8);
  }
  return chess.turn() === 'w' ? score : -score;
}

// הכאות והכתרות קודם: כשמתחילים מהמהלכים החזקים, אפשר לדלג על יותר חלשים.
function strongFirst(moves) {
  const weight = (move) => (move.includes('#') ? 4 : 0) + (move.includes('=') ? 2 : 0)
    + (move.includes('x') ? 1 : 0);
  return moves.sort((a, b) => weight(b) - weight(a));
}

// מבצע מהלך בדמיון, מחשב, ותמיד מחזיר את הלוח למצבו, גם אם החישוב נעצר באמצע.
function tryMove(chess, move, calculate) {
  const played = chess.move(move);
  try {
    return calculate(played);
  } finally {
    chess.undo();
  }
}

const isDraw = (chess) => chess.isThreefoldRepetition()
  || chess.isDrawByFiftyMoves()
  || chess.isInsufficientMaterial();

// הניקוד הכי טוב שמי שתורו יכול להשיג.
// alpha: מה שכבר מובטח לו. beta: מעל זה היריב לא ירשה להגיע לכאן, ולכן אפשר להפסיק.
// ply: כמה מהלכים כבר דמיינו, כדי להעדיף מט מהיר.
function search(chess, depth, alpha, beta, ply, options, lastMove) {
  if (options.timeUp()) throw TIME_UP;
  if (isDraw(chess)) return 0;
  if (depth === 0) {
    return options.recapture && lastMove.includes('x')
      ? searchRecaptures(chess, alpha, beta, ply, lastMove)
      : evaluate(chess);
  }

  const moves = strongFirst(chess.moves());
  if (moves.length === 0) return chess.isCheck() ? ply - MATE : 0; // מט או פט
  for (const move of moves) {
    const score = tryMove(chess, move, () => (
      -search(chess, depth - 1, -beta, -alpha, ply + 1, options, move)));
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }
  return alpha;
}

// המחשב הפסיק לחשוב מיד אחרי הכאה. האם היריב יכול להכות בחזרה באותה משבצת?
// בלי זה הוא היה מקריב מלכה תמורת רגלי מוגן.
function searchRecaptures(chess, alpha, beta, ply, lastMove) {
  const target = lastMove.match(/x([a-h][1-8])/)[1];
  const moves = chess.moves();
  if (moves.length === 0) return chess.isCheck() ? ply - MATE : 0;

  const score = evaluate(chess); // לא חייבים להכות בחזרה
  if (score >= beta) return beta;
  if (score > alpha) alpha = score;
  for (const move of moves.filter((m) => m.includes(`x${target}`))) {
    const reply = tryMove(chess, move, () => (
      -searchRecaptures(chess, -beta, -alpha, ply + 1, move)));
    if (reply >= beta) return beta;
    if (reply > alpha) alpha = reply;
  }
  return alpha;
}

function shuffle(items, random) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

// הניקוד של מהלך אחד מהעמדה הנוכחית. עד bestScore לא צריך ניקוד מדויק.
function scoreMove(chess, move, depth, bestScore, options) {
  return tryMove(chess, move, () => {
    if (chess.isCheckmate()) return MATE;
    if (chess.isStalemate()) return 0;
    return -search(chess, depth - 1, -Infinity, -bestScore, 1, options, move);
  });
}

// מחזיר { from, to, promotion } או null אם המשחק נגמר. chess חוזר בדיוק למצבו הקודם.
// random ניתן להחלפה, כדי שבדיקות יקבלו תמיד אותה תוצאה.
// timeUp מחזירה true כשנגמר הזמן. עומק 1 תמיד מסתיים, ולכן תמיד יש מהלך.
export function chooseMove(chess, level, random = Math.random, timeUp = () => false) {
  if (chess.isGameOver()) return null;
  const { depth: maxDepth, noise, recapture } = LEVELS[level];

  // ערבוב: בין מהלכים שווים לא נבחר תמיד אותו אחד, והמשחקים שונים זה מזה
  const moves = strongFirst(shuffle(chess.moves(), random));
  let best = moves[0];

  for (let depth = 1; depth <= maxDepth; depth++) {
    const options = { recapture, timeUp: depth === 1 ? () => false : timeUp };
    // המהלך הטוב מהעומק הקודם נבדק ראשון. אם הזמן נגמר באמצע, מה שמצאנו עד כה
    // טוב לפחות כמוהו.
    moves.unshift(...moves.splice(moves.indexOf(best), 1));
    let bestScore = -Infinity;
    try {
      for (const move of moves) {
        // כשיש אקראיות צריך ניקוד מדויק לכל מהלך, ולכן אי אפשר לקצר
        let score = scoreMove(chess, move, depth, noise ? -Infinity : bestScore, options);
        if (score < MATE) score += random() * noise;
        if (score > bestScore) {
          best = move;
          bestScore = score;
        }
      }
    } catch (error) {
      if (error !== TIME_UP) throw error;
      break;
    }
    if (bestScore === MATE) break; // מט במהלך אחד, אין מה לחפש עוד
  }

  return tryMove(chess, best, ({ from, to, promotion }) => ({ from, to, promotion }));
}

// משווה מהלך שהשחקן ביצע למהלך הטוב ביותר, באותו עומק חיפוש.
// chess הוא העמדה שלפני המהלך. loss: כמה הפסידו (100 = רגלי). score: מצבו של השחקן אחריו.
// reply: התשובה הטובה של היריב, או null אם המשחק נגמר.
// best: המהלך הטוב ביותר, אם כבר חיפשו אותו בשביל הרמז.
export function compareMoves(
  chess,
  played,
  random = Math.random,
  timeUp = () => false,
  best = chooseMove(chess, 'hard', random, timeUp),
) {
  const same = ['from', 'to', 'promotion'].every((key) => best[key] === played[key]);
  let result;
  try {
    // עומק 2 תמיד מסתיים: בלי תשובת היריב אי אפשר לדעת אם המהלך טעות
    for (let depth = 2; depth <= LEVELS.hard.depth; depth++) {
      const options = { recapture: true, timeUp: depth === 2 ? () => false : timeUp };
      const [score, bestScore] = [played, best].map((move) => {
        const san = tryMove(chess, move, (done) => done.san);
        return scoreMove(chess, san, depth, -Infinity, options);
      });
      result = { best, score, loss: same ? 0 : Math.max(0, bestScore - score) };
    }
  } catch (error) {
    if (error !== TIME_UP) throw error;
  }
  const reply = tryMove(chess, played, () => chooseMove(chess, 'medium', random));
  return { ...result, reply };
}
