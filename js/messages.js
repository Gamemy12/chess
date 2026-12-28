// ההודעה שמופיעה מעל הלוח.
// status מגיע מ-game.status(), turn הוא מי שתורו, names הם { w, b } ויכולים להיות ריקים.
// thinking: האם המחשב חושב עכשיו.
const COLORS = { w: 'לבן', b: 'שחור' };

// התווים הנסתרים שומרים על סדר נכון כששם באנגלית מופיע בתוך משפט בעברית
const isolate = (name) => `\u2068${name}\u2069`;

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
