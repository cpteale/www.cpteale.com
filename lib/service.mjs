import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { database } from './store.mjs';
import projects from '../projects.js';

const ids = new Set(projects.map(p => p.id));
const cookieName = '__Host-cpteale';
const random = () => randomBytes(32).toString('hex');
const digest = value => createHash('sha256').update(value).digest('hex');
const derive = (password, salt) => promisify(scrypt)(password, salt, 64, {
  N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024
});
function reply(status, data, token) {
  const headers = new Headers({
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex, nofollow'
  });
  if (token !== undefined) headers.set('Set-Cookie', cookieName + '=' + token +
    '; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=' + (token ? 28800 : 0));
  return new Response(status === 204 ? null : JSON.stringify(data || {}), { status, headers });
}
async function parse(req) {
  if (req.headers.get('content-type')?.split(';')[0] !== 'application/json' ||
      Number(req.headers.get('content-length')) > 2048) return null;
  let raw = '';
  const decoder = new TextDecoder();
  for await (const chunk of req.body || []) {
    raw += decoder.decode(chunk, {stream:true});
    if (raw.length > 2048) return null;
  }
  try {return JSON.parse(raw + decoder.decode());} catch {return null;}
}

function metrics(req, data) {
  const ua = req.headers.get('user-agent') || '';
  const country = req.headers.get('x-vercel-ip-country');
  if (data.type === 'project' && ids.has(data.id)) return [{m:'project',v:data.id}];
  if (data.type === 'email' && (ids.has(data.id) || data.id === 'general')) return [{m:'email',v:data.id}];
  if (data.type !== 'page' || !['home','support'].includes(data.id) || !['fr','en'].includes(data.lang)) return [];
  return [
    {m:'page',v:data.id},
    {m:'lang',v:data.lang},
    {m:'country',v:/^[A-Z]{2}$/.test(country || '') ? country : 'ZZ'},
    {m:'device',v:/Android|iPhone|iPad|Mobile|Tablet/i.test(ua) ? 'mobile' : 'desktop'}
  ];
}

export function handler(section, getDb = database, setupHash = process.env.CPTEALE_SETUP_HASH?.trim()) {
  return async req => {
    try {
      const admin = section === 'admin';
      const url = new URL(req.url);
      const cookie = (req.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-cpteale=([a-f0-9]{64})(?:;|$)/)?.[1];
      if (admin && req.method === 'GET') {
        if (!cookie) return reply(401);
        const days = Number(url.searchParams.get('days') || 7);
        if (![7,14,30].includes(days)) return reply(400);
        const db = await getDb();
        if (!await db.valid(digest(cookie))) return reply(401);
        return reply(200,{days, time:new Date().toISOString(), rows:await db.read(days)});
      }
      if (req.method !== 'POST') return reply(405);
      if (req.headers.get('origin') !== url.origin ||
          (req.headers.has('sec-fetch-site') && req.headers.get('sec-fetch-site') !== 'same-origin')) return reply(403);
      const data = await parse(req);
      if (!data || typeof data !== 'object') return reply(400);
      if (admin && data.action === 'logout') {
        if (cookie) await (await getDb()).logout(digest(cookie));
        return reply(204,null,'');
      }
      if (!/^[a-f0-9]{64}$/.test(setupHash || '')) return reply(503);
      const ip = req.headers.get('x-vercel-forwarded-for') || req.headers.get('x-forwarded-for') || 'local';
      const epoch = new Date().toISOString().slice(0,10);
      const fingerprint = createHmac('sha256',setupHash).update(section + ':' + epoch + ':' + ip.split(',')[0].trim()).digest('hex');
      if (!admin) {
        const entries = metrics(req,data);
        if (!entries.length) return reply(400);
        if (/bot\b|spider|crawler|headless/i.test(req.headers.get('user-agent') || '')) return reply(204);
        const db = await getDb();
        if (!await db.limit(fingerprint,90,60)) return reply(429);
        await db.add(entries);
        return reply(204);
      }
      const { action, password, code } = data;
      if (!['login','activate'].includes(action) || typeof password !== 'string' ||
          password.length < 15 || password.length > 200) return reply(400);
      const db = await getDb();
      if (!await db.limit(fingerprint,8,900) || !await db.limit('login',60,900)) return reply(429);
      if (action === 'activate') {
        if (typeof code !== 'string' || !timingSafeEqual(Buffer.from(digest(code),'hex'),Buffer.from(setupHash,'hex'))) return reply(401);
        const salt = random();
        const verifier = (await derive(password,salt)).toString('hex');
        if (!await db.create(salt,verifier)) return reply(401);
      } else {
        const owner = await db.owner();
        if (!owner || !timingSafeEqual(await derive(password,owner.salt),Buffer.from(owner.verifier,'hex'))) return reply(401);
      }
      const token = random();
      await db.start(digest(token));
      return reply(204,null,token);
    } catch {
      return reply(503);
    }
  };
}
