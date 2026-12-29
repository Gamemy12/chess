// שמירה במכשיר (localStorage). הדפדפן עלול לחסום שמירה, והמידע השמור עלול להתקלקל.
// לכן שום פונקציה כאן לא זורקת שגיאה: במקרה הגרוע המשחק פשוט ממשיך בלי שמירה.
import { LEVELS } from './engine.js';
import { Game } from './game.js';

const GAME_KEY = 'chess:game';
const PREFS_KEY = 'chess:prefs';
const JOURNEY_KEY = 'chess:journey';
const VERSION = 1; // להעלות אם צורת המידע משתנה. מידע מגרסה אחרת לא נטען

// store ניתן להחלפה בבדיקות
export function createStorage(store = deviceStore()) {
  // מחזיר true אם נשמר
  function save(key, data) {
    try {
      store.setItem(key, JSON.stringify({ version: VERSION, ...data }));
      return true;
    } catch {
      return false;
    }
  }

  // מחזיר null אם אין מידע שמור או שאי אפשר לקרוא אותו
  function load(key) {
    try {
      const data = JSON.parse(store.getItem(key));
      return data?.version === VERSION ? data : null;
    } catch {
      return null;
    }
  }

  return {
    // times הם { w, b } באלפיות שנייה, או null במשחק בלי שעון
    saveGame(game, setup, times) {
      return save(GAME_KEY, { pgn: game.pgn, setup, times });
    },

    // מחזיר { game, setup, times }, או null אם אין משחק שאפשר להמשיך
    loadGame() {
      const data = load(GAME_KEY);
      if (!data || !validSetup(data.setup) || !validTimes(data.times, data.setup.minutes)) return null;
      const game = Game.fromPgn(data.pgn);
      if (!game || game.status().over) return null;
      return { game, setup: data.setup, times: data.times };
    },

    clearGame() {
      try {
        store.removeItem(GAME_KEY);
      } catch {
        // אין שמירה, ולכן גם אין מה למחוק
      }
    },

    // ההגדרות וההשתקה: { showMoves, rotateBoard, muted, learn }
    savePrefs(prefs) {
      return save(PREFS_KEY, { prefs });
    },

    // רק ערכים תקינים של כן או לא. מה שחסר נשאר כברירת המחדל
    loadPrefs() {
      const entries = Object.entries(load(PREFS_KEY)?.prefs ?? {});
      return Object.fromEntries(entries.filter(([, value]) => typeof value === 'boolean'));
    },

    // מסע האתגרים, בנפרד מהמשחק. stars: { מזהה חידה: 1 עד 3 }. passed: רמות שדילגו עליהן במבחן
    saveProgress({ stars, passed }) {
      return save(JOURNEY_KEY, { stars, passed });
    },

    // תמיד מחזיר { stars, passed }. ערכים לא תקינים לא נטענים
    loadProgress() {
      const { stars, passed } = load(JOURNEY_KEY) ?? {};
      const entries = Object.entries(stars ?? {}).filter(([, count]) => [1, 2, 3].includes(count));
      return {
        stars: Object.fromEntries(entries),
        passed: Array.isArray(passed) ? passed.filter((id) => typeof id === 'string') : [],
      };
    },
  };
}

// גם הגישה עצמה ל-localStorage עלולה לזרוק שגיאה
function deviceStore() {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

function validSetup(setup) {
  if (!setup || ![0, 5, 10].includes(setup.minutes)) return false;
  if (typeof setup.names?.w !== 'string' || typeof setup.names.b !== 'string') return false;
  // במשחקים שנשמרו לפני שהיה מצב לימוד אין learn
  if (![undefined, false, true].includes(setup.learn)) return false;
  if (setup.learn && (setup.human === null || setup.minutes !== 0)) return false;
  if (setup.human === null) return setup.level === null;
  return ['w', 'b'].includes(setup.human) && Object.hasOwn(LEVELS, setup.level);
}

function validTimes(times, minutes) {
  if (minutes === 0) return times === null;
  return [times?.w, times?.b].every((ms) => (
    typeof ms === 'number' && ms > 0 && ms <= minutes * 60_000));
}
