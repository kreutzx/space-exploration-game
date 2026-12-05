// Tiny local static server for game/ — `node serve.ts` then open http://localhost:8080
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(fileURLToPath(new URL('./game', import.meta.url)));
const MIME: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = resolve(join(root, normalize(p)));
  if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403).end(); return; }
  try { const s = statSync(file); if (!s.isFile()) throw 0; res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' }); createReadStream(file).pipe(res); }
  catch { res.writeHead(404).end('not found'); }
}).listen(8080, '127.0.0.1', () => console.log('game/ on http://localhost:8080'));
