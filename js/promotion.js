// חלון בחירת כלי בהכתרה
import { PIECE_NAMES } from './board.js';

const CHOICES = ['q', 'r', 'b', 'n'];

// פותח את החלון, ומחזיר את הכלי שנבחר ('q', 'r', 'b', 'n') או null אם ביטלו.
export function askPromotion(dialog, color) {
  dialog.querySelector('.choices').replaceChildren(...CHOICES.map((type) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.value = type;
    button.addEventListener('click', () => dialog.close(type));
    const img = document.createElement('img');
    img.src = `pieces/${color}${type}.webp`;
    img.alt = '';
    img.className = color;
    button.append(img, PIECE_NAMES[type]);
    return button;
  }));

  dialog.querySelector('.cancel').onclick = () => dialog.close('');

  return new Promise((resolve) => {
    dialog.returnValue = '';
    dialog.addEventListener('close', () => {
      resolve(CHOICES.includes(dialog.returnValue) ? dialog.returnValue : null);
    }, { once: true });
    dialog.showModal();
  });
}
