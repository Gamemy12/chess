// הצד של המסך: שולח את המשחק ל-worker, מחכה לתשובה, ויכול לעצור באמצע.

// זמן החשיבה המרבי. פחות מ-3 שניות, כדי להשאיר זמן לטעינה ולציור.
const TIME_LIMIT = 2000;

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
      worker.postMessage({ pgn, level, limit: TIME_LIMIT });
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
