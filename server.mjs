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
let api;
if (process.env.CPTEALE_TEST_ACCESS) {
  // Dev only. The database is discarded with the local process.
  const { PGlite } = await import('@electric-sql/pglite');
  const { createHash } = await import('node:crypto');
  const { createStore } = await import('./lib/store.mjs');
  const { handler } = await import('./lib/service.mjs');
  const pg = new PGlite();
  const store = await createStore(async (sql,params) => (await pg.query(sql,params)).rows);
  const key = createHash('sha256').update(process.env.CPTEALE_TEST_ACCESS).digest('hex');
  api = name => handler(name,async()=>store,key);
}
const rules = JSON.parse(await readFile(new URL('vercel.json', import.meta.url),'utf8')).headers;
createServer(async (req, res) => {
  const path = req.url.split('?')[0];
  for (const rule of rules) {
    if (new RegExp('^' + rule.source + '$').test(path)) {
      for (const {key,value} of rule.headers) res.setHeader(key,value);
    }
  }
  if (['/api/admin','/api/measure'].includes(path)) {
    if (!api) return res.writeHead(req.method === 'GET' ? 401 : 503).end();
    const request = new Request('http://127.0.0.1:' + port + req.url, {
      method:req.method,headers:req.headers,
      ...(['GET','HEAD'].includes(req.method) ? {} : {body:req,duplex:'half'})
    });
    const response = await api(path.slice(5))(request);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    return res.end(await response.text());
  }
  const file = path === '/' ? 'index.html'
    : /^\/(support|admin)\/?$/.test(path) ? path.split('/')[1] + '/index.html' : path.slice(1);
  const type = contentTypes[extname(file)];
  const allowed = /^(((support|admin)\/)?index\.html|(style|support|admin)\.css|(app|projects|site|support|language|admin|measure)\.js|assets\/(?:images\/|fonts\/)?[\w-]+\.\w+)$/.test(file);
  if (allowed && type) {
    try {
      const body = await readFile(new URL(file, import.meta.url));
      res.writeHead(200, {'Content-Type':type, 'Cache-Control':'no-cache'});
      return res.end(body);
    } catch {}
  }
  res.writeHead(404).end();
}).listen(port, '127.0.0.1', () => console.log('CPTEALE   http://127.0.0.1:' + port));
