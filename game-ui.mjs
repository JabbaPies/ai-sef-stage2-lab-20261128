import { createGame } from './game-engine.mjs';

const rows = 20;
const columns = 10;
const previews = {
  I: ['####'],
  O: ['##', '##'],
  T: ['.#.', '###'],
  S: ['.##', '##.'],
  Z: ['##.', '.##'],
  J: ['#..', '###'],
  L: ['..#', '###'],
};
const keyActions = new Map([
  ['ArrowLeft', 'left'],
  ['ArrowRight', 'right'],
  ['ArrowUp', 'rotate'],
  ['ArrowDown', 'down'],
  ['Space', 'drop'],
  ['KeyP', 'pause'],
]);
const engineActions = {
  left: game => game.move(-1),
  right: game => game.move(1),
  rotate: game => game.rotate(),
  down: game => game.step(),
  drop: game => game.hardDrop(),
};

const byId = id => document.getElementById(id);
const board = byId('board');
const preview = byId('preview');
const overlay = byId('overlay');
const status = byId('status');
const start = byId('start');
const pause = byId('pause');
const cells = Array.from({ length: rows * columns }, () => document.createElement('div'));
board.append(...cells);

let game;
let state;
let paused = false;
let timer;
let displayedNext;

function seededRandom() {
  let seed = 0x5eed1234;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
}

function renderPreview(type) {
  if (type === displayedNext) return;
  displayedNext = type;
  preview.replaceChildren();
  preview.setAttribute('aria-label', type ? `Next piece ${type}` : 'No next piece');
  const shape = previews[type];
  if (!shape) return;
  preview.style.gridTemplateColumns = `repeat(${shape[0].length}, var(--preview-cell))`;
  for (const row of shape) {
    for (const mark of row) {
      const cell = document.createElement('div');
      if (mark === '#') cell.dataset.piece = type;
      preview.append(cell);
    }
  }
}

function showStatus(message) {
  overlay.hidden = !message;
  if (status.textContent !== message) status.textContent = message;
}

function render() {
  state = game.snapshot();
  const tiles = state.board.flat();
  if (state.piece) {
    for (const [row, column] of state.piece.cells) {
      if (row >= 0 && row < rows && column >= 0 && column < columns) {
        tiles[row * columns + column] = state.piece.type;
      }
    }
  }
  cells.forEach((cell, index) => {
    cell.dataset.piece = tiles[index] || '';
  });
  for (const field of ['score', 'lines', 'level']) {
    byId(field).textContent = state[field];
  }
  renderPreview(state.next);
  pause.setAttribute('aria-pressed', String(paused));
  pause.querySelector('span').textContent = paused ? 'Resume' : 'Pause';
  showStatus(state.gameOver ? 'Game over' : paused ? 'Paused' : '');
  if (state.gameOver) window.clearTimeout(timer);
}

function scheduleGravity() {
  window.clearTimeout(timer);
  if (paused || state.gameOver) return;
  const delay = Math.max(90, 850 - (state.level - 1) * 65);
  timer = window.setTimeout(() => {
    game.step();
    render();
    scheduleGravity();
  }, delay);
}

function act(action) {
  if (!state || state.gameOver) return;
  if (action === 'pause') {
    paused = !paused;
    render();
    scheduleGravity();
  } else if (!paused) {
    engineActions[action](game);
    render();
    if (action === 'drop') scheduleGravity();
  }
}

start.addEventListener('click', () => {
  try {
    game = createGame({ random: seededRandom(), rows, columns });
  } catch (error) {
    console.error(error);
    showStatus('Game engine unavailable');
    return;
  }
  paused = false;
  start.textContent = 'Restart';
  render();
  byId('well').focus({ preventScroll: true });
  scheduleGravity();
});

for (const button of document.querySelectorAll('[data-action]')) {
  button.addEventListener('click', () => act(button.dataset.action));
}

document.addEventListener('keydown', event => {
  const action = keyActions.get(event.code);
  if (!action || event.altKey || event.ctrlKey || event.metaKey) return;
  if (action === 'drop' && (event.target === start || !state || state.gameOver || paused)) return;
  if (!state || state.gameOver) return;
  event.preventDefault();
  if (event.repeat && (action === 'pause' || action === 'drop')) return;
  act(action);
});
