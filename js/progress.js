// ההתקדמות במסע האתגרים: כמה כוכבים בכל חידה, איזו רמה פתוחה ומה החידה הבאה.
import { LEVELS } from './puzzles.js';

export const MAX_STARS = 3;

// storage: מה ש-createStorage מחזירה. נשמר לבד אחרי כל חידה.
export function createProgress(storage) {
  let stars = storage.loadProgress(); // { מזהה חידה: כוכבים }

  const starsOf = ({ id }) => stars[id] ?? 0;
  const solved = (level) => LEVELS[level].puzzles.filter((puzzle) => starsOf(puzzle) > 0).length;
  const isDone = (level) => solved(level) === LEVELS[level].puzzles.length;

  return {
    isDone,
    // הרמה הראשונה תמיד פתוחה, וכל אחת אחריה נפתחת כשהקודמת הושלמה
    isOpen: (level) => level === 0 || isDone(level - 1) || solved(level) > 0,
    solved,
    stars: (level) => LEVELS[level].puzzles.reduce((sum, puzzle) => sum + starsOf(puzzle), 0),

    // מאיפה להמשיך ברמה: החידה הראשונה שלא נפתרה.
    // ברמה שהושלמה: הראשונה שעוד אפשר לשפר בה את הכוכבים.
    resumeAt(level) {
      const { puzzles } = LEVELS[level];
      const limit = isDone(level) ? MAX_STARS : 1;
      return Math.max(0, puzzles.findIndex((puzzle) => starsOf(puzzle) < limit));
    },

    // שומר את התוצאה הטובה ביותר. מחזיר true אם נשמר במכשיר
    record(puzzle, count) {
      // אולי התקדמו בינתיים בלשונית אחרת
      for (const [id, other] of Object.entries(storage.loadProgress())) {
        stars[id] = Math.max(stars[id] ?? 0, other);
      }
      stars[puzzle.id] = Math.max(starsOf(puzzle), count);
      return storage.saveProgress(stars);
    },
  };
}
