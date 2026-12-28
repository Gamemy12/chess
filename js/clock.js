// שעון שחמט לשני שחקנים. לא יודע שום דבר על המסך או על החוקים.
// הוא לא סופר שניות, אלא זוכר מתי השעון התחיל לרוץ ומחשב כמה עבר.
// לכן הוא מדויק גם אם הדף התעכב.
export class Clock {
  #left; // { w, b }: הזמן שנותר באלפיות שנייה, נכון לרגע שבו השעון הנוכחי התחיל לרוץ
  #now;
  #running = null; // 'w', 'b' או null כשהשעון עומד
  #since = 0;

  // now ניתן להחלפה, כדי שבדיקות לא יחכו זמן אמיתי
  constructor({ w, b }, now = () => performance.now()) {
    this.#left = { w, b };
    this.#now = now;
  }

  get running() {
    return this.#running;
  }

  // הזמן שנותר לצבע, אף פעם לא פחות מ-0
  left(color) {
    const passed = color === this.#running ? this.#now() - this.#since : 0;
    return Math.max(0, this.#left[color] - passed);
  }

  // הצבע שזמנו נגמר, או null
  get expired() {
    return ['w', 'b'].find((color) => this.left(color) === 0) ?? null;
  }

  // מריץ את השעון של color ועוצר את השני. אחרי שנגמר הזמן אי אפשר להריץ שוב.
  run(color) {
    this.stop();
    if (this.expired) return;
    this.#since = this.#now();
    this.#running = color;
  }

  // עוצר את שני השעונים. מה שעבר עד עכשיו יורד מהזמן.
  stop() {
    if (!this.#running) return;
    this.#left[this.#running] = this.left(this.#running);
    this.#running = null;
  }

  // { w, b } לשמירה. אפשר לבנות מזה שעון חדש שממשיך מאותה נקודה.
  get times() {
    return { w: this.left('w'), b: this.left('b') };
  }
}

// '4:07'. מעגלים כלפי מעלה, ולכן 0:00 מופיע רק כשהזמן באמת נגמר.
export function formatTime(ms) {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
