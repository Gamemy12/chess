// שומר עותק של קובצי המשחק בטלפון, כדי שאפשר יהיה לשחק בלי אינטרנט.
// הדפדפן מריץ את הקובץ הזה ברקע, בנפרד מהדף.

const VERSION = '1';
const PREFIX = 'chess-';
const CACHE = PREFIX + VERSION;

// הסרטון לא כאן בכוונה: הוא כבד יותר מכל המשחק יחד, ונטען מהרשת
const FILES = [
  './',
  'manifest.webmanifest',
  'css/style.css',
  'js/board.js',
  'js/clock-view.js',
  'js/clock.js',
  'js/computer.js',
  'js/dialog.js',
  'js/engine.js',
  'js/game.js',
  'js/help.js',
  'js/main.js',
  'js/messages.js',
  'js/offline.js',
  'js/promotion.js',
  'js/settings.js',
  'js/setup.js',
  'js/sound.js',
  'js/storage.js',
  'js/tap.js',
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
    const cache = await caches.open(CACHE);
    // reload: ישר מהאתר, ולא עותק ישן שהדפדפן זוכר
    await cache.addAll([...URLS].map((url) => new Request(url, { cache: 'reload' })));
  })());
});

// מופעל רק אחרי שכל הדפים עם הגרסה הקודמת נסגרו, ולכן אפשר למחוק אותה.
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
