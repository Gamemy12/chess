// מסך המסלול: רשימת הרמות, מה כבר נפתר ומאיפה ממשיכים.
import { MAX_STARS } from './progress.js';
import { COMING_SOON, LEVELS } from './puzzles.js';

// onLevel, onExam: נקראות עם מספר הרמה שבחרו. מחזיר { open(message), close }.
export function connectJourney(screen, progress, { onLevel, onExam, onExit }) {
  const list = screen.querySelector('.levels');
  const news = screen.querySelector('.news');

  function row({ name, topic }, index) {
    const item = document.createElement('li');
    const button = document.createElement('button');
    const { state, label } = stateOf(index);
    button.type = 'button';
    button.disabled = state === 'locked';
    button.dataset.state = state;
    button.append(
      span('level-name', `${index + 1}. ${name}`),
      span('level-state', label),
      span('topic', topic),
    );
    item.append(button);
    if (button.disabled) return item;

    const total = LEVELS[index].puzzles.length;
    button.append(span('count', `${progress.solved(index)} מתוך ${total} חידות · ★ ${progress.stars(index)} מתוך ${total * MAX_STARS}`));
    button.addEventListener('click', () => onLevel(index));
    if (progress.canSkip(index)) {
      const skip = document.createElement('button');
      skip.type = 'button';
      skip.className = 'skip';
      skip.textContent = `קל לך? מבחן של 3 חידות פותח את רמת ${LEVELS[index + 1].name}`;
      skip.addEventListener('click', () => onExam(index));
      item.append(skip);
    }
    return item;
  }

  function stateOf(index) {
    if (index >= LEVELS.length) return { state: 'locked', label: 'בקרוב' };
    if (progress.isDone(index)) return { state: 'done', label: '✓ הושלם' };
    if (!progress.isOpen(index)) return { state: 'locked', label: '🔒 נעול' };
    if (progress.isPassed(index)) return { state: 'passed', label: '✓ עברת במבחן' };
    return { state: 'open', label: progress.solved(index) ? 'להמשיך' : 'להתחיל' };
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

function span(className, content) {
  const element = document.createElement('span');
  element.className = className;
  element.textContent = content;
  return element;
}
