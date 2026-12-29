// בודק תשובה לחידה. כל מהלך שמבצע את המשימה מתקבל, ולא רק פתרון אחד קבוע.
import { Chess } from '../vendor/chess.js';
import { PIECE_NAMES } from './board.js';
import { isolate } from './messages.js';
import { describe, targets } from './teacher.js';

const captures = (chess, square) => chess.moves({ verbose: true })
  .filter((move) => move.captured && move.to === square);

// המשבצות של הכלים שמרותקים למלך של מי שתורו: בלעדיהם המלך היה בשח
export function pinned(chess) {
  if (chess.isCheck()) return [];
  const color = chess.turn();
  const rival = color === 'w' ? 'b' : 'w';
  const king = kingSquare(chess);
  return chess.board().flat()
    .filter((piece) => piece?.color === color && piece.type !== 'k')
    .map(({ square }) => square)
    .filter((square) => {
      const without = new Chess(chess.fen());
      without.remove(square);
      return without.isAttacked(king, rival);
    });
}

const attackedByPawn = (chess, square) => chess.attackers(square, chess.turn() === 'w' ? 'b' : 'w')
  .some((from) => chess.get(from).type === 'p');

// מה מהמשבצות squares הכלי שזז תוקף עכשיו
const attackedFrom = (next, from, squares) => squares.filter((square) => (
  next.attackers(square, next.get(from).color).includes(from)));

// האם אחרי כל תשובה של היריב אפשר לקחת משהו ברווח של כלי, ולא רק של רגלי
export function winsPiece(next) {
  const board = new Chess(next.fen());
  return board.moves().every((reply) => {
    board.move(reply);
    const wins = targets(board).some(({ gain }) => gain >= 2);
    board.undo();
    return wins;
  });
}

const afterMove = (chess, move) => {
  const next = new Chess(chess.fen());
  next.move(move);
  return next;
};

// כמה דרכים יש למי שתורו לתת מט במהלך אחד
const countMates = (chess) => chess.moves().filter((san) => san.endsWith('#')).length;

// תשובה של היריב שאין אחריה מט, או undefined אם יש מט אחרי כולן
const escapeFrom = (next) => next.moves({ verbose: true })
  .find((reply) => !countMates(afterMove(next, reply)));

// התשובה הקשה ביותר של היריב: זו שמשאירה הכי מעט דרכים לתת מט
export function bestReply(fen) {
  const chess = new Chess(fen);
  return chess.moves({ verbose: true })
    .map(({ from, to, promotion }) => ({ from, to, promotion }))
    .map((move) => ({ move, mates: countMates(afterMove(chess, move)) }))
    .reduce((best, item) => (item.mates < best.mates ? item : best)).move;
}

// move: מה ש-chess.js מחזירה על המהלך. next: העמדה שאחריו, בתור של היריב.
const GOALS = {
  // לקחת את הכלי במשבצת מסוימת
  capture: ({ move, next, goal }) => move.to === goal.square && Boolean(move.captured)
    && !captures(next, move.to).length,
  castle: ({ move }) => move.isKingsideCastle() || move.isQueensideCastle(),
  promote: ({ move }) => move.promotion === 'q',
  // לקחת כלי (לא רגלי) בלי שאפשר להכות בחזרה
  takeFree: ({ move, next }) => Boolean(move.captured) && move.captured !== 'p'
    && !captures(next, move.to).length,
  // אחרי המהלך היריב לא יכול לקחת שום דבר ברווח
  save: ({ next }) => !targets(next).length,
  check: ({ next }) => next.isCheck() && !targets(next).length,
  mate: ({ next }) => next.isCheckmate(),
  // המהלך הראשון במט בשני מהלכים: אחרי כל תשובה של היריב יש מט
  mateIn2: ({ next }) => next.moves().length > 0 && !escapeFrom(next),
  // לרתק את הכלי במשבצת מסוימת, בלי לאבד כלום
  pin: ({ next, goal }) => pinned(next).includes(goal.square) && !targets(next).length,
  // לאיים עם רגלי על כלי מרותק, כשהוא נשאר מרותק
  attackPinned: ({ next }) => pinned(next).some((square) => attackedByPawn(next, square))
    && !targets(next).length,
  // הכלי שזז תוקף את כל המשבצות squares, והיריב לא יכול להציל את כולן
  fork: ({ move, next, goal }) => attackedFrom(next, move.to, goal.squares).length === goal.squares.length
    && !targets(next).length && winsPiece(next),
};

