import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const routes = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/game.css', ['game.css', 'text/css; charset=utf-8']],
  ['/game-ui.mjs', ['game-ui.mjs', 'text/javascript; charset=utf-8']],
  ['/game-engine.mjs', ['game-engine.mjs', 'text/javascript; charset=utf-8']],
]);

const host = '127.0.0.1';
const port = Number(process.argv[2] ?? 8766);
const server = createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  const route = routes.get(request.url.split('?', 1)[0]);
  if (!route) {
    response.writeHead(404).end();
    return;
  }
  const [file, contentType] = route;
  try {
    const body = await readFile(new URL(file, import.meta.url));
    response.writeHead(200, { 'Content-Type': contentType, 'Content-Length': body.length });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch (error) {
    console.error(error.message);
    response.writeHead(500).end();
  }
});

server.listen(port, host, () => {
  console.log(`Block Stack ready at http://${host}:${server.address().port}`);
});
