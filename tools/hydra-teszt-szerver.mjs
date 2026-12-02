// Helyi előnézet a Hydrához (csak fejlesztéshez): kiszolgálja a repó fájljait a 8767-es porton.
//   node tools/hydra-teszt-szerver.mjs   →   http://localhost:8767/eszkozok/hydra/index.html?demo
// A Hydra-hidat ehhez így indítsd:  HYDRA_ORIGINS=http://localhost:8767 node tools/hydra-hid.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
http.createServer((req, res) => {
  const rel = decodeURIComponent((req.url || '/').split('?')[0]);
  const file = path.normalize(path.join(ROOT, rel.endsWith('/') ? rel + 'index.html' : rel));
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('nincs ilyen'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(8767, '127.0.0.1', () => console.log('Hydra előnézet: http://localhost:8767/eszkozok/hydra/index.html?demo'));
