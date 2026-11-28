const types = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
const shapes = {
  I: [[-0.5, -1.5], [-0.5, -0.5], [-0.5, 0.5], [-0.5, 1.5]],
  O: [[0, 0], [0, 1], [1, 0], [1, 1]],
  T: [[-1, 0], [0, -1], [0, 0], [0, 1]],
  S: [[-1, 0], [-1, 1], [0, -1], [0, 0]],
  Z: [[-1, -1], [-1, 0], [0, 0], [0, 1]],
  J: [[-1, -1], [0, -1], [0, 0], [0, 1]],
  L: [[-1, 1], [0, -1], [0, 0], [0, 1]],
};

export function createGame({ random = Math.random, rows = 20, columns = 10 } = {}) {
  const emptyRow = () => Array(columns).fill(0);
  const draw = () => types[Math.floor(random() * types.length)];
  let board = Array.from({ length: rows }, emptyRow);
  let piece = null;
  let next = draw();
  let lines = 0;
  let gameOver = false;

  function cells({ row, column, offsets }) {
    return offsets.map(([dy, dx]) => [row + dy, column + dx]);
  }

  function fits(candidate) {
    return cells(candidate).every(([row, column]) =>
      row >= 0 && row < rows && column >= 0 && column < columns && board[row][column] === 0
    );
  }

  function spawn() {
    const type = next;
    next = draw();
    const offsets = shapes[type];
    const left = Math.min(...offsets.map(([, dx]) => dx));
    const right = Math.max(...offsets.map(([, dx]) => dx));
    const candidate = {
      type,
      offsets,
      row: -Math.min(...offsets.map(([dy]) => dy)),
      column: Math.floor((columns - (right - left + 1)) / 2) - left,
    };
    if (fits(candidate)) {
      piece = candidate;
    } else {
      piece = null;
      gameOver = true;
    }
  }

  function lock() {
    for (const [row, column] of cells(piece)) {
      board[row][column] = piece.type;
    }
    const remaining = board.filter(row => row.includes(0));
    const cleared = rows - remaining.length;
    lines += cleared;
    board = [...Array.from({ length: cleared }, emptyRow), ...remaining];
    spawn();
  }

  function tryPosition(candidate) {
    if (!fits(candidate)) return false;
    piece = candidate;
    return true;
  }

  function descend() {
    return tryPosition({ ...piece, row: piece.row + 1 });
  }

  spawn();

  return {
    snapshot() {
      return {
        board: board.map(row => row.slice()),
        piece: piece && { type: piece.type, cells: cells(piece) },
        next,
        score: lines * 100,
        lines,
        level: 1 + Math.floor(lines / 10),
        gameOver,
      };
    },
    move(dx) {
      if (piece && (dx === -1 || dx === 1)) {
        tryPosition({ ...piece, column: piece.column + dx });
      }
    },
    rotate() {
      if (piece && piece.type !== 'O') {
        const offsets = piece.offsets.map(([dy, dx]) => [dx, -dy]);
        tryPosition({ ...piece, offsets });
      }
    },
    step() {
      if (piece && !descend()) lock();
    },
    hardDrop() {
      if (!piece) return;
      while (descend()) {
        // Keep descending until the next row is blocked.
      }
      lock();
    },
  };
}
