import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const porta = Number(process.env.PORT || 8123);
http.createServer(async (q, r) => {
  const caminho = normalize(join(raiz, decodeURIComponent(new URL(q.url, 'http://x').pathname)));
  if (!(caminho + sep).startsWith(raiz)) return r.writeHead(403).end();
  try {
    const f = caminho.endsWith(sep) ? caminho + 'index.html' : caminho;
    const dados = await readFile(f);
    r.writeHead(200, { 'content-type': tipos[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(dados);
  } catch { r.writeHead(404).end('não achei'); }
}).listen(porta, '127.0.0.1', () => console.log(`http://localhost:${porta}`));
