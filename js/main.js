import { Game } from './game.js';
import { createBoard } from './board.js';
import { Clock } from './clock.js';
import { createClockView } from './clock-view.js';
import { Computer } from './computer.js';
import { openDialog } from './dialog.js';
import { connectHelp } from './help.js';
import { connectJourney } from './journey.js';
import { lessonView, prepareFeedback, prepareLesson } from './lesson.js';
import { hintText, statusText } from './messages.js';
import { saveForOffline } from './offline.js';
import { createProgress } from './progress.js';
import { askPromotion } from './promotion.js';
import { connectPuzzles } from './puzzle-screen.js';
import { connectSettings } from './settings.js';
import { askSetup } from './setup.js';
import { createStorage } from './storage.js';
import { canUndo, undoTurn } from './undo.js';
import { play, soundFor } from './sound.js';
import { tap } from './tap.js';

const homeScreen = document.getElementById('home');
const gameScreen = document.getElementById('game');
const statusLine = document.getElementById('status');
const resumeButton = document.getElementById('resume');
const hintButton = document.getElementById('hint');
const undoButton = document.getElementById('undo');
const lessonBox = document.getElementById('lesson');
const lessonButtons = lessonBox.querySelector('.buttons');
const setupDialog = document.getElementById('setup');
const learnSwitch = document.getElementById('learn');
const settingsDialog = document.getElementById('settings');
const promotionDialog = document.getElementById('promotion');
const newGameDialog = document.getElementById('new-game-confirm');

const storage = createStorage();
const prefs = storage.loadPrefs();

let game = new Game();
let setup = { level: null, human: null, names: {}, minutes: 0, learn: false }; // נבחר בחלון "משחק חדש"
let clock = null; // null במשחק בלי שעון
let selected = null;
let flipped = false; // האם השחור למטה
let muted = prefs.muted ?? false;
learnSwitch.checked = prefs.learn ?? false;

const computer = new Computer();
const COMPUTER_DELAY = 600; // גם תשובה מהירה מחכה קצת, כדי שיהיה אפשר לעקוב
let computerFailed = false;
let hint = null; // null, 'thinking', 'failed' או המהלך המומלץ { from, to, promotion }
let lesson = null; // במצב לימוד: הטקסטים על המהלך המומלץ
let feedback = null; // במצב לימוד: null, 'checking' או המשוב על המהלך האחרון של השחקן
let paused = false; // המחשב מחכה שהשחקן יקרא על טעות
let revealed = false; // האם השחקן ביקש לראות את המהלך המומלץ
let computerTurn = null; // מזהה את התור שהמחשב חושב עליו עכשיו. null אם עצרו אותו

const drawClocks = createClockView(
  document.getElementById('clock-top'),
  document.getElementById('clock-bottom'),
);

const settings = connectSettings(settingsDialog, prefs, () => {
  savePrefs();
  render();
});

const drawBoard = createBoard(document.getElementById('board'), async (square) => {
  checkTime();
  if (isComputerTurn()) return; // אי אפשר להזיז את הכלים של המחשב
  const result = tap(game, selected, square);
  let piece;
  if (result.move?.promotion) piece = await askPromotion(promotionDialog, game.turn);
  selected = result.selected;
  // piece הוא null אם ביטלו את ההכתרה, ואז הרגלי נשאר במקומו
  if (result.move && piece !== null) playMove({ ...result.move, promotion: piece });
  else render();
});

function isComputerTurn() {
  return setup.human !== null && game.turn !== setup.human && !game.status().over;
}

// מבצע מהלך של שחקן או של המחשב, ומעביר את התור
function playMove({ from, to, promotion }) {
  if (checkTime()) return; // הזמן נגמר רגע לפני המהלך
  const capture = game.legalMoves(from).find((move) => move.to === to)?.capture;
  // במצב לימוד בודקים את המהלך של השחקן מול המצב שלפניו
  const toReview = setup.learn && game.turn === setup.human
    ? { pgn: game.pgn, played: { from, to, promotion }, best: hint?.from && hint }
    : null;
  clearHint();
  if (!game.move(from, to, promotion)) throw new Error(`מהלך לא חוקי: ${from}-${to}`);
  if (!muted) play(soundFor(game.status(), capture));
  if (toReview) feedback = 'checking';
  render();
  saveGame();
  continueGame(toReview);
}

