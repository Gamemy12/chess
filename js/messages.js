import { PIECE_NAMES } from './board.js';

// ההודעה שמופיעה מעל הלוח.
// status מגיע מ-game.status(), turn הוא מי שתורו, names הם { w, b } ויכולים להיות ריקים.
// thinking: האם המחשב חושב עכשיו.
const COLORS = { w: 'לבן', b: 'שחור' };

// התווים הנסתרים שומרים על סדר נכון כששם באנגלית מופיע בתוך משפט בעברית
export const isolate = (name) => `\u2068${name}\u2069`;

export function statusText(status, turn, names = {}, thinking = false) {
  const full = (color) => (names[color]
    ? `${isolate(names[color])} (${COLORS[color]})`
    : `ה${COLORS[color]}`);

  switch (status.reason) {
    case 'checkmate':
      return names[status.winner]
        ? `מט! הניצחון של ${full(status.winner)}`
        : `מט! ${full(status.winner)} ניצח`;
    case 'time':
      return names[status.winner]
        ? `נגמר הזמן! הניצחון של ${full(status.winner)}`
        : `נגמר הזמן! ${full(status.winner)} ניצח`;
    case 'timeDraw':
      return 'תיקו: נגמר הזמן מול מלך בודד';
    case 'stalemate':
      return names[turn]
        ? `תיקו: פט, ${isolate(names[turn])} בלי מהלך חוקי`
        : `תיקו: פט, ל${COLORS[turn]} אין מהלך חוקי`;
    case 'insufficient':
      return 'תיקו: אין מספיק כלים לתת מט';
    case 'threefold':
      return 'תיקו: אותה עמדה חזרה 3 פעמים';
    case 'fifty':
      return 'תיקו: 50 מהלכים בלי הכאה או רגלי';
    default:
      return (status.check ? 'שח! ' : '') + (thinking ? 'המחשב חושב...' : `תור ${full(turn)}`);
  }
}

// טקסט הרמז. hint הוא 'thinking', 'failed', או המהלך המומלץ: { from, to, promotion }.
// type הוא סוג הכלי שעומד לזוז.
export function hintText(hint, type) {
  if (hint === 'thinking') return 'מחפש רמז...';
  if (hint === 'failed') return 'לא נמצא רמז, אפשר לנסות שוב';
  const { from, to, promotion } = hint;
  // רק בהצרחה המלך זז שתי משבצות הצידה
  const castling = type === 'k' && Math.abs(from.charCodeAt(0) - to.charCodeAt(0)) === 2;
  if (castling) return `רמז: הצרחה, המלך ל-${isolate(to)}`;
  const move = `רמז: ה${PIECE_NAMES[type]} מ-${isolate(from)} ל-${isolate(to)}`;
  return promotion ? `${move}, ולהפוך ל${PIECE_NAMES[promotion]}` : move;
}
