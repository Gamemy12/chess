// ניסיון לפתור חידה אחת: מה קרה עד עכשיו, מה לומר לשחקן, וכמה כוכבים. בלי מסך.
import { answer, solutions } from './challenge.js';
import { Game } from './game.js';

export class Attempt {
  #puzzle;
  #mistakes = 0;
  #hints = 0; // 1: רמז במילים. 2: גם המהלך על הלוח

  wrong = false; // האם על הלוח עומד עכשיו מהלך שגוי, לפני שהכלי חוזר
  solved = false;
  message = null; // { kind: 'hint' | 'wrong' | 'solved', text }

  constructor(puzzle) {
    this.#puzzle = puzzle;
    this.game = new Game(puzzle.fen);
  }

  // המהלך שמסומן על הלוח, או null
  get shownMove() {
    return this.#hints === 2 && !this.solved ? solutions(this.#puzzle)[0] : null;
  }

  // האם כבר ביקשו רמז במילים
  get hinted() {
    return this.#hints > 0;
  }

  get canHint() {
    return !this.solved && this.#hints < 2;
  }

  // 3 בניסיון ראשון בלי רמז, 2 אחרי טעות אחת או רמז אחד, אחרת 1
  get stars() {
    return Math.max(1, 3 - this.#mistakes - this.#hints);
  }

  // המהלך חייב להיות חוקי. אם הוא שגוי הוא נשאר על הלוח עד takeBack
  play({ from, to, promotion }) {
    const { solved, text } = answer(this.#puzzle, { from, to, promotion });
    this.game.move(from, to, promotion);
    this.solved = solved;
    this.wrong = !solved;
    if (!solved) this.#mistakes += 1;
    this.message = { kind: solved ? 'solved' : 'wrong', text };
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
    this.message = {
      kind: 'hint',
      text: this.#hints === 1 ? this.#puzzle.hint : 'המהלך מסומן בכחול על הלוח. עכשיו תורך לבצע אותו.',
    };
  }
}