// מה שקורה אחרי כל מהלך: משוב מהמורה, ואז המחשב משחק או שהשחקן מקבל רמז
async function continueGame(toReview = null) {
  const turn = Symbol('turn');
  computerTurn = turn;
  if (toReview) {
    await giveFeedback(toReview);
    if (computerTurn !== turn) return; // בינתיים ביטלו את המהלך או יצאו
    paused = feedback?.rating === 'mistake' && isComputerTurn();
    render();
    if (paused) return; // ממשיכים בכפתור
  }
  if (!isComputerTurn()) {
    if (setup.learn) findHint(); // הרמז הקטן מופיע לבד בכל תור
    return;
  }
  try {
    const [move] = await Promise.all([
      computer.think(game.pgn, setup.level),
      new Promise((resolve) => { setTimeout(resolve, COMPUTER_DELAY); }),
    ]);
    if (move && computerTurn === turn) playMove(move);
  } catch (error) {
    console.error(error);
    if (computerTurn !== turn) return;
    computerFailed = true;
    render();
  }
}

async function giveFeedback({ pgn, played, best }) {
  try {
    const comparison = await computer.compare(pgn, played, best || undefined);
    if (comparison) feedback = prepareFeedback(pgn, played, comparison);
  } catch (error) {
    console.error(error);
    feedback = null; // בלי משוב המשחק ממשיך כרגיל
  }
}

// עוצר את המחשב, גם באמצע חשיבה וגם בהשהיה שאחריה
function stopComputer() {
  computerTurn = null;
  paused = false;
  feedback = null;
  resetHint();
  computer.cancel();
}

// הרמז הוא המהלך שהמחשב היה עושה במקום השחקן, תמיד ברמה הקשה
function showHint() {
  if (checkTime() || !canHint() || (revealed && hint?.from)) return; // הרמז כבר על הלוח
  selected = null;
  revealed = true;
  if (hint?.from) render();
  else findHint();
}

async function findHint() {
  if (!canHint()) return;
  hint = 'thinking';
  render();
  try {
    const move = await computer.think(game.pgn, 'hard');
    if (!move) return; // בינתיים השחקן זז, ביטל או יצא
    if (setup.learn) lesson = prepareLesson(game.pgn, move);
    hint = move;
  } catch (error) {
    console.error(error);
    hint = 'failed';
  }
  render();
}

function canHint() {
  return setup.human === game.turn && !game.status().over && hint !== 'thinking';
}

// הרמז נכון רק לעמדה אחת. אם עוד מחפשים אותו, מפסיקים
function clearHint() {
  if (hint === 'thinking') computer.cancel();
  resetHint();
}

function resetHint() {
  hint = null;
  lesson = null;
  revealed = false;
}

function render() {
  const status = game.status();
  // נגד המחשב הלוח תמיד בצד של השחקן. בשניים הוא מסתובב רק אם ביקשו בהגדרות.
  // בסוף המשחק הלוח נשאר כמו שהוא, כדי שאפשר יהיה להסתכל על העמדה
  if (setup.human) flipped = setup.human === 'b';
  else if (!settings.rotateBoard) flipped = false;
  else if (!status.over) flipped = game.turn === 'b';
  runClock();
  drawBoard(game, selected, {
    showMoves: settings.showMoves,
    flipped,
    hint: revealed && hint?.from ? hint : null,
  });
  statusLine.textContent = computerFailed && !status.over
    ? 'תקלה: המחשב לא הצליח לשחק'
    : statusText(status, game.turn, setup.names, isComputerTurn() && !paused);
  if (hint && !setup.learn) statusLine.textContent = hintText(hint, hint.from && game.pieceAt(hint.from).type);
  // בשני שחקנים אין רמזים, ובמצב לימוד הם בתיבת המורה
  hintButton.hidden = !setup.human || Boolean(setup.learn);
  hintButton.disabled = !canHint();
  drawLesson(status);
  undoButton.disabled = !canUndo(game, setup.human);
  statusLine.classList.toggle('check', status.check && !status.over);
  statusLine.classList.toggle('over', status.over);
  fitStatus();
}

