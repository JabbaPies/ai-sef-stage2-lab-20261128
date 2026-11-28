# Block Stack interface

`game-engine.mjs` exports `createGame({ random = Math.random, rows = 20, columns = 10 } = {})`. It returns `snapshot()`, `move(dx)`, `rotate()`, `step()` and `hardDrop()`. `move` takes `-1` or `1`. `step` either moves down one cell or locks the piece and advances the game. `hardDrop` locks at the lowest valid position and spawns the next piece. `rotate` attempts a clockwise turn and leaves the piece as-is if the target collides. Wall kicks are out of scope. The O piece does not rotate. Once the game ends, actions leave the state unchanged.

`snapshot()` returns a copy of `{ board, piece, next, score, lines, level, gameOver }`. `board` is a rows-by-columns grid of `0` (empty) or piece identifiers. The active `piece` is `{ type, cells }` or `null` after game over. Each cell is an absolute `[row, column]` pair. The active piece is drawn separately from the locked board. The `next` identifier is a string.

Map `Math.floor(random() * 7)` to `I, O, T, S, Z, J, L` in that order. Pieces spawn top-centred in their default orientation. A colliding spawn sets `gameOver`. Clear every complete row after locking and add empty rows at the top. Each line scores 100 points. Level starts at 1 and increases after every 10 cleared lines. Dropping has no point bonus.

The UI uses the public engine interface only. A restart creates a new game with the same seeded random sequence. The engine is pure JavaScript with no DOM. Run integrated tests with `node --test --test-isolation=none`.
