// שכבה דקה מעל chess.js. כל שאלה על חוקים עוברת דרך כאן, והמסך לא יודע חוקים בעצמו.
import { Chess } from '../vendor/chess.js';

export class Game {
  #chess;
  #played = []; // { from, to } של כל מהלך שבוצע

  #outOfTime = null; // הצבע שזמנו נגמר

  // fen מתאר עמדה בטקסט. בלי fen מתחילים מעמדת הפתיחה.
  constructor(fen) {
    this.#chess = fen ? new Chess(fen) : new Chess();
  }

  // משחזר משחק מהטקסט של pgn, מהלך אחר מהלך. מחזיר null אם הטקסט לא תקין.
  static fromPgn(pgn) {
    const game = new Game();
    try {
      game.#chess.loadPgn(pgn);
    } catch {
      return null;
    }
    game.#played = game.#chess.history({ verbose: true }).map(({ from, to }) => ({ from, to }));
    return game;
  }

  // 'w' ללבן, 'b' לשחור
  get turn() {
    return this.#chess.turn();
  }

  // { from, to } של המהלך האחרון, או undefined בתחילת המשחק
  get lastMove() {
    return this.#played.at(-1);
  }

  // כמה מהלכים בוצעו, של שני הצדדים יחד
  get moveCount() {
    return this.#played.length;
  }

  // כמה כלים יש על הלוח, של שני הצדדים יחד
  get pieceCount() {
    return this.#chess.board().flat().filter(Boolean).length;
  }

  // כל המהלכים כטקסט, בפורמט המקובל PGN. מספיק כדי לשחזר את המשחק, כולל חזרות.
  get pgn() {
    return this.#chess.pgn();
  }

  // העמדה הנוכחית כטקסט, בלי המהלכים שהובילו אליה
  get fen() {
    return this.#chess.fen();
  }

  // { type, color } או undefined אם המשבצת ריקה
  pieceAt(square) {
    return this.#chess.get(square);
  }

  // המשבצות שאפשר להגיע אליהן מ-from. ריק אם המשחק נגמר.
  legalMoves(from) {
    if (this.status().over) return [];
    const targets = new Map();
    // בהכתרה chess.js מחזירה 4 מהלכים לאותה משבצת, ואנחנו צריכים אותה פעם אחת
    for (const move of this.#chess.moves({ square: from, verbose: true })) {
      targets.set(move.to, {
        to: move.to,
        capture: move.isCapture() || move.isEnPassant(),
        promotion: move.isPromotion(),
      });
    }
    return [...targets.values()];
  }

  // promotion: 'q' מלכה, 'r' צריח, 'b' רץ, 'n' פרש. חובה בהכתרה.
  // מחזיר true אם המהלך בוצע, false אם אינו חוקי (והלוח לא משתנה).
  move(from, to, promotion) {
    const target = this.legalMoves(from).find((m) => m.to === to);
    if (!target) return false;
    if (target.promotion && !['q', 'r', 'b', 'n'].includes(promotion)) return false;
    this.#chess.move(target.promotion ? { from, to, promotion } : { from, to });
    this.#played.push({ from, to });
    return true;
  }

  // מחזיר את הלוח למצב שלפני המהלך האחרון, גם אם המשחק כבר נגמר.
  // מחזיר true אם בוטל מהלך, false אם אין מה לבטל.
  undo() {
    this.#played.pop();
    return this.#chess.undo() !== null;
  }

  // מסיים את המשחק כי נגמר הזמן ל-color. משחק שכבר נגמר לא משתנה.
  endOnTime(color) {
    if (!this.status().over) this.#outOfTime = color;
  }

  // reason: playing, checkmate, stalemate, insufficient, threefold, fifty,
  // time (הפסד בזמן) או timeDraw (נגמר הזמן, אבל ליריב נשאר רק מלך).
  // מט נבדק ראשון: מט במהלך ה-50 הוא ניצחון ולא תיקו.
  status() {
    const c = this.#chess;
    const end = (reason, winner = null) => ({ over: true, reason, winner, check: c.isCheck() });
    if (c.isCheckmate()) return end('checkmate', this.turn === 'w' ? 'b' : 'w');
    if (c.isStalemate()) return end('stalemate');
    if (c.isInsufficientMaterial()) return end('insufficient');
    if (c.isThreefoldRepetition()) return end('threefold');
    if (c.isDrawByFiftyMoves()) return end('fifty');
    if (this.#outOfTime) {
      const winner = this.#outOfTime === 'w' ? 'b' : 'w';
      return this.#onlyKing(winner) ? end('timeDraw') : end('time', winner);
    }
    return { over: false, reason: 'playing', winner: null, check: c.isCheck() };
  }

  #onlyKing(color) {
    return this.#chess.board().flat().filter((piece) => piece?.color === color).length === 1;
  }
}