const LESSON_ACTIONS = { hint: showHint, retry: undoMove, continue: continueAfterMistake };

function drawLesson(status) {
  lessonBox.hidden = !setup.learn;
  if (!setup.learn) return;
  const view = lessonView({
    over: status.over, computerTurn: isComputerTurn(), paused, feedback, hint, lesson, revealed,
  });
  const show = (selector, text) => {
    const element = lessonBox.querySelector(selector);
    // רק כשהטקסט באמת השתנה, כדי שקורא מסך לא יחזור עליו
    if (element.textContent !== text) element.textContent = text;
  };
  lessonBox.dataset.rating = view.feedback?.rating ?? '';
  lessonBox.querySelector('.feedback').hidden = !view.feedback;
  show('.feedback strong', view.feedback?.title ?? '');
  show('.feedback span', view.feedback?.text ?? '');
  lessonBox.querySelector('.text').hidden = !view.text;
  show('.text', view.text);
  const labels = view.buttons.map(({ label }) => label).join();
  if (lessonButtons.dataset.labels === labels) return;
  lessonButtons.dataset.labels = labels;
  lessonButtons.replaceChildren(...view.buttons.map(({ action, label }) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.dataset.action = action;
    button.addEventListener('click', LESSON_ACTIONS[action]);
    return button;
  }));
}

// שמות ארוכים: מקטינים את הגופן במקום לחתוך את ההודעה
function fitStatus() {
  statusLine.style.fontSize = '';
  const { scrollWidth, clientWidth } = statusLine;
  if (scrollWidth <= clientWidth) return;
  const size = parseFloat(getComputedStyle(statusLine).fontSize);
  statusLine.style.fontSize = `${Math.max(12, Math.floor(size * clientWidth / scrollWidth))}px`;
}

// השעון של מי שתורו רץ, אבל רק כשהמשחק באמת מול העיניים:
// לא במסך הפתיחה, לא אחרי הסוף, ולא כשעברו לאפליקציה אחרת או כיבו את המסך.
function runClock() {
  if (gameScreen.hidden || document.hidden || game.status().over) clock?.stop();
  else clock?.run(game.turn);
  drawClocks(clock, setup.names, flipped);
}

// ביציאה מהדף עוצרים את השעון ושומרים את הזמן המדויק.
// pagehide הוא לביטחון, כי לא כל דפדפן מודיע על visibilitychange בסגירה.
document.addEventListener('visibilitychange', leaveOrReturn);
addEventListener('pagehide', leaveOrReturn);
function leaveOrReturn() {
  runClock();
  // רק מתוך משחק. אחרת לשונית ישנה עלולה למחוק משחק שנשמר בלשונית אחרת
  if (!gameScreen.hidden && canResume()) saveGame();
}

// אם נגמר הזמן, מסיים את המשחק ומחזיר true
function checkTime() {
  if (!clock?.expired || game.status().over) return false;
  game.endOnTime(clock.expired);
  stopComputer();
  selected = null;
  promotionDialog.close(); // אולי נגמר הזמן באמצע בחירת כלי
  if (!muted) play(soundFor(game.status()));
  render();
  saveGame();
  return true;
}

// מרעננים כמה פעמים בשנייה, כדי שהספרות יתחלפו בזמן והסוף ייתפס מיד
setInterval(() => {
  checkTime();
  if (clock?.running) drawClocks(clock, setup.names, flipped);
}, 200);

