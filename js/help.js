// חלון הסרטון "איך משחקים?"
import { openDialog } from './dialog.js';

export function connectHelp(button, dialog) {
  const video = dialog.querySelector('video');
  const error = dialog.querySelector('.error');

  video.addEventListener('error', () => {
    error.hidden = false;
    video.hidden = true;
  });

  button.addEventListener('click', async () => {
    if (video.error) video.load(); // הטעינה הקודמת נכשלה, מנסים שוב
    error.hidden = true;
    video.hidden = false;
    video.currentTime = 0;
    const closed = openDialog(dialog);
    // הסרטון נטען רק עכשיו. אם הדפדפן לא מנגן לבד, כפתור הניגון נשאר על המסך
    video.play().catch(() => {});
    await closed;
    video.pause();
  });
}