const MISSED = {
  capture: 'המהלך הזה לא לוקח את הכלי.',
  castle: 'זו לא הצרחה. מזיזים את המלך שתי משבצות לכיוון הצריח.',
  promote: 'הרגלי צריך להגיע לשורה האחרונה.',
  takeFree: 'המהלך הזה לא לוקח כלי בלי שמירה.',
  save: 'הכלי עדיין בסכנה.',
  check: 'המהלך הזה לא נותן שח.',
  mate: 'המהלך הזה לא נותן שח, ולכן זה לא מט.',
  attackPinned: 'אף רגלי לא תוקף את הכלי המרותק.',
};

function attemptMove({ fen, goal }, { from, to, promotion }) {
  const next = new Chess(fen);
  const move = next.move({ from, to, promotion });
  return { move, next, solved: GOALS[goal.kind]({ move, next, goal }) };
}

// מחזיר { solved, text }: האם המשימה בוצעה, והסבר. המהלך חייב להיות חוקי.
export function answer(puzzle, { from, to, promotion }) {
  const { goal } = puzzle;
  const { move, next, solved } = attemptMove(puzzle, { from, to, promotion });
  if (solved) return { solved, text: puzzle.why };
  return { solved: false, text: puzzle.secret ? hiddenWhyNot(next) : whyNot(goal, move, next) };
}

// מה היריב יכול לקחת ברווח אחרי המהלך, או '' אם שום דבר
function lossText(next) {
  const [lost] = targets(next);
  return lost
    ? `אחרי המהלך הזה היריב יכול לקחת את ה${PIECE_NAMES[lost.type]} ב-${isolate(lost.square)}.` : '';
}

// הסבר שלא מגלה מה צריך לחפש
const hiddenWhyNot = (next) => lossText(next)
  || 'המהלך אפשרי, אבל יש כאן מהלך חזק יותר. חפש מט, שח, או התקפה על שני כלים.';

function whyNot(goal, move, next) {
  if (goal.kind === 'mate' && next.isCheck()) return whyNotMate(next);
  if (goal.kind === 'mateIn2') {
    const escape = escapeFrom(next);
    if (!escape) return 'ליריב לא נשאר מהלך חוקי, ולכן זה תיקו ולא ניצחון.';
    return `היריב יכול לענות: ${describe(next, escape)}. אחרי זה אין מט במהלך הבא.`;
  }
  if (goal.kind === 'promote' && move.promotion) return 'כאן עדיף מלכה, הכלי החזק ביותר.';
  const loss = lossText(next);
  if (loss) return loss;
  if (goal.kind === 'pin') return `ה${PIECE_NAMES[next.get(goal.square).type]} עדיין לא מרותק, והוא יכול לזוז.`;
  if (goal.kind === 'fork') {
    const [only] = attackedFrom(next, move.to, goal.squares);
    if (!only) return 'הכלי שהזזת לא תוקף שני כלים בבת אחת.';
    if (next.isCheck()) return 'זה שח, אבל היריב יכול לצאת ממנו בלי להפסיד כלי.';
    return `המהלך תוקף את ה${PIECE_NAMES[next.get(only).type]}, אבל היריב יכול להציל אותו.`;
  }
  if (goal.kind === 'attackPinned' && !pinned(next).length) {
    return 'אחרי המהלך הזה הכלי כבר לא מרותק, והוא יכול לברוח.';
  }
  if (goal.kind === 'takeFree' && move.captured) return 'לקחת רגלי, אבל אפשר לקחת כלי יקר יותר.';
  return MISSED[goal.kind];
}

// שח שהוא לא מט: מראים ליריב דרך אחת להינצל
function whyNotMate(next) {
  const replies = next.moves({ verbose: true });
  const [checker] = next.attackers(kingSquare(next));
  const capture = replies.find((reply) => reply.to === checker);
  if (capture) {
    return `זה שח, אבל היריב יכול לקחת את ה${PIECE_NAMES[capture.captured]} שנתן אותו.`;
  }
  const escape = replies.find((reply) => reply.piece === 'k');
  if (escape) return `זה שח, אבל המלך יכול לברוח ל-${isolate(escape.to)}.`;
  return 'זה שח, אבל היריב יכול לחסום אותו.';
}

function kingSquare(chess) {
  return chess.findPiece({ type: 'k', color: chess.turn() })[0];
}

// כל המהלכים שפותרים את החידה. הראשון משמש לרמז על הלוח
export function solutions(puzzle) {
  return new Chess(puzzle.fen).moves({ verbose: true })
    .map(({ from, to, promotion }) => ({ from, to, promotion }))
    .filter((move) => attemptMove(puzzle, move).solved);
}
