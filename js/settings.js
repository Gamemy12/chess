// מחבר את התיבות שבחלון ההגדרות לאובייקט אחד, וקורא ל-onChange אחרי כל שינוי.
// saved: ערכים שנשמרו בפעם הקודמת. מה שחסר נשאר כמו שכתוב בדף.
export function connectSettings(dialog, saved, onChange) {
  const showMoves = dialog.querySelector('#show-moves');
  const rotateBoard = dialog.querySelector('#rotate-board');
  showMoves.checked = saved.showMoves ?? showMoves.checked;
  rotateBoard.checked = saved.rotateBoard ?? rotateBoard.checked;
  dialog.addEventListener('change', () => onChange());
  return {
    get showMoves() { return showMoves.checked; },
    get rotateBoard() { return rotateBoard.checked; },
  };
}
