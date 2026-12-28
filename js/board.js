// ציור הלוח. הקובץ הזה רק מציג, ואת המצב הוא מקבל מ-Game.
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = [8, 7, 6, 5, 4, 3, 2, 1];

const PIECE_NAMES = { k: 'מלך', q: 'מלכה', r: 'צריח', b: 'רץ', n: 'פרש', p: 'רגלי' };
const COLOR_NAMES = { w: 'לבן', b: 'שחור' };

// סדר הציור: מ-a8 (למעלה משמאל) עד h1 (למטה מימין), הלבן למטה
export const SQUARES = RANKS.flatMap((rank) => FILES.map((file) => file + rank));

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

export function drawBoard(container, game) {
  container.replaceChildren(...SQUARES.map((square) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `square ${isDark(square) ? 'dark' : 'light'}`;
    button.dataset.square = square;

    const piece = game.pieceAt(square);
    button.ariaLabel = piece
      ? `${square}, ${PIECE_NAMES[piece.type]} ${COLOR_NAMES[piece.color]}`
      : `${square}, ריק`;
    if (piece) {
      const img = document.createElement('img');
      img.src = `pieces/${piece.color}${piece.type}.webp`;
      img.alt = '';
      img.className = piece.color;
      img.draggable = false;
      button.append(img);
    }

    if (square[0] === 'a') button.append(label('rank', square[1]));
    if (square[1] === '1') button.append(label('file', square[0]));
    return button;
  }));
}
