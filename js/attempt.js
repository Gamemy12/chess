// ניסיון לפתור חידה אחת: מה קרה עד עכשיו, מה לומר לשחקן, וכמה כוכבים. בלי מסך.
import { PIECE_NAMES } from './board.js';
import { answer, bestReply, solutions } from './challenge.js';
import { Game } from './game.js';
import { describe } from './teacher.js';

export class Attempt {
  #step; // החידה, או החלק השני שלה במט בשני מהלכים
  #finish; // הרמז לחלק השני, אם יש
  #mistakes = 0;
  #hints = 0; // כמה רמזים בכל החידה
  #level = 0; // בחלק הנוכחי. 1: רמז במילים. 2: גם המהלך על הלוח

  wrong = false; // האם על הלוח עומד עכשיו מהלך שגוי, לפני שהכלי חוזר
  replying = false; // האם עכשיו היריב צריך לענות
  solved = false;
  message = null; // { kind: 'hint' | 'wrong' | 'step' | 'solved', text }
  shownMove = null; // המהלך שמסומן על הלוח

  constructor(puzzle) {
    this.#step = puzzle;
    this.#finish = puzzle.finish;
    this.game = new Game(puzzle.fen);
  }

  // האם כבר ביקשו רמז במילים
  get hinted() {
    return this.#level > 0;
  }

  get canHint() {
    return !this.solved && !this.replying && this.#level < 2;
  }

  // 3 בניסיון ראשון בלי רמז, 2 אחרי טעות אחת או רמז אחד, אחרת 1
  get stars() {
    return Math.max(1, 3 - this.#mistakes - this.#hints);
  }

  // המהלך חייב להיות חוקי. אם הוא שגוי הוא נשאר על הלוח עד takeBack
  play({ from, to, promotion }) {
    const { solved, text } = answer(this.#step, { from, to, promotion });
    this.game.move(from, to, promotion);
    this.wrong = !solved;
    if (!solved) {
      this.#mistakes += 1;
      this.message = { kind: 'wrong', text };
      return;
    }
    this.shownMove = null;
    if (this.#step.goal.kind === 'mateIn2') {
      this.replying = true;
      this.message = { kind: 'step', text: 'עכשיו היריב עונה...' };
    } else {
      this.solved = true;
      this.message = { kind: 'solved', text };
    }
  }

  // היריב עונה על המהלך הראשון, ונשאר לתת מט
  reply() {
    if (!this.replying) return;
    const before = this.game.fen;
    const move = bestReply(before);
    this.game.move(move.from, move.to, move.promotion);
    this.replying = false;
    this.#level = 0;
    this.#step = { ...this.#step, fen: this.game.fen, goal: { kind: 'mate' }, hint: this.#finish };
    this.message = { kind: 'step', text: `היריב שיחק: ${describe(before, move)}. עכשיו לתת מט.` };
  }

  // מחזיר את הכלי למקום. ההסבר נשאר, כדי שיהיה זמן לקרוא
  takeBack() {
    if (!this.wrong) return;
    this.game.undo();
    this.wrong = false;
  }

  hint() {
    if (!this.canHint) return;
    this.takeBack();
    this.#hints += 1;
    this.#level += 1;
    if (this.#level === 2) [this.shownMove] = solutions(this.#step);
    const promotion = this.shownMove?.promotion;
    const choice = promotion && promotion !== 'q' ? ` כשהרגלי מגיע לסוף, בוחרים ${PIECE_NAMES[promotion]}.` : '';
    this.message = {
      kind: 'hint',
      text: this.#level === 1 ? this.#step.hint : `המהלך מסומן בכחול על הלוח. עכשיו תורך לבצע אותו.${choice}`,
    };
  }
}
