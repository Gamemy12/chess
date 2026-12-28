// צלילי המשחק. הם נוצרים בקוד, בלי קובצי שמע.

// איזה צליל מתאים למהלך. סיום חשוב משח, ושח חשוב מהכאה.
export function soundFor(status, capture) {
  if (status.over) return 'end';
  if (status.check) return 'check';
  return capture ? 'capture' : 'move';
}

// נקישת עץ: צליל נמוך שיורד מהר, כמו כלי שמונח על לוח
function knock(ctx, at, pitch, volume) {
  const tone = ctx.createOscillator();
  tone.type = 'triangle';
  tone.frequency.setValueAtTime(pitch, at);
  tone.frequency.exponentialRampToValueAtTime(pitch / 2, at + 0.09);
  fadeOut(ctx, tone, at, 0.12, volume);
}

function note(ctx, at, pitch, length, volume) {
  const tone = ctx.createOscillator();
  tone.type = 'sine';
  tone.frequency.setValueAtTime(pitch, at);
  fadeOut(ctx, tone, at, length, volume);
}

function fadeOut(ctx, tone, at, length, volume) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  tone.connect(gain).connect(ctx.destination);
  tone.start(at);
  tone.stop(at + length);
}

const SOUNDS = {
  move: (ctx, at) => knock(ctx, at, 420, 0.5),
  capture: (ctx, at) => {
    knock(ctx, at, 620, 0.5);
    knock(ctx, at + 0.08, 300, 0.6);
  },
  check: (ctx, at) => {
    note(ctx, at, 660, 0.16, 0.35);
    note(ctx, at + 0.14, 880, 0.28, 0.35);
  },
  end: (ctx, at) => {
    [523, 659, 784].forEach((pitch, i) => note(ctx, at + i * 0.16, pitch, 0.5, 0.3));
  },
};

export function schedule(ctx, name, at) {
  SOUNDS[name](ctx, at);
}

let context = null;

// הדפדפן מרשה צליל רק אחרי נגיעה, ולכן יוצרים את ההקשר רק בצליל הראשון.
// תקלה בצליל לא צריכה לעצור את המשחק.
export function play(name) {
  try {
    context ??= new AudioContext();
    if (context.state !== 'running') context.resume().catch(() => {});
    schedule(context, name, context.currentTime + 0.01);
  } catch (error) {
    console.warn('הצליל לא נוגן', error);
  }
}
