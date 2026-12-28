// ההודעה שמופיעה מעל הלוח. status מגיע מ-game.status(), ו-turn הוא מי שתורו.
const PLAYERS = { w: 'הלבן', b: 'השחור' };

export function statusText(status, turn) {
  switch (status.reason) {
    case 'checkmate':
      return `מט! ${PLAYERS[status.winner]} ניצח`;
    case 'stalemate':
      return `תיקו: פט, ל${PLAYERS[turn].slice(1)} אין מהלך חוקי`;
    case 'insufficient':
      return 'תיקו: אין מספיק כלים לתת מט';
    case 'threefold':
      return 'תיקו: אותה עמדה חזרה 3 פעמים';
    case 'fifty':
      return 'תיקו: 50 מהלכים בלי הכאה או רגלי';
    default:
      return `${status.check ? 'שח! ' : ''}תור ${PLAYERS[turn]}`;
  }
}
