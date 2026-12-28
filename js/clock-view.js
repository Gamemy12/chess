// מציג שני שעונים: של השחקן שלמעלה ושל השחקן שלמטה, לפי כיוון הלוח.
import { formatTime } from './clock.js';

const COLOR_NAMES = { w: 'לבן', b: 'שחור' };

export function createClockView(top, bottom) {
  // clock הוא null במשחק בלי שעון, ואז השעונים מוסתרים
  return function render(clock, names, flipped) {
    const colors = flipped ? ['w', 'b'] : ['b', 'w'];
    [top, bottom].forEach((element, index) => {
      element.hidden = !clock;
      if (!clock) return;
      const color = colors[index];
      element.dataset.color = color;
      element.classList.toggle('running', clock.running === color);
      setText(element.querySelector('.player'), names[color] || COLOR_NAMES[color]);
      setText(element.querySelector('.time'), formatTime(clock.left(color)));
    });
  };
}

// נקרא כמה פעמים בשנייה, ולכן נוגעים במסך רק כשהטקסט באמת השתנה
function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}
