// מפעיל את sw.js, ששומר את המשחק בטלפון. בלי זה המשחק עובד כרגיל, אבל רק עם אינטרנט.
// כשגרסה חדשה כבר ירדה במלואה, מציג את bar עם כפתור שעובר אליה.
const MAX_WAIT = 4000; // אם הגרסה החדשה לא נכנסה לפעולה עד אז, פשוט טוענים מחדש

// serviceWorker, page, reload: אפשר להחליף בבדיקות
export async function saveForOffline(bar, {
  serviceWorker = navigator.serviceWorker, page = document, reload = () => location.reload(),
} = {}) {
  if (!serviceWorker) return;
  // בביקור הראשון עוד אין גרסה קודמת, ולכן אין מה לעדכן
  let installedBefore = Boolean(serviceWorker.controller);
  let updating = false;
  const button = bar.querySelector('button');
  const announce = () => { bar.hidden = false; };

  // גרסה חדשה נכנסה לפעולה. אם לחצו כאן, עוברים אליה.
  // אם לחצו בלשונית אחרת, לא קוטעים משחק ורק מציגים את הכפתור
  serviceWorker.addEventListener('controllerchange', () => {
    if (updating) reload();
    else if (installedBefore) announce();
    installedBefore = true;
  });

  try {
    const registration = await serviceWorker.register('sw.js');
    const announceIfReady = () => {
      if (registration.waiting && serviceWorker.controller) announce();
    };

    button.addEventListener('click', () => {
      button.disabled = true;
      if (!registration.waiting) {
        reload();
        return;
      }
      updating = true;
      registration.waiting.postMessage('update');
      setTimeout(reload, MAX_WAIT);
    });

    const follow = (worker) => worker?.addEventListener('statechange', announceIfReady);
    registration.addEventListener('updatefound', () => follow(registration.installing));
    follow(registration.installing); // אולי ההורדה התחילה עוד לפני שהקשבנו
    announceIfReady();

    // אפליקציה יכולה להישאר פתוחה ברקע ימים, ולכן בודקים שוב בכל חזרה אליה
    page.addEventListener('visibilitychange', () => {
      if (!page.hidden) registration.update().catch(() => {}); // בלי אינטרנט ננסה בפעם הבאה
    });
  } catch (error) {
    console.warn('המשחק לא נשמר לשימוש בלי אינטרנט', error);
  }
}
