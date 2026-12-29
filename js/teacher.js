// המורה: מסביר בעברית למה מהלך טוב או חלש.
// קודם מוצאים עובדות שנבדקות על הלוח, ורק אחר כך הופכים אותן למשפטים.
// לכן לא מוצגת סיבה שלא נכונה לעמדה.
import { Chess } from '../vendor/chess.js';
import { PIECE_NAMES } from './board.js';
import { isolate } from './messages.js';

const VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const CENTER = ['d4', 'e4', 'd5', 'e5'];
const HOME = { w: { n: ['b1', 'g1'], b: ['c1', 'f1'] }, b: { n: ['b8', 'g8'], b: ['c8', 'f8'] } };
const OPENING_MOVES = 12;
const MAX_REASONS = 2;
const MORE_MOVES = 3; // מכמה מהלכים נוספים אומרים שהכלי נעשה פעיל יותר

// כמה מפסידים במהלך, ביחידות של המחשב (100 = רגלי)
const GOOD_LOSS = 30;
const MISTAKE_LOSS = 150;
const BIG_MISTAKE_LOSS = 300;
const STILL_WINNING = 700; // מי שמוביל בהרבה לא צריך הערה על כל דבר קטן
const FORCED_MATE = 50000;

// ---------- עובדות על הלוח ----------

const other = (color) => (color === 'w' ? 'b' : 'w');

// אותה עמדה, אבל בתור של הצד השני. כך בודקים מה הוא מאיים לעשות
function passTurn(chess) {
  const fields = chess.fen().split(' ');
  fields[1] = other(fields[1]);
  fields[3] = '-';
  return new Chess(fields.join(' '));
}

function after(chess, move) {
  const copy = new Chess(chess.fen());
  return { copy, played: copy.move(move) };
}

// כמה מרוויח מי שתורו אם יתחיל להכות במשבצת, כששני הצדדים יכולים להפסיק בכל רגע.
// משתמש רק במהלכים חוקיים, ולכן כלי מרותק לא נספר כמגן.
function gainAt(chess, square) {
  let best = 0;
  // רק המהלכים של הכלים שתוקפים את המשבצת: רשימת כל המהלכים איטית בטלפון
  const moves = chess.attackers(square, chess.turn())
    .flatMap((from) => chess.moves({ square: from, verbose: true }));
  for (const move of moves) {
    if (move.to !== square || !move.captured) continue;
    const promoted = move.promotion ? VALUES[move.promotion] - 1 : 0;
    chess.move(move);
    best = Math.max(best, VALUES[move.captured] + promoted - gainAt(chess, square));
    chess.undo();
  }
  return best;
}

// הכלים שמי שתורו יכול לקחת ברווח, מהרווח הגדול לקטן: [{ type, square, gain }]
export function targets(chess) {
  const squares = new Set(
    chess.moves({ verbose: true }).filter((m) => m.captured && !m.isEnPassant()).map((m) => m.to),
  );
  return [...squares]
    .map((square) => ({ type: chess.get(square).type, square, gain: gainAt(chess, square) }))
    .filter(({ gain }) => gain > 0)
    .sort((a, b) => b.gain - a.gain || VALUES[b.type] - VALUES[a.type]);
}

// מט במהלך אחד למי שתורו, או undefined
function mateInOne(chess) {
  return chess.moves({ verbose: true }).find((move) => move.san.endsWith('#'));
}

const at = (list, square) => list.find((item) => item.square === square);

function isEndgame(chess) {
  const pieces = chess.board().flat().filter((p) => p && p.type !== 'p');
  return pieces.reduce((sum, { type }) => sum + VALUES[type], 0) <= 26;
}

const fromCenter = (square) => Math.max(
  Math.abs(square.charCodeAt(0) - 97 - 3.5),
  Math.abs(Number(square[1]) - 4.5),
);

