// מסך החידה: הסבר בתחילת רמה, חידות ברצף, ומבחן דילוג.
import { Attempt } from './attempt.js';
import { createBoard } from './board.js';
import { Game } from './game.js';
import { examPuzzles, MAX_STARS } from './progress.js';
import { askPromotion } from './promotion.js';
import { LEVELS } from './puzzles.js';
import { soundFor } from './sound.js';
import { tap } from './tap.js';

const SHOW_WRONG = 1500; // כמה זמן המהלך השגוי נשאר על הלוח, כדי לראות מה קרה
const REPLY_DELAY = 1000; // כמה זמן היריב מחכה לפני שהוא עונה
const TITLES = { hint: 'רמז:', wrong: 'לא הפעם.', step: 'נכון!', solved: 'כל הכבוד!' };

// progress: ההתקדמות, נשמרת כאן אחרי כל פתרון.
// showMoves: פונקציה שמחזירה אם לסמן מהלכים. playSound: מנגנת צליל, אם לא מושתק.
// onExit: נקראת כשחוזרים למסלול, עם הודעה אם יש מה לספר.
// מחזיר { openLevel, openExam }, ושתיהן מקבלות מספר רמה.
export function connectPuzzles(screen, promotionDialog, { progress, showMoves, playSound, onExit }) {
  const find = (selector) => screen.querySelector(selector);
  const box = find('.lesson');
  const helpButton = find('.help-me');
  const nextButton = find('.next');
  const stars = find('.stars');

  let level = 0;
  let mode = 'learn'; // 'learn', 'replay' (חוזרים על רמה שהושלמה) או 'exam'
  let puzzles = []; // החידות של הרמה, או של המבחן
  let number = 0;
  let attempt = null; // null בזמן ההסבר שבתחילת הרמה
  let selected = null;
  let timer = null;
  let saved = true;

  // במבחן טעות אחת מסיימת אותו
  const failed = () => mode === 'exam' && attempt?.message?.kind === 'wrong';

  const drawBoard = createBoard(find('.board'), async (square) => {
    if (!attempt || attempt.solved || attempt.replying || failed()) return;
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
    if (attempt.solved) save();
    playSound(attempt.solved ? 'end' : soundFor({}, capture));
    if (attempt.wrong) {
      timer = setTimeout(() => {
        takeBack();
        render();
      }, SHOW_WRONG);
    }
    if (attempt.replying) {
      timer = setTimeout(() => {
        const pieces = game.pieceCount;
        attempt.reply();
        playSound(soundFor(game.status(), game.pieceCount < pieces));
        render();
      }, REPLY_DELAY);
    }
    render();
    if (!nextButton.hidden) nextButton.focus({ preventScroll: true });
  }

  function save() {
    if (mode !== 'exam') saved = progress.record(puzzles[number], attempt.stars);
    else if (number + 1 === puzzles.length) saved = progress.pass(level);
  }

  function takeBack() {
    clearTimeout(timer);
    attempt.takeBack();
  }

  function render() {
    if (attempt) renderPuzzle();
    else renderIntro();
  }

  function renderIntro() {
    const { name, topic, intro } = LEVELS[level];
    drawBoard(new Game(intro.fen), null, { showMoves: false, flipped: false, hint: intro.move });
    show({ title: `רמת ${name}`, task: `${topic}.`, text: intro.text, next: 'לחידה הראשונה' });
  }

  function renderPuzzle() {
    const { game, message, solved } = attempt;
    const { fen, task } = puzzles[number];
    const exam = mode === 'exam';
    drawBoard(game, selected, {
      showMoves: showMoves(),
      flipped: fen.includes(' b '), // מי שפותר תמיד למטה
      hint: attempt.wrong ? null : attempt.shownMove,
    });
    let next = '';
    if (failed()) next = 'חזרה למסלול';
    else if (solved && nextNumber() === null) next = exam ? 'סיום המבחן' : 'סיום הרמה';
    else if (solved) next = 'לחידה הבאה';
    show({
      title: `${exam ? 'מבחן' : LEVELS[level].name}: ${number + 1} מתוך ${puzzles.length}`,
      task,
      rating: { wrong: 'mistake', step: 'good', solved: 'good' }[message?.kind],
      heading: message && TITLES[message.kind],
      text: message?.text,
      stars: solved && !exam ? attempt.stars : 0,
      help: exam || !attempt.canHint ? '' : attempt.hinted ? 'הראה לי את המהלך' : 'רמז',
      next,
    });
  }

  // כותב את כל הטקסטים שסביב הלוח. מה שריק לא מוצג
  function show({ title, task, rating = '', heading = '', text = '', stars: count = 0, help = '', next }) {
    find('h1').textContent = title;
    find('.task').textContent = task;
    box.dataset.rating = rating;
    find('.feedback').hidden = !text;
    find('.feedback strong').textContent = heading;
    find('.feedback span').textContent = text;
    stars.hidden = !count;
    stars.textContent = '★'.repeat(count) + '☆'.repeat(MAX_STARS - count);
    stars.ariaLabel = `${count} כוכבים מתוך ${MAX_STARS}`;
    helpButton.hidden = !help;
    helpButton.textContent = help;
    nextButton.hidden = !next;
    nextButton.textContent = next;
  }

  // החידה הבאה, או null אם הרמה או המבחן נגמרו
  function nextNumber() {
    if (mode === 'learn') return progress.isDone(level) ? null : progress.resumeAt(level);
    return number + 1 < puzzles.length ? number + 1 : null;
  }

  function open(newNumber) {
    clearTimeout(timer);
    number = newNumber;
    attempt = new Attempt(puzzles[number]);
    selected = null;
    enter();
  }

  function enter() {
    screen.hidden = false;
    render();
    scrollTo(0, 0);
  }

  function close(message) {
    clearTimeout(timer);
    screen.hidden = true;
    onExit(saved ? message : 'הטלפון חוסם שמירה, ולכן ההתקדמות תימחק כשתצא מהמשחק.');
  }

  // מה אומרים במסלול אחרי שהרמה או המבחן נגמרו
  function doneMessage() {
    const { name } = LEVELS[level];
    const next = LEVELS[level + 1];
    if (failed()) return `המבחן נעצר. אפשר ללמוד את רמת ${name}, או לנסות אותו שוב.`;
    if (mode === 'exam') return `כל הכבוד! עברת את המבחן, ורמת ${next.name} נפתחה.`;
    if (mode === 'replay') return `סיימת שוב את רמת ${name}.`;
    if (next) return `כל הכבוד! סיימת את רמת ${name}, ורמת ${next.name} פתוחה.`;
    return `כל הכבוד! סיימת את רמת ${name}. רמות חדשות יגיעו בקרוב.`;
  }

  find('.back').addEventListener('click', () => close());
  helpButton.addEventListener('click', () => {
    clearTimeout(timer);
    selected = null;
    attempt.hint();
    render();
  });
  nextButton.addEventListener('click', () => {
    if (!attempt) open(0);
    else if (failed() || nextNumber() === null) close(doneMessage());
    else open(nextNumber());
  });

  return {
    // ממשיכים מהמקום שבו עצרו. בפעם הראשונה ברמה מתחילים בהסבר
    openLevel(newLevel) {
      level = newLevel;
      puzzles = LEVELS[level].puzzles;
      mode = progress.isDone(level) ? 'replay' : 'learn';
      if (progress.solved(level)) {
        open(progress.resumeAt(level));
        return;
      }
      attempt = null;
      enter();
    },

    openExam(newLevel) {
      level = newLevel;
      puzzles = examPuzzles(level);
      mode = 'exam';
      open(0);
    },
  };
}
