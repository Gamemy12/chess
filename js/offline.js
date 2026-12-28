// מפעיל את sw.js, ששומר את המשחק בטלפון. בלי זה המשחק עובד כרגיל, אבל רק עם אינטרנט.
export async function saveForOffline() {
  try {
    await navigator.serviceWorker?.register('sw.js');
  } catch (error) {
    console.warn('המשחק לא נשמר לשימוש בלי אינטרנט', error);
  }
}
