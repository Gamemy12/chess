// חלון "מי משחק?". מחזיר { w, b } עם השמות (אולי ריקים), או null אם ביטלו.
// השמות נשארים בשדות, כך שבמשחק הבא לא צריך להקליד שוב.
import { openDialog } from './dialog.js';

export async function askPlayers(dialog) {
  const white = dialog.querySelector('#name-w');
  const black = dialog.querySelector('#name-b');

  dialog.querySelector('#swap-names').onclick = (event) => {
    event.stopPropagation(); // הכפתור הזה לא סוגר את החלון
    [white.value, black.value] = [black.value, white.value];
  };
  for (const input of [white, black]) {
    input.onkeydown = (event) => {
      if (event.key === 'Enter') input.blur(); // סוגר את המקלדת בטלפון
    };
  }

  if ((await openDialog(dialog)) !== 'start') return null;
  return { w: white.value.trim(), b: black.value.trim() };
}
