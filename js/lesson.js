// תיבת המורה שמתחת ללוח, במצב לימוד. כאן רק מחליטים מה כתוב בה.
import { Chess } from '../vendor/chess.js';
import { explain, nudge, review } from './teacher.js';

const TITLES = { good: 'מהלך טוב!', ok: 'מהלך סביר.', mistake: 'אפשר טוב יותר.' };

const REVEAL = { action: 'hint', label: 'הראה לי למה' };
const SEARCH = { action: 'hint', label: 'לחפש שוב' };
const RETRY = { action: 'retry', label: 'לנסות שוב' };
const CONTINUE = { action: 'continue', label: 'להמשיך' };

function load(pgn) {
  const chess = new Chess();
  chess.loadPgn(pgn);
  return chess;
}

// הטקסטים למהלך המומלץ: רמז קטן, וההסבר המלא שמופיע אחרי לחיצה
export function prepareLesson(pgn, move) {
  const chess = load(pgn);
  return { nudge: nudge(chess, move), full: explain(chess, move) };
}

// המשוב על מהלך שבוצע. pgn הוא המשחק שלפני המהלך: { rating, title, text }
export function prepareFeedback(pgn, played, comparison) {
  const { rating, text } = review(load(pgn), played, comparison);
  return { rating, title: TITLES[rating], text };
}

// feedback: null, 'checking' או מה ש-prepareFeedback החזירה.
// paused: המחשב מחכה, כדי שיהיה אפשר לקרוא על הטעות ולנסות שוב.
// hint: null, 'thinking', 'failed' או המהלך המומלץ. lesson: מה ש-prepareLesson החזירה.
// מחזיר { feedback, text, buttons }.
export function lessonView({ over, computerTurn, paused, feedback, hint, lesson, revealed }) {
  if (feedback === 'checking') return { feedback: null, text: 'המורה בודק את המהלך...', buttons: [] };
  if (over) {
    return {
      feedback,
      text: 'המשחק נגמר. אפשר לבטל מהלך ולנסות דרך אחרת.',
      buttons: feedback?.rating === 'mistake' ? [RETRY] : [],
    };
  }
  if (paused) return { feedback, text: '', buttons: [RETRY, CONTINUE] };
  if (computerTurn) return { feedback, text: feedback ? '' : 'עכשיו תור המחשב.', buttons: [] };
  if (hint === 'failed') return { feedback, text: 'לא נמצא רמז.', buttons: [SEARCH] };
  if (!lesson) return { feedback, text: 'מחפש רמז...', buttons: [] };
  // ההסבר המלא מחליף את המשוב, כדי שלא יהיה יותר מדי טקסט
  if (revealed) return { feedback: null, text: lesson.full, buttons: [] };
  return { feedback, text: lesson.nudge, buttons: [REVEAL] };
}
