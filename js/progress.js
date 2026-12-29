// ההתקדמות במסע האתגרים: כמה כוכבים בכל חידה, איזו רמה פתוחה ומה החידה הבאה.
import { LEVELS } from './puzzles.js';

export const MAX_STARS = 3;

// storage: מה ש-createStorage מחזירה. נשמר לבד אחרי כל חידה.
export function createProgress(storage) {
  // stars: { מזהה חידה: כוכבים }. passed: רמות שדילגו עליהן במבחן
  const { stars, passed } = storage.loadProgress();

  const starsOf = ({ id }) => stars[id] ?? 0;
  const solved = (level) => LEVELS[level].puzzles.filter((puzzle) => starsOf(puzzle) > 0).length;
  const isDone = (level) => solved(level) === LEVELS[level].puzzles.length;
  const isPassed = (level) => passed.includes(LEVELS[level].id);

  // מוסיף את מה שנשמר בינתיים בלשונית אחרת, ושומר. מחזיר true אם נשמר במכשיר
  function save() {
    const other = storage.loadProgress();
    for (const [id, count] of Object.entries(other.stars)) stars[id] = Math.max(stars[id] ?? 0, count);
    for (const id of other.passed) if (!passed.includes(id)) passed.push(id);
    return storage.saveProgress({ stars, passed });
  }

  return {
    isDone,
    isPassed,
    // הרמה הראשונה תמיד פתוחה. כל אחת אחריה נפתחת כשהשלימו את הקודמת או דילגו עליה במבחן
    isOpen: (level) => level === 0 || isDone(level - 1) || isPassed(level - 1) || solved(level) > 0,
    // מבחן דילוג יש רק אם הוא פותח משהו חדש
    canSkip: (level) => level + 1 < LEVELS.length && !isDone(level) && !isPassed(level),
    solved,
    stars: (level) => LEVELS[level].puzzles.reduce((sum, puzzle) => sum + starsOf(puzzle), 0),

    // מאיפה להמשיך ברמה: החידה הראשונה שלא נפתרה.
    // ברמה שהושלמה: הראשונה שעוד אפשר לשפר בה את הכוכבים.
    resumeAt(level) {
      const { puzzles } = LEVELS[level];
      const limit = isDone(level) ? MAX_STARS : 1;
      return Math.max(0, puzzles.findIndex((puzzle) => starsOf(puzzle) < limit));
    },

    // הכוכבים של חידה שנפתרה. התוצאה הטובה ביותר נשארת
    record(puzzle, count) {
      stars[puzzle.id] = Math.max(starsOf(puzzle), count);
      return save();
    },

    // עברו את מבחן הדילוג של הרמה
    pass(level) {
      if (!isPassed(level)) passed.push(LEVELS[level].id);
      return save();
    },
  };
}

// החידות של מבחן הדילוג: 3 שונות מהרמה, אחרות בכל פעם
export function examPuzzles(level, random = Math.random) {
  const left = [...LEVELS[level].puzzles];
  return [1, 2, 3].map(() => left.splice(Math.floor(random() * left.length), 1)[0]);
}
