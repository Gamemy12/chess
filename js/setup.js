// חלון "משחק חדש": בחירת יריב, רמה, צבע, שמות, מצב לימוד ושעון.
// הבחירות נשארות בחלון, כך שבמשחק הבא לא צריך לבחור שוב.
import { openDialog } from './dialog.js';

export const COMPUTER_NAME = 'המחשב';

// מסדר את הבחירות למשחק: { level, human, names, minutes, learn }.
// human הוא הצבע של השחקן מול המחשב. במשחק לשניים level ו-human הם null.
// minutes הוא הזמן לכל שחקן, או 0 למשחק בלי שעון.
// learn הוא מצב לימוד: רק נגד המחשב, ותמיד בלי שעון, כדי שיהיה זמן לקרוא.
export function createSetup({ mode, level, color, name, white, black, minutes, learn }) {
  if (mode === 'two') {
    return { level: null, human: null, names: { w: white.trim(), b: black.trim() }, minutes, learn: false };
  }
  const names = { w: COMPUTER_NAME, b: COMPUTER_NAME };
  names[color] = name.trim();
  return { level, human: color, names, minutes: learn ? 0 : minutes, learn };
}

// מחזיר את ההגדרות של המשחק החדש, או null אם ביטלו.
export async function askSetup(dialog) {
  const field = (id) => dialog.querySelector(`#${id}`);
  const chosen = (group) => dialog.querySelector(`input[name="${group}"]:checked`).value;

  const showMode = () => {
    field('computer-options').hidden = chosen('mode') !== 'computer';
    field('two-options').hidden = chosen('mode') !== 'two';
    field('clock-options').hidden = chosen('mode') === 'computer' && field('learn').checked;
  };
  dialog.onchange = showMode;
  showMode();

  field('swap-names').onclick = (event) => {
    event.stopPropagation(); // הכפתור הזה לא סוגר את החלון
    const [white, black] = [field('name-w'), field('name-b')];
    [white.value, black.value] = [black.value, white.value];
  };
  dialog.onkeydown = (event) => {
    // Enter בשדה שם סוגר את המקלדת בטלפון
    if (event.key === 'Enter' && event.target.matches('.name')) event.target.blur();
  };

  if ((await openDialog(dialog)) !== 'start') return null;
  return createSetup({
    mode: chosen('mode'),
    level: chosen('level'),
    color: chosen('color'),
    name: field('name-human').value,
    white: field('name-w').value,
    black: field('name-b').value,
    minutes: Number(chosen('minutes')),
    learn: field('learn').checked,
  });
}
