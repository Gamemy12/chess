// הצד של המסך: שולח את המשחק ל-worker, מחכה לתשובה, ויכול לעצור באמצע.

// זמן החשיבה המרבי. פחות מ-3 שניות, כדי להשאיר זמן לטעינה ולציור.
const TIME_LIMIT = 2000;
// בדיקת מהלך של שחקן, במצב לימוד. קצרה, כי אחריה המחשב עוד צריך לחשוב
const COMPARE_LIMIT = 900;

const startWorker = () => new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });

export class Computer {
  #createWorker;
  #worker = null;
  #cancelThinking = null;

  // createWorker ניתן להחלפה בבדיקות
  constructor(createWorker = startWorker) {
    this.#createWorker = createWorker;
  }

  get thinking() {
    return this.#cancelThinking !== null;
  }

  // מחזיר { from, to, promotion }, או null אם עצרו את החשיבה או שהמשחק נגמר.
  // אם ה-worker נכשל, ההבטחה נדחית עם שגיאה.
  think(pgn, level) {
    return this.#ask({ pgn, level, limit: TIME_LIMIT });
  }

  // משווה מהלך של שחקן למהלך הטוב ביותר. pgn הוא המשחק שלפני המהלך.
  // best: המהלך הטוב ביותר, אם כבר ידוע. מחזיר את מה ש-compareMoves מחזירה, או null אם עצרו.
  compare(pgn, played, best) {
    return this.#ask({ pgn, played, best, limit: COMPARE_LIMIT });
  }

  #ask(question) {
    this.cancel();
    this.#worker ??= this.#createWorker();
    const worker = this.#worker;
    return new Promise((resolve, reject) => {
      this.#cancelThinking = () => resolve(null);
      worker.onmessage = ({ data }) => {
        this.#cancelThinking = null;
        resolve(data);
      };
      worker.onerror = (event) => {
        this.#stopWorker();
        reject(new Error(event.message || 'המחשב לא הצליח לחשוב'));
      };
      worker.postMessage(question);
    });
  }

  // עוצר את החשיבה מיד. בלי חשיבה פעילה לא קורה כלום.
  cancel() {
    if (!this.thinking) return;
    const cancelThinking = this.#cancelThinking;
    this.#stopWorker();
    cancelThinking();
  }

  // סוגר את ה-worker. בחשיבה הבאה ייפתח חדש, ולכן תשובה ישנה לא יכולה להגיע מאוחר.
  #stopWorker() {
    this.#worker.onmessage = null;
    this.#worker.onerror = null;
    this.#worker.terminate();
    this.#worker = null;
    this.#cancelThinking = null;
  }
}
