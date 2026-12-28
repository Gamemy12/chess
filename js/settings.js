// מחבר את התיבות שבחלון ההגדרות לאובייקט אחד, וקורא ל-onChange אחרי כל שינוי.
export function connectSettings(dialog, onChange) {
  const showMoves = dialog.querySelector('#show-moves');
  const rotateBoard = dialog.querySelector('#rotate-board');
  dialog.addEventListener('change', () => onChange());
  return {
    get showMoves() { return showMoves.checked; },
    get rotateBoard() { return rotateBoard.checked; },
  };
}
