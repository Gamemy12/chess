// פותח חלון ומחזיר את הערך (value) של הכפתור שנלחץ. סגירה בלי בחירה מחזירה ''.
export function openDialog(dialog) {
  return new Promise((resolve) => {
    dialog.returnValue = '';
    dialog.onclick = (event) => {
      const button = event.target.closest('button');
      if (button) dialog.close(button.value);
    };
    dialog.addEventListener('close', () => resolve(dialog.returnValue), { once: true });
    dialog.showModal();
  });
}
