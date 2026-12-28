// מסך המסלול: רשימת הרמות, מה כבר נפתר ומאיפה ממשיכים.
import { MAX_STARS } from './progress.js';
import { COMING_SOON, LEVELS } from './puzzles.js';

// onLevel: נקראת עם מספר הרמה שבחרו. מחזיר { open(message), close }.
export function connectJourney(screen, progress, { onLevel, onExit }) {
  const list = screen.querySelector('.levels');
  const news = screen.querySelector('.news');

  function row({ name, topic }, index) {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    const available = index < LEVELS.length;
    const open = available && progress.isOpen(index);
    const done = available && progress.isDone(index);
    button.disabled = !open;
    button.dataset.state = done ? 'done' : open ? 'open' : 'locked';
    const text = (className, content) => {
      const span = document.createElement('span');
      span.className = className;
      span.textContent = content;
      return span;
    };
    const solved = available ? progress.solved(index) : 0;
    button.append(
      text('level-name', `${index + 1}. ${name}`),
      text('level-state', !available ? 'בקרוב' : done ? '✓ הושלם' : !open ? '🔒 נעול' : solved ? 'להמשיך' : 'להתחיל'),
      text('topic', topic),
    );
    if (open) {
      const total = LEVELS[index].puzzles.length;
      button.append(text('count', `${solved} מתוך ${total} חידות · ★ ${progress.stars(index)} מתוך ${total * MAX_STARS}`));
      button.addEventListener('click', () => onLevel(index));
    }
    item.append(button);
    return item;
  }

  screen.querySelector('.back').addEventListener('click', () => {
    screen.hidden = true;
    onExit();
  });

  return {
    // message: מה חדש, למשל שנפתחה רמה. אפשר בלי
    open(message = '') {
      list.replaceChildren(...[...LEVELS, ...COMING_SOON].map(row));
      news.textContent = message;
      news.hidden = !message;
      screen.hidden = false;
      scrollTo(0, 0);
    },
    close() {
      screen.hidden = true;
    },
  };
}