// כל מה שטוב במהלך, מהחשוב לפחות חשוב. chess הוא העמדה שלפני המהלך.
export function goodFacts(chess, move) {
  const us = chess.turn();
  const { copy: next, played } = after(chess, move);
  const { from, to, piece } = played;
  if (next.isCheckmate()) return [{ kind: 'mate' }];

  const facts = [];
  const add = (kind, details) => facts.push({ kind, ...details });
  const inCheck = chess.isCheck();
  const givesCheck = next.isCheck();
  const lossAtTarget = gainAt(next, to); // כמה היריב מרוויח אם יכה בכלי שזז
  const safe = lossAtTarget === 0;

  if (played.promotion && safe) add('promotion', { type: played.promotion });
  if (played.captured) {
    const canRecapture = next.moves({ verbose: true }).some((m) => m.to === to && m.captured);
    const net = VALUES[played.captured] - lossAtTarget;
    const details = { type: played.captured, by: piece };
    if (!canRecapture) add('winsFree', details);
    else if (net > 0) add('wins', details);
    else if (net === 0 && VALUES[piece] === VALUES[played.captured]) add('trade', details);
  }
  if (inCheck) add('escapesCheck');

  // מה היה בסכנה קודם, ומה בסכנה עכשיו. כשיש שח ההשוואה מטעה, כי רוב ההכאות אסורות
  if (!inCheck && !givesCheck) {
    const before = targets(passTurn(chess));
    const now = targets(next);
    if (at(before, from) && safe) add('saves', { type: piece, square: from });
    const helped = before.find(({ square }) => (
      square !== from && next.get(square)?.color === us && !at(now, square)));
    if (helped) add('protects', { type: helped.type, square: helped.square });
  }
  if (!givesCheck && safe) {
    const threats = passTurn(next);
    if (mateInOne(threats) && !mateInOne(chess)) add('threatensMate');
    const known = targets(chess);
    const fresh = targets(threats).filter(({ square, type }) => type !== 'p' && !at(known, square));
    if (fresh.length > 1) {
      add('fork', { items: fresh.slice(0, 2).map(({ type, square }) => ({ type, square })) });
    } else if (fresh.length) add('threatens', { type: fresh[0].type, square: fresh[0].square });
  }
  if (givesCheck) {
    // שח שתוקף באותו זמן גם כלי לא מוגן, או כלי יקר יותר
    const attacked = safe && next.board().flat().find((p) => p && p.color !== us && p.type !== 'k'
      && next.attackers(p.square, us).includes(to)
      && (VALUES[p.type] > VALUES[piece]
        || (p.type !== 'p' && !next.attackers(p.square, p.color).length)));
    if (attacked) add('checkAndAttack', { type: attacked.type, square: attacked.square });
    else add('check');
  }
  if (played.isKingsideCastle() || played.isQueensideCastle()) add('castles');

  if (chess.moveNumber() <= OPENING_MOVES && safe) {
    if (HOME[us][piece]?.includes(from)) add('develops', { type: piece });
    if (piece === 'p' && CENTER.includes(to)) add('takesCenter');
    const guarded = CENTER.filter((square) => next.attackers(square, us).includes(to));
    if ('nb'.includes(piece) && guarded.length > 1) add('guardsCenter', { type: piece });
  }
  const rank = us === 'w' ? Number(to[1]) : 9 - Number(to[1]);
  if (piece === 'p' && rank >= 6 && rank < 8 && safe) add('advances', { left: 8 - rank });
  if (piece === 'r' && safe && from[0] !== to[0] && !fileHasPawn(next, to[0])) add('openFile');
  if (piece === 'k' && !inCheck && isEndgame(next) && fromCenter(to) < fromCenter(from)) {
    add('kingToCenter');
  }
  if (!inCheck && !givesCheck && safe) {
    const free = passTurn(next);
    const moves = (board, square) => board.moves({ square }).length;
    if ('nbrq'.includes(piece) && moves(free, to) - moves(chess, from) >= MORE_MOVES) {
      add('moreActive', { type: piece });
    }
    const [opened] = next.board().flat()
      .filter((p) => p?.color === us && p.square !== to && 'brq'.includes(p.type))
      .map(({ type, square }) => ({ type, square, more: moves(free, square) - moves(chess, square) }))
      .filter(({ more }) => more >= MORE_MOVES)
      .sort((a, b) => b.more - a.more);
    if (opened && !played.isKingsideCastle() && !played.isQueensideCastle()) {
      add('opens', { type: opened.type, square: opened.square });
    }
  }
  return facts;
}

function fileHasPawn(chess, file) {
  return [2, 3, 4, 5, 6, 7].some((rank) => chess.get(file + rank)?.type === 'p');
}

