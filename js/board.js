// ציור הלוח. הקובץ הזה רק מציג, ואת המצב הוא מקבל מ-Game.
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = [8, 7, 6, 5, 4, 3, 2, 1];

export const PIECE_NAMES = { k: 'מלך', q: 'מלכה', r: 'צריח', b: 'רץ', n: 'פרש', p: 'רגלי' };
const COLOR_NAMES = { w: 'לבן', b: 'שחור' };

// סדר הציור: מ-a8 (למעלה משמאל) עד h1 (למטה מימין), הלבן למטה
export const SQUARES = RANKS.flatMap((rank) => FILES.map((file) => file + rank));

// אותו סדר, או הפוך כשהשחור למטה
export function squareOrder(flipped) {
  return flipped ? [...SQUARES].reverse() : SQUARES;
}

// a1 כהה, וכל משבצת שכנה בצבע ההפוך
export function isDark(square) {
  return (FILES.indexOf(square[0]) + Number(square[1])) % 2 === 1;
}

function label(kind, text) {
  const span = document.createElement('span');
  span.className = kind;
  span.textContent = text;
  span.ariaHidden = 'true';
  return span;
}

// בונה את 64 המשבצות פעם אחת, ומחזיר פונקציה שמעדכנת אותן בכל שינוי.
// onTap נקראת עם שם המשבצת שנגעו בה.
export function createBoard(container, onTap) {
  const buttons = new Map(SQUARES.map((square) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `square ${isDark(square) ? 'dark' : 'light'}`;
    button.dataset.square = square;
    button.addEventListener('click', () => onTap(square));
    return [square, button];
  }));
  let placedFlipped = null;

  // מסדר את המשבצות. המספרים תמיד בצד שמאל והאותיות תמיד למטה.
  function place(flipped) {
    if (flipped === placedFlipped) return;
    placedFlipped = flipped;
    container.querySelectorAll('.rank, .file').forEach((element) => element.remove());
    container.replaceChildren(...squareOrder(flipped).map((square, index) => {
      const button = buttons.get(square);
      if (index % 8 === 0) button.append(label('rank', square[1]));
      if (index >= 56) button.append(label('file', square[0]));
      return button;
    }));
  }

  // showMoves: האם לסמן מהלכים חוקיים. flipped: האם השחור למטה.
  // hint: המהלך המומלץ { from, to }, או null.
  return function render(game, selected, { showMoves, flipped, hint }) {
    place(flipped);
    const last = game.lastMove;
    const targets = new Map(
      (selected && showMoves ? game.legalMoves(selected) : []).map((move) => [move.to, move]),
    );
    for (const [square, button] of buttons) {
      const piece = game.pieceAt(square);
      const target = targets.get(square);
      drawPiece(button, piece);
      button.classList.toggle('last', square === last?.from || square === last?.to);
      button.classList.toggle('hint', square === hint?.from || square === hint?.to);
      button.classList.toggle('selected', square === selected);
      button.classList.toggle('target', Boolean(target) && !target.capture);
      button.classList.toggle('capture', Boolean(target?.capture));
      button.ariaPressed = String(square === selected);
      button.ariaLabel = [
        square,
        piece ? `${PIECE_NAMES[piece.type]} ${COLOR_NAMES[piece.color]}` : 'ריק',
        target && (target.capture ? 'אפשר להכות' : 'אפשר לזוז לכאן'),
      ].filter(Boolean).join(', ');
    }
  };
}

function drawPiece(button, piece) {
  const name = piece ? piece.color + piece.type : '';
  if ((button.dataset.piece ?? '') === name) return; // הכלי לא השתנה
  button.dataset.piece = name;
  button.querySelector('img')?.remove();
  if (!piece) return;
  const img = document.createElement('img');
  img.src = `pieces/${name}.webp`;
  img.alt = '';
  img.className = piece.color;
  img.draggable = false;
  button.prepend(img);
}
