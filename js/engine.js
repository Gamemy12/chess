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

const isDraw = (chess) => chess.isThreefoldRepetition()
  || chess.isDrawByFiftyMoves()
  || chess.isInsufficientMaterial();

// הניקוד הכי טוב שמי שתורו יכול להשיג.
// alpha: מה שכבר מובטח לו. beta: מעל זה היריב לא ירשה להגיע לכאן, ולכן אפשר להפסיק.
// ply: כמה מהלכים כבר דמיינו, כדי להעדיף מט מהיר.
function search(chess, depth, alpha, beta, ply, options, lastMove) {
  if (isDraw(chess)) return 0;
  if (depth === 0) {
    return options.recapture && lastMove.includes('x')
      ? searchRecaptures(chess, alpha, beta, ply, lastMove)
      : evaluate(chess);
  }

  const moves = strongFirst(chess.moves());
  if (moves.length === 0) return chess.isCheck() ? ply - MATE : 0; // מט או פט
  for (const move of moves) {
    chess.move(move);
    const score = -search(chess, depth - 1, -beta, -alpha, ply + 1, options, move);
    chess.undo();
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
    chess.move(move);
    const reply = -searchRecaptures(chess, -beta, -alpha, ply + 1, move);
    chess.undo();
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

// מחזיר { from, to, promotion } או null אם המשחק נגמר. chess חוזר בדיוק למצבו הקודם.
// random ניתן להחלפה, כדי שבדיקות יקבלו תמיד אותה תוצאה.
export function chooseMove(chess, level, random = Math.random) {
  const options = LEVELS[level];
  if (chess.isGameOver()) return null;

  let best = null;
  let bestScore = -Infinity;
  // ערבוב: בין מהלכים שווים לא נבחר תמיד אותו אחד, והמשחקים שונים זה מזה
  for (const move of strongFirst(shuffle(chess.moves(), random))) {
    const { from, to, promotion } = chess.move(move);
    let score;
    if (chess.isCheckmate()) score = MATE;
    else if (chess.isStalemate()) score = 0;
    else {
      // כשיש אקראיות צריך ניקוד מדויק לכל מהלך, ולכן אי אפשר לקצר לפי הטוב ביותר
      const alpha = options.noise ? -Infinity : bestScore;
      score = -search(chess, options.depth - 1, -Infinity, -alpha, 1, options, move);
    }
    chess.undo();
    if (score < MATE) score += random() * options.noise;
    if (score > bestScore) {
      best = { from, to, promotion };
      bestScore = score;
    }
  }
  return best;
}
