import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame } from './game-engine.mjs';

const onlyO = () => 1.5 / 7;
const ordered = (cells) => [...cells].sort(([ar, ac], [br, bc]) => ar - br || ac - bc);
const shift = (cells, dr, dc) => cells.map(([row, col]) => [row + dr, col + dc]);
const left = (cells) => Math.min(...cells.map(([, col]) => col));
const right = (cells) => Math.max(...cells.map(([, col]) => col));
const bottom = (cells) => Math.max(...cells.map(([row]) => row));
const normalize = (cells) => ordered(shift(cells, -Math.min(...cells.map(([row]) => row)), -left(cells)));
const emptyBoard = (rows, columns) => Array.from({ length: rows }, () => Array(columns).fill(0));

function lockedCells(board) {
  return board.flatMap((row, r) => row.flatMap((cell, c) => cell === 0 ? [] : [[r, c]]));
}

function moveToEdge(game, dx) {
  const { board, piece } = game.snapshot();
  const distance = dx < 0 ? left(piece.cells) : board[0].length - 1 - right(piece.cells);
  for (let i = 0; i < distance; i++) game.move(dx);
  assert.deepEqual(ordered(game.snapshot().piece.cells), ordered(shift(piece.cells, 0, dx * distance)));
}

test('injected random values select pieces in order and the preview becomes active', () => {
  const types = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
  let draw = 0;
  const game = createGame({ random: () => ((draw++ % types.length) + 0.5) / types.length });

  for (const [index, type] of types.entries()) {
    const state = game.snapshot();
    assert.equal(state.piece.type, type);
    assert.equal(state.next, types[(index + 1) % types.length]);
    if (index < types.length - 1) game.hardDrop();
  }
});

test('movement stops at both edges without changing the rest of the state', () => {
  const game = createGame({ random: onlyO });
  for (const dx of [-1, 1]) {
    moveToEdge(game, dx);
    const atEdge = game.snapshot();
    assert.equal(dx < 0 ? left(atEdge.piece.cells) : right(atEdge.piece.cells),
      dx < 0 ? 0 : atEdge.board[0].length - 1);
    game.move(dx);
    assert.deepEqual(game.snapshot(), atEdge);
  }
});

test('T rotates clockwise and a wall collision leaves its state unchanged', () => {
  const makeGame = () => createGame({ random: () => 2.5 / 7 });
  const game = makeGame();
  for (let i = 0; i < 4; i++) game.step();
  const initial = game.snapshot();
  game.rotate();
  const firstTurn = game.snapshot();
  assert.deepEqual(normalize(firstTurn.piece.cells),
    normalize(initial.piece.cells.map(([row, col]) => [col, -row])));
  game.rotate();
  const secondTurn = game.snapshot();
  assert.deepEqual(normalize(secondTurn.piece.cells),
    normalize(firstTurn.piece.cells.map(([row, col]) => [col, -row])));

  const againstWall = makeGame();
  for (let i = 0; i < 4; i++) againstWall.step();
  const width = ({ piece: { cells } }) => right(cells) - left(cells) + 1;
  const firstTurnWidens = width(firstTurn) > width(initial);
  const before = firstTurnWidens ? initial : firstTurn;
  const after = firstTurnWidens ? firstTurn : secondTurn;
  if (!firstTurnWidens) againstWall.rotate();
  // Move to the wall on the side where the next turn expands the footprint.
  const dx = left(after.piece.cells) < left(before.piece.cells) ? -1 : 1;
  moveToEdge(againstWall, dx);
  const blocked = againstWall.snapshot();
  againstWall.rotate();
  assert.deepEqual(againstWall.snapshot(), blocked);
});

