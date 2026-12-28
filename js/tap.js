// מה עושה נגיעה במשבצת. selected היא המשבצת שנבחרה קודם, או null.
// מחזיר את הבחירה החדשה, ואם צריך לבצע מהלך גם אותו: { from, to, promotion }
export function tap(game, selected, square) {
  const move = selected && game.legalMoves(selected).find((m) => m.to === square);
  if (move) {
    return { selected: null, move: { from: selected, to: square, promotion: move.promotion } };
  }
  // נגיעה בכלי אחר של אותו שחקן מחליפה בחירה. כל נגיעה אחרת מבטלת אותה.
  const own = game.pieceAt(square)?.color === game.turn && !game.status().over;
  return { selected: own && square !== selected ? square : null, move: null };
}
