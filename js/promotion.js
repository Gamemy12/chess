// חלון בחירת כלי בהכתרה
import { PIECE_NAMES } from './board.js';
import { openDialog } from './dialog.js';

const CHOICES = ['q', 'r', 'b', 'n'];

// פותח את החלון, ומחזיר את הכלי שנבחר ('q', 'r', 'b', 'n') או null אם ביטלו.
export async function askPromotion(dialog, color) {
  dialog.querySelector('.choices').replaceChildren(...CHOICES.map((type) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.value = type;
    const img = document.createElement('img');
    img.src = `pieces/${color}${type}.webp`;
    img.alt = '';
    img.className = color;
    button.append(img, PIECE_NAMES[type]);
    return button;
  }));
  return (await openDialog(dialog)) || null;
}
