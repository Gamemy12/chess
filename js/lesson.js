// תיבת המורה שמתחת ללוח, במצב לימוד. כאן רק מחליטים מה כתוב בה.
import { Chess } from '../vendor/chess.js';
import { explain, nudge } from './teacher.js';

// הטקסטים למהלך המומלץ: רמז קטן, וההסבר המלא שמופיע אחרי לחיצה
export function prepareLesson(pgn, move) {
  const chess = new Chess();
  chess.loadPgn(pgn);
  return { nudge: nudge(chess, move), full: explain(chess, move) };
}

// hint: null, 'thinking', 'failed' או המהלך המומלץ. lesson: מה ש-prepareLesson החזירה.
// מחזיר { text, button }. button ריק כשאין על מה ללחוץ.
export function lessonView({ over, computerTurn, hint, lesson, revealed }) {
  if (over) return { text: 'המשחק נגמר. אפשר לבטל מהלך ולנסות דרך אחרת.', button: '' };
  if (computerTurn) return { text: 'עכשיו תור המחשב.', button: '' };
  if (hint === 'failed') return { text: 'לא נמצא רמז.', button: 'לנסות שוב' };
  if (!lesson) return { text: 'מחפש רמז...', button: '' };
  return revealed ? { text: lesson.full, button: '' } : { text: lesson.nudge, button: 'הראה לי למה' };
}