// מה רע במהלך שבוצע, בהשוואה למהלך העדיף best. מחזיר עובדה אחת, או null.
// loss: כמה הפסידו. עובדה נכונה שמסבירה רק חלק קטן מההפסד לא מוצגת, כי היא לא העיקר.
// reply: התשובה הטובה של היריב.
export function badFact(chess, played, { best, loss, reply }) {
  const explainsLoss = (gain) => gain * 100 >= loss / 2;
  if (mateInOne(chess)) return { kind: 'missedMate' };
  const { copy: next, played: done } = after(chess, played);
  const { copy: instead, played: better } = after(chess, best);
  if (mateInOne(next) && !mateInOne(instead)) {
    return { kind: 'allowsMate', square: mateInOne(next).to, type: mateInOne(next).piece };
  }
  if (next.isStalemate()) return { kind: 'stalemate' };

  const [worst] = targets(next);
  const [worstInstead] = targets(instead);
  if (worst && explainsLoss(worst.gain) && worst.gain > (worstInstead?.gain ?? 0)) {
    const { type, square } = worst;
    if (square === done.to) return { kind: 'movedIntoDanger', type, square };
    const was = !chess.isCheck() && at(targets(passTurn(chess)), square);
    return { kind: was ? 'leftInDanger' : 'nowInDanger', type, square };
  }
  if (better.captured) {
    const net = VALUES[better.captured] - gainAt(instead, better.to);
    const got = done.captured ? VALUES[done.captured] - gainAt(next, done.to) : 0;
    if (explainsLoss(net - got) && net > got && !better.isEnPassant()) {
      return { kind: 'missedCapture', type: better.captured, square: better.to };
    }
  }
  if (reply) {
    const facts = goodFacts(next, reply).filter(({ kind }) => STRONG.includes(kind));
    if (facts.length) return { kind: 'reply', move: describe(next, reply), fact: facts[0] };
  }
  return null;
}
const STRONG = ['promotion', 'winsFree', 'wins', 'threatensMate', 'fork', 'checkAndAttack', 'threatens'];

// ---------- ניסוח ----------

const the = (type) => `ה${PIECE_NAMES[type]}`;
const where = (square) => `ב-${isolate(square)}`;
const was = (type) => (type === 'q' ? 'הייתה' : 'היה');
const it = (type) => (type === 'q' ? 'היא' : 'הוא');

// המשפטים על מהלך טוב מתאימים גם לתשובה של היריב, ולכן לא כתוב בהם "היריב"
const SENTENCES = {
  mate: () => 'זה מט, והמשחק נגמר בניצחון.',
  promotion: ({ type }) => `הרגלי הגיע לשורה האחרונה והופך ל${PIECE_NAMES[type]}.`,
  winsFree: ({ type }) => `לוקחים את ${the(type)}, ואי אפשר להכות בחזרה.`,
  wins: ({ type }) => `לוקחים את ${the(type)}. גם אחרי הכאה בחזרה, הרווח גדול מההפסד.`,
  trade: ({ type, by }) => (type === by
    ? `זו החלפה שווה: ${PIECE_NAMES[by]} תמורת ${PIECE_NAMES[type]}.`
    : `זו החלפה שווה: ${PIECE_NAMES[by]} תמורת ${PIECE_NAMES[type]}, ששווים אותו דבר.`),
  escapesCheck: () => 'המלך יוצא מהשח.',
  saves: ({ type, square }) => `${the(type)} ${where(square)} ${was(type)} בסכנה, ועכשיו ${it(type)} במקום בטוח.`,
  protects: ({ type, square }) => `המהלך מסיר את הסכנה מ${the(type)} ${where(square)}.`,
  threatensMate: () => 'המהלך מאיים לתת מט בתור הבא.',
  fork: ({ items: [a, b] }) => `המהלך מאיים על שני כלים בבת אחת: ${the(a.type)} ${where(a.square)} ו${the(b.type)} ${where(b.square)}.`,
  threatens: ({ type, square }) => `המהלך מאיים לקחת את ${the(type)} ${where(square)}.`,
  check: () => 'המהלך נותן שח, וחייבים להגיב עליו.',
  checkAndAttack: ({ type, square }) => `המהלך נותן שח, ובאותו זמן תוקף את ${the(type)} ${where(square)}.`,
  castles: () => 'ההצרחה מרחיקה את המלך מהמרכז ומכניסה את הצריח למשחק.',
  develops: ({ type }) => `${the(type)} יוצא מהשורה הראשונה ונכנס למשחק.`,
  takesCenter: () => 'הרגלי תופס מקום במרכז הלוח.',
  guardsCenter: ({ type }) => `מכאן ${the(type)} שולט על משבצות במרכז.`,
  advances: ({ left }) => (left === 1 ? 'לרגלי נשאר צעד אחד להכתרה.' : 'הרגלי מתקרב להכתרה.'),
  openFile: () => 'הצריח עובר לטור בלי רגלים, ושם הוא חזק יותר.',
  moreActive: ({ type }) => `מכאן ל${PIECE_NAMES[type]} יש יותר משבצות ללכת אליהן.`,
  opens: ({ type, square }) => `המהלך פותח דרך ל${PIECE_NAMES[type]} ${where(square)}.`,
  kingToCenter: () => 'בסוף המשחק כדאי לקרב את המלך למרכז.',

  missedMate: () => 'היה כאן מט במהלך אחד.',
  allowsMate: ({ type, square }) => `עכשיו היריב יכול לתת מט: ${the(type)} ל-${isolate(square)}.`,
  stalemate: () => 'ליריב לא נשאר מהלך חוקי, ולכן זה תיקו.',
  movedIntoDanger: ({ type, square }) => `היריב יכול לקחת את ${the(type)} ${where(square)} ולהרוויח.`,
  leftInDanger: ({ type, square }) => `${the(type)} ${where(square)} ${was(type)} בסכנה, והיריב עדיין יכול לקחת ${type === 'q' ? 'אותה' : 'אותו'}.`,
  nowInDanger: ({ type, square }) => `עכשיו היריב יכול לקחת את ${the(type)} ${where(square)} ולהרוויח.`,
  draw: () => 'המהלך הזה מסיים את המשחק בתיקו, אף על פי שהיה לך יתרון.',
  reply: ({ move, fact }) => `היריב יכול לענות: ${move}. ${sentence(fact)}`,
  missedCapture: ({ type, square }) => `היה אפשר לקחת את ${the(type)} ${where(square)} ולהרוויח.`,
};
export const sentence = (fact) => SENTENCES[fact.kind](fact);

