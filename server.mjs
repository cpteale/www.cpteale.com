import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import './logo.mjs';

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp'
};

const port = Number(process.env.PORT || 5173);
createServer(async (req, res) => {
  const path = req.url.split('?')[0];
  const file = path === '/' ? 'index.html'
    : ['/support', '/support/'].includes(path) ? 'support/index.html' : path.slice(1);
  const type = contentTypes[extname(file)];
  const allowed = /^((support\/)?index\.html|(style|support)\.css|(app|projects|site|support|language)\.js|assets\/(?:images\/|fonts\/)?[\w-]+\.\w+)$/.test(file);
  if (allowed && type) {
    try {
      const body = await readFile(new URL(file, import.meta.url));
      res.writeHead(200, {'Content-Type':type, 'Cache-Control':'no-cache'});
      return res.end(body);
    } catch {}
  }
  res.writeHead(404).end();
}).listen(port, '127.0.0.1', () => console.log('CPTEALE   http://127.0.0.1:' + port));
