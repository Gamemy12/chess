// שומר עותק של קובצי המשחק בטלפון, כדי שאפשר יהיה לשחק בלי אינטרנט.
// הדפדפן מריץ את הקובץ הזה ברקע, בנפרד מהדף.

// משתנה עם כל שינוי במשחק. לא כותבים ידנית: npm run version
const VERSION = '42422abc69';
const PREFIX = 'chess-';
const CACHE = PREFIX + VERSION;

// הסרטון לא כאן בכוונה: הוא כבד יותר מכל המשחק יחד, ונטען מהרשת
const FILES = [
  './',
  'manifest.webmanifest',
  'css/style.css',
  'js/attempt.js',
  'js/board.js',
  'js/challenge.js',
  'js/clock-view.js',
  'js/clock.js',
  'js/computer.js',
  'js/dialog.js',
  'js/engine.js',
  'js/game.js',
  'js/help.js',
  'js/journey.js',
  'js/lesson.js',
  'js/main.js',
  'js/messages.js',
  'js/offline.js',
  'js/progress.js',
  'js/promotion.js',
  'js/puzzle-screen.js',
  'js/puzzles.js',
  'js/settings.js',
  'js/setup.js',
  'js/sound.js',
  'js/storage.js',
  'js/tap.js',
  'js/teacher.js',
  'js/undo.js',
  'js/worker.js',
  'vendor/chess.js',
  'images/home.webp',
  'images/how-to-play.webp',
  'images/icon.png',
  'pieces/bb.webp',
  'pieces/bk.webp',
  'pieces/bn.webp',
  'pieces/bp.webp',
  'pieces/bq.webp',
  'pieces/br.webp',
  'pieces/wb.webp',
  'pieces/wk.webp',
  'pieces/wn.webp',
  'pieces/wp.webp',
  'pieces/wq.webp',
  'pieces/wr.webp',
];
const URLS = new Set(FILES.map((file) => new URL(file, self.location).href));

// בביקור הראשון מורידים הכול. אם קובץ אחד נכשל, העותק לא נשמר וננסה שוב בביקור הבא
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const responses = await Promise.all([...URLS].map(async (url) => {
      // reload ו-?v: ישר מהאתר, ולא עותק ישן שנשאר בדפדפן או בשרת בדרך
      const response = await fetch(`${url}?v=${VERSION}`, { cache: 'reload' });
      if (!response.ok) throw new Error(`${response.status}: ${url}`);
      return [url, response];
    }));
    const cache = await caches.open(CACHE);
    await Promise.all(responses.map(([url, response]) => cache.put(url, response)));
  })());
});

// השחקן לחץ על "עדכון": לא מחכים שכל הדפים ייסגרו
self.addEventListener('message', ({ data }) => {
  if (data === 'update') self.skipWaiting();
});

// מופעל אחרי שכל הדפים עם הגרסה הקודמת נסגרו, או אחרי לחיצה על "עדכון". אז מוחקים אותה.
// PREFIX: לאתרים אחרים באותה כתובת יש שמירה משלהם, ולא נוגעים בה
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter((key) => key.startsWith(PREFIX) && key !== CACHE);
    await Promise.all(old.map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

// קובץ של המשחק מגיע מהעותק. כל השאר, כמו הסרטון, מהרשת כרגיל
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  if (request.method !== 'GET' || !URLS.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(url.href)) ?? fetch(request);
  })());
});
