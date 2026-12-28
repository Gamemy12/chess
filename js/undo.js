// כפתור הביטול: כמה מהלכים להחזיר בכל לחיצה.
// human הוא הצבע של השחקן מול המחשב, או null במשחק לשניים.

// נגד המחשב אפשר לבטל רק אם השחקן כבר הזיז משהו. הפתיחה של המחשב לבדה לא נחשבת.
// אחרי שנגמר הזמן אין ביטול, כי הביטול לא מחזיר זמן.
export function canUndo(game, human) {
  if (['time', 'timeDraw'].includes(game.status().reason)) return false;
  return game.moveCount > (human === 'b' ? 1 : 0);
}

// בשניים חוזר מהלך אחד. נגד המחשב חוזרים עד שהתור של השחקן:
// שני מהלכים אם המחשב כבר ענה, ואחד אם הוא עוד חושב או קיבל מט.
export function undoTurn(game, human) {
  if (!canUndo(game, human)) return;
  do game.undo();
  while (human && game.turn !== human);
}