// משחק שיש מה להמשיך בו: בוצע בו מהלך והוא עוד לא נגמר
function canResume() {
  return game.moveCount > 0 && !game.status().over;
}

function saveGame() {
  if (canResume()) storage.saveGame(game, setup, clock?.times ?? null);
  else storage.clearGame();
  resumeButton.hidden = !canResume();
}

function savePrefs() {
  storage.savePrefs({
    showMoves: settings.showMoves,
    rotateBoard: settings.rotateBoard,
    muted,
    learn: learnSwitch.checked,
  });
}

function showGame(visible) {
  homeScreen.hidden = visible;
  gameScreen.hidden = !visible;
  runClock();
  scrollTo(0, 0);
}

for (const button of document.querySelectorAll('.open-settings')) {
  button.addEventListener('click', () => openDialog(settingsDialog));
}

const progress = createProgress(storage);
const journey = connectJourney(document.getElementById('journey'), progress, {
  onLevel: (level) => {
    journey.close();
    puzzles.openLevel(level);
  },
  onExam: (level) => {
    journey.close();
    puzzles.openExam(level);
  },
  onExit: () => { homeScreen.hidden = false; },
});
const puzzles = connectPuzzles(document.getElementById('puzzle'), promotionDialog, {
  progress,
  showMoves: () => settings.showMoves,
  playSound: (name) => { if (!muted) play(name); },
  onExit: journey.open,
});
document.getElementById('open-journey').addEventListener('click', () => {
  homeScreen.hidden = true;
  journey.open();
});

connectHelp(document.getElementById('open-help'), document.getElementById('help'));

// יש כפתור רמקול בכל אחד משני המסכים, ושניהם מראים אותו מצב
const soundButtons = document.querySelectorAll('.toggle-sound');
for (const button of soundButtons) {
  button.ariaPressed = String(muted);
  button.addEventListener('click', () => {
    muted = !muted;
    for (const other of soundButtons) other.ariaPressed = String(muted);
    savePrefs();
    if (!muted) play('move'); // דוגמה, כדי לשמוע שהצליל חזר
  });
}

hintButton.addEventListener('click', showHint);

// עובד גם כשהמחשב חושב, וגם אחרי סוף המשחק
undoButton.addEventListener('click', undoMove);
function undoMove() {
  stopComputer();
  computerFailed = false;
  undoTurn(game, setup.human);
  selected = null;
  render();
  saveGame();
  if (setup.learn) findHint();
}

// אחרי שקראו על הטעות, המחשב עונה והמשוב מפנה מקום לרמז הבא
function continueAfterMistake() {
  paused = false;
  feedback = null;
  render();
  continueGame();
}

document.getElementById('home-new-game').addEventListener('click', async () => {
  if (canResume() && (await openDialog(newGameDialog)) !== 'yes') return;
  const chosen = await askSetup(setupDialog);
  if (!chosen) return; // ביטלו, והמשחק הקודם עדיין שמור
  savePrefs(); // גם מצב הלימוד נזכר לפעם הבאה
  const time = chosen.minutes * 60_000;
  openGame(new Game(), chosen, time ? { w: time, b: time } : null);
  enterGame();
});

resumeButton.addEventListener('click', enterGame);

// חוזרים למסך הפתיחה. המשחק מחכה שם ב"המשך משחק"
document.getElementById('new-game').addEventListener('click', () => {
  stopComputer();
  showGame(false);
  saveGame();
});

// מחליף את המשחק הנוכחי. השעון עומד עד שנכנסים למסך המשחק
function openGame(newGame, newSetup, times) {
  game = newGame;
  setup = newSetup;
  clock = times && new Clock(times);
}

function enterGame() {
  selected = null;
  computerFailed = false;
  showGame(true);
  render();
  saveGame();
  continueGame(); // אם תור המחשב, הוא משחק
}

const saved = storage.loadGame();
if (saved) {
  openGame(saved.game, saved.setup, saved.times);
  resumeButton.hidden = false;
}

saveForOffline(document.getElementById('update'));