test('step falls one row, hard drop reaches the floor, and step locks above the stack', () => {
  const game = createGame({ random: onlyO });
  const initial = game.snapshot();
  const { board, piece } = initial;
  assert.deepEqual(board, emptyBoard(20, 10));
  game.rotate();
  assert.deepEqual(game.snapshot(), initial);
  game.step();
  assert.deepEqual(ordered(game.snapshot().piece.cells), ordered(shift(piece.cells, 1, 0)));
  assert.deepEqual(game.snapshot().board, board);

  game.hardDrop();
  const floorCells = shift(piece.cells, board.length - 1 - bottom(piece.cells), 0);
  const afterDrop = game.snapshot();
  assert.deepEqual(lockedCells(afterDrop.board), ordered(floorCells));
  assert.deepEqual(ordered(afterDrop.piece.cells), ordered(piece.cells));

  const stackTop = Math.min(...floorCells.map(([row]) => row));
  const distance = stackTop - 1 - bottom(afterDrop.piece.cells);
  for (let i = 0; i < distance; i++) game.step();
  assert.deepEqual(game.snapshot().board, afterDrop.board);
  assert.deepEqual(ordered(game.snapshot().piece.cells), ordered(shift(piece.cells, distance, 0)));
  game.step();
  const stacked = game.snapshot();
  assert.deepEqual(lockedCells(stacked.board), ordered([...floorCells, ...shift(piece.cells, distance, 0)]));
  assert.deepEqual(ordered(stacked.piece.cells), ordered(piece.cells));
  assert.equal(stacked.score, 0);
  assert.equal(stacked.lines, 0);
});

test('O pieces clear two rows at a time, score 100 per line, and level up at ten lines', () => {
  const game = createGame({ random: onlyO, rows: 4, columns: 4 });
  assert.equal(game.snapshot().level, 1);
  for (let lines = 2; lines <= 10; lines += 2) {
    moveToEdge(game, -1);
    game.hardDrop();
    const halfFull = game.snapshot();
    assert.deepEqual(halfFull.board, [[0, 0, 0, 0], [0, 0, 0, 0], ['O', 'O', 0, 0], ['O', 'O', 0, 0]]);
    assert.equal(halfFull.score, (lines - 2) * 100);
    assert.equal(halfFull.lines, lines - 2);
    moveToEdge(game, 1);
    game.hardDrop();
    const cleared = game.snapshot();
    assert.deepEqual(cleared.board, emptyBoard(4, 4));
    assert.equal(cleared.lines, lines);
    assert.equal(cleared.score, lines * 100);
    assert.equal(cleared.level, lines < 10 ? 1 : 2);
    assert.equal(cleared.gameOver, false);
  }
});

test('a colliding spawn ends the game and every action leaves the final state unchanged', () => {
  const game = createGame({ random: onlyO, rows: 4, columns: 6 });
  game.hardDrop();
  assert.equal(game.snapshot().gameOver, false);
  game.hardDrop();
  const ended = game.snapshot();
  assert.equal(ended.gameOver, true);
  assert.equal(ended.piece, null);
  assert.equal(lockedCells(ended.board).length, 8);
  for (const action of [() => game.move(-1), () => game.move(1), () => game.rotate(),
    () => game.step(), () => game.hardDrop()]) {
    action();
    assert.deepEqual(game.snapshot(), ended);
  }
});

test('a single full row earns exactly 100 points', () => {
  const game = createGame({ random: () => 0, rows: 4, columns: 4 });
  game.hardDrop();
  const state = game.snapshot();
  assert.deepEqual(state.board, emptyBoard(4, 4));
  assert.equal(state.lines, 1);
  assert.equal(state.score, 100);
});

test('mutating a snapshot cannot mutate the board, active piece, or game metadata', () => {
  const game = createGame({ random: onlyO });
  game.hardDrop();
  const snapshot = game.snapshot();
  const expected = structuredClone(snapshot);
  const [row, col] = lockedCells(snapshot.board)[0];
  snapshot.board[row][col] = 0;
  snapshot.board[0] = ['L'];
  snapshot.piece.cells[0][0] += 100;
  snapshot.piece.cells.pop();
  snapshot.piece.type = 'L';
  snapshot.next = 'I';
  snapshot.score = 1000;
  assert.deepEqual(game.snapshot(), expected);
});