const isCastling = (chess, { from, to }) => chess.get(from).type === 'k'
  && Math.abs(from.charCodeAt(0) - to.charCodeAt(0)) === 2;

// המהלך במילים. position: משחק של chess.js, או טקסט FEN
export function describe(position, move) {
  const chess = typeof position === 'string' ? new Chess(position) : position;
  if (isCastling(chess, move)) return `הצרחה, המלך ל-${isolate(move.to)}`;
  return `${the(chess.get(move.from).type)} מ-${isolate(move.from)} ל-${isolate(move.to)}`;
}

// רמז קטן, בלי לגלות את המהלך
export function nudge(chess, move) {
  if (isCastling(chess, move)) return 'כדאי לחשוב איך לשמור על המלך.';
  return `כדאי לחפש מהלך עם ${the(chess.get(move.from).type)}.`;
}

// המהלך המומלץ והסיבות לו
export function explain(chess, move) {
  const reasons = goodFacts(chess, move).slice(0, MAX_REASONS).map(sentence);
  if (!reasons.length) reasons.push('המחשב מעדיף את המהלך הזה, אבל אין לו סיבה אחת בולטת.');
  return `${describe(chess, move)}. ${reasons.join(' ')}`;
}

// על המשחק עצמו ולא על עותק, כי חזרה משולשת תלויה במהלכים הקודמים
function endsInDraw(chess, move) {
  chess.move(move);
  const draw = chess.isDraw() && !chess.isStalemate(); // לפט יש הסבר משלו
  chess.undo();
  return draw;
}

// משוב על מהלך שבוצע. comparison מגיע מ-compareMoves ב-engine.js.
// מחזיר { rating: 'good' | 'ok' | 'mistake', text }
export function review(chess, played, comparison) {
  const { best, loss, score } = comparison;
  const missedMate = mateInOne(chess) && !after(chess, played).copy.isCheckmate();
  const mistake = missedMate || loss >= (score < STILL_WINNING ? MISTAKE_LOSS : BIG_MISTAKE_LOSS);
  if (mistake && !missedMate && loss > FORCED_MATE && score >= STILL_WINNING) {
    return { rating: 'ok', text: 'היתרון נשמר, אבל היה אפשר להגיע למט מהר יותר.' };
  }
  if (mistake) {
    const bad = !missedMate && endsInDraw(chess, played) && score + loss >= MISTAKE_LOSS
      ? { kind: 'draw' }
      : badFact(chess, played, comparison);
    const why = bad ? sentence(bad) : 'לפי החישוב של המחשב, המהלך הזה מחליש את העמדה.';
    const reason = goodFacts(chess, best).slice(0, 1).map(sentence).join('');
    return { rating: 'mistake', text: `${why} עדיף היה: ${describe(chess, best)}. ${reason}`.trim() };
  }
  const reasons = goodFacts(chess, played).slice(0, MAX_REASONS).map(sentence);
  const rating = loss <= GOOD_LOSS ? 'good' : 'ok';
  if (!reasons.length) {
    reasons.push(rating === 'good' ? 'אין מהלך שטוב ממנו בהרבה.' : 'זו לא טעות, אבל היו גם מהלכים טובים יותר.');
  }
  return { rating, text: reasons.join(' ') };
}
