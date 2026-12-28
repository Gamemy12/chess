// מסך החידה: לוח, משימה, תגובה לכל מהלך ומעבר לחידה הבאה.
import { Attempt } from './attempt.js';
import { createBoard } from './board.js';
import { askPromotion } from './promotion.js';
import { LEVELS } from './puzzles.js';
import { soundFor } from './sound.js';
import { tap } from './tap.js';

const SHOW_WRONG = 1500; // כמה זמן המהלך השגוי נשאר על הלוח, כדי לראות מה קרה
const TITLES = { hint: 'רמז:', wrong: 'לא הפעם.', solved: 'כל הכבוד!' };

// showMoves: פונקציה שמחזירה אם לסמן מהלכים. playSound: מנגנת צליל, אם לא מושתק.
// onExit: נקראת כשחוזרים. מחזיר פונקציה שפותחת את המסך בחידה מסוימת.
export function connectPuzzles(screen, promotionDialog, { showMoves, playSound, onExit }) {
  const find = (selector) => screen.querySelector(selector);
  const box = find('.lesson');
  const helpButton = find('.help-me');
  const nextButton = find('.next');
  const stars = find('.stars');

  let level = 0;
  let number = 0;
  let attempt = null;
  let selected = null;
  let timer = null;

  const drawBoard = createBoard(find('.board'), async (square) => {
    if (attempt.solved) return;
    takeBack(); // לא חייבים לחכות: נגיעה מחזירה את הכלי מיד
    const result = tap(attempt.game, selected, square);
    let piece;
    if (result.move?.promotion) piece = await askPromotion(promotionDialog, attempt.game.turn);
    selected = result.selected;
    if (result.move && piece !== null) playMove({ ...result.move, promotion: piece });
    else render();
  });

  function playMove(move) {
    const { game } = attempt;
    const capture = game.legalMoves(move.from).find(({ to }) => to === move.to).capture;
    attempt.play(move);
    playSound(attempt.solved ? 'end' : soundFor({}, capture));
    if (attempt.wrong) {
      timer = setTimeout(() => {
        takeBack();
        render();
      }, SHOW_WRONG);
    }
    render();
    if (attempt.solved) nextButton.focus({ preventScroll: true });
  }

  function takeBack() {
    clearTimeout(timer);
    attempt.takeBack();
  }

  function render() {
    const { name, puzzles } = LEVELS[level];
    const { game, message, solved } = attempt;
    drawBoard(game, selected, {
      showMoves: showMoves(),
      flipped: puzzles[number].fen.includes(' b '), // מי שפותר תמיד למטה
      hint: attempt.wrong ? null : attempt.shownMove,
    });
    find('h1').textContent = `${name}: ${number + 1} מתוך ${puzzles.length}`;
    find('.task').textContent = puzzles[number].task;
    box.dataset.rating = { wrong: 'mistake', solved: 'good' }[message?.kind] ?? '';
    find('.feedback').hidden = !message;
    find('.feedback strong').textContent = message ? TITLES[message.kind] : '';
    find('.feedback span').textContent = message?.text ?? '';
    stars.hidden = !solved;
    stars.textContent = '★'.repeat(attempt.stars) + '☆'.repeat(3 - attempt.stars);
    stars.ariaLabel = `${attempt.stars} כוכבים מתוך 3`;
    helpButton.hidden = !attempt.canHint;
    helpButton.textContent = attempt.hinted ? 'הראה לי את המהלך' : 'רמז';
    nextButton.hidden = !solved;
    nextButton.textContent = nextLabel();
  }

  function nextLabel() {
    if (number + 1 < LEVELS[level].puzzles.length) return 'לחידה הבאה';
    return level + 1 < LEVELS.length ? 'לרמה הבאה' : 'סיום';
  }

  function open(newLevel, newNumber) {
    clearTimeout(timer);
    level = newLevel;
    number = newNumber;
    attempt = new Attempt(LEVELS[level].puzzles[number]);
    selected = null;
    screen.hidden = false;
    render();
    scrollTo(0, 0);
  }

  function close() {
    clearTimeout(timer);
    screen.hidden = true;
    onExit();
  }

  find('.back').addEventListener('click', close);
  helpButton.addEventListener('click', () => {
    clearTimeout(timer);
    selected = null;
    attempt.hint();
    render();
  });
  nextButton.addEventListener('click', () => {
    if (number + 1 < LEVELS[level].puzzles.length) open(level, number + 1);
    else if (level + 1 < LEVELS.length) open(level + 1, 0);
    else close();
  });

  return open;
}
