import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { database } from './store.mjs';
import { slug, publicData } from './catalog.mjs';
import { manage, account, loginCheck, recover } from './platform.mjs';
import { route } from './redirect.mjs';

const cookieName = '__Host-cpteale';
// Daily identifier of a network address, used by the rate limits. The address itself is never stored.
function visitor(req, section, secret) {
  const ip = req.headers.get('x-vercel-forwarded-for') || req.headers.get('x-forwarded-for') || 'local';
  const epoch = new Date().toISOString().slice(0,10);
  return createHmac('sha256',secret).update(section + ':' + epoch + ':' + ip.split(',')[0].trim()).digest('hex');
}
const random = () => randomBytes(32).toString('hex');
const digest = value => createHash('sha256').update(value).digest('hex');
const derive = (password, salt) => promisify(scrypt)(password, salt, 64, {
  N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024
});
function reply(status, data, token, name=cookieName) {
  const headers = new Headers({
    'Cache-Control': 'private, no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex, nofollow'
  });
  if (token !== undefined) headers.set('Set-Cookie', name + '=' + token +
    '; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=' + (token ? 28800 : 0));
  return new Response(status === 204 ? null : JSON.stringify(data || {}), { status, headers });
}
async function parse(req,max=16384) {
  if (req.headers.get('content-type')?.split(';')[0] !== 'application/json' ||
      Number(req.headers.get('content-length')) > max) return null;
  let raw = '';
  const decoder = new TextDecoder();
  for await (const chunk of req.body || []) {
    raw += decoder.decode(chunk, {stream:true});
    if (raw.length > max) return null;
  }
  try {return JSON.parse(raw + decoder.decode());} catch {return null;}
}

function metrics(req, data) {
  const ua = req.headers.get('user-agent') || '';
  const country = req.headers.get('x-vercel-ip-country');
  if (['download','email'].includes(data.type) && slug(data.id)) return [{m:data.type,v:data.id}];
  if (data.type === 'project' && slug(data.id)) return [{m:'project',v:data.id}];
  if (data.type !== 'page' || !['home','support','product','news','dakar'].includes(data.id) || !['fr','en'].includes(data.lang)) return [];
  return [
    ...(data.id==='product' && slug(data.product)?[{m:'project',v:data.product}]:[]),
    {m:'source',v:['direct','search','social','other'].includes(data.source)?data.source:'direct'},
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
      const key=process.env.CPTEALE_VAULT?.trim() || (!process.env.VERCEL && setupHash);
      const helpers={random,digest,derive,reply,key};
      if(section==='catalog'){
        if(req.method!=='GET')return reply(405);
        const {q}=await getDb();
        if(url.searchParams.has('image')){
          const id=url.searchParams.get('image');
          if(!/^photo-[a-f0-9]{32}$/.test(id))return reply(404);
          const [img]=await q('SELECT jpeg FROM cp_photos WHERE id=$1',[id]);
          if(!img)return reply(404);
          return new Response(Buffer.from(img.jpeg,'base64'),{headers:{'Content-Type':'image/jpeg','X-Content-Type-Options':'nosniff','Cache-Control':'public,max-age=86400'}});
        }
        return reply(200,await publicData(q));
      }
      if(section==='go'){
        // The database is opened by the first lookup, so a refused address costs no query.
        let db;
        const q=async(sql,params)=>(db??=await getDb()).q(sql,params);
        return await route(req,url,{
          alias:async name=>(await q('SELECT target FROM cp_alias WHERE name=$1',[name]))[0]?.target,
          product:async id=>(await q("SELECT live FROM cp_posts WHERE kind='products' AND slug=$1 AND live IS NOT NULL",[id]))[0]?.live
        },async entries=>{
          if(/^[a-f0-9]{64}$/.test(setupHash || '') && await db.limit(visitor(req,section,setupHash),90,60))await db.add(entries);
        });
      }
      const cookie = (req.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-cpteale=([a-f0-9]{64})(?:;|$)/)?.[1];
      if (admin && req.method === 'GET') {
        if (!cookie) return reply(401);
        const days = Number(url.searchParams.get('days') || 7);
        if (![7,14,30].includes(days)) return reply(400);
        const db = await getDb();
        if (!await db.valid(digest(cookie))) return reply(401);
        const titles=await db.q("SELECT slug AS id,coalesce(live,draft)->'title' AS title FROM cp_posts WHERE kind='products'");
        const [activity]=await db.q(`SELECT
          (SELECT count(*)::int FROM cp_people WHERE verifier IS NOT NULL) AS accounts,
          (SELECT count(*)::int FROM cp_requests WHERE NOT closed) AS tickets,
          (SELECT coalesce(jsonb_object_agg(currency,total),'{}'::jsonb) FROM
            (SELECT currency,sum(sale) AS total FROM cp_access WHERE sale IS NOT NULL GROUP BY currency) amounts) AS sales`);
        return reply(200,{days, titles, activity, time:new Date().toISOString(), rows:await db.read(days)});
      }
      if (section==='manage' && !cookie) return reply(401);
      if (req.method !== 'POST') return reply(405);
      if (req.headers.get('origin') !== url.origin ||
          (req.headers.has('sec-fetch-site') && req.headers.get('sec-fetch-site') !== 'same-origin')) return reply(403);
      if(section==='manage'){
        const db=await getDb();
        if(!await db.valid(digest(cookie)))return reply(401);
        const data=await parse(req,600000);
        if(!data)return reply(400);
        return reply(200,await manage(db,data,helpers));
      }
      const data = await parse(req);
      if (!data || typeof data !== 'object') return reply(400);
      if (admin && data.action === 'logout') {
        if (cookie) await (await getDb()).logout(digest(cookie));
        return reply(204,null,'');
      }
      if (!/^[a-f0-9]{64}$/.test(setupHash || '')) return reply(503);
      const fingerprint = visitor(req,section,setupHash);
      if (section==='account')return await account(await getDb(),req,data,helpers,fingerprint);
      if (!admin) {
        const entries = metrics(req,data);
        if (!entries.length) return reply(400);
        if (/bot\b|spider|crawler|headless/i.test(req.headers.get('user-agent') || '')) return reply(204);
        const db = await getDb();
        if (!await db.limit(fingerprint,90,60)) return reply(429);
        if((data.type==='page' && data.id==='product') || ['project','download'].includes(data.type) || (data.type==='email' && data.id!=='general')){
          const id=data.type==='page'?data.product:data.id;
          if(!slug(id)||!(await db.q("SELECT 1 FROM cp_posts WHERE kind='products' AND slug=$1 AND live IS NOT NULL",[id])).length)return reply(400);
        }
        await db.add(entries,data.type==='page'?createHmac('sha256',key).update(fingerprint+':'+(req.headers.get('user-agent')||'').slice(0,200)).digest('hex'):null);
        return reply(204);
      }
      const { action, password, code } = data;
      if (!['login','activate','recover'].includes(action) || typeof password !== 'string' ||
          password.length < 15 || password.length > 200) return reply(400);
      const db = await getDb();
      if (!await db.limit(fingerprint,8,900) || !await db.limit('login',60,900)) return reply(429);
      if(action==='recover'){
        await recover(db,data,helpers);
        return reply(204,null,'');
      }
      if (action === 'activate') {
        if (typeof code !== 'string' || !timingSafeEqual(Buffer.from(digest(code),'hex'),Buffer.from(setupHash,'hex'))) return reply(401);
        const salt = random();
        const verifier = (await derive(password,salt)).toString('hex');
        if (!await db.create(salt,verifier)) return reply(401);
      } else {
        const owner = await db.owner();
        if (!owner || !timingSafeEqual(await derive(password,owner.salt),Buffer.from(owner.verifier,'hex'))) {await db.log('refused');return reply(401);}
        await loginCheck(db,data,key);
      }
      const token = random();
      await db.start(digest(token));
      await db.log('login');
      return reply(204,null,token);
    } catch(err) {
      return reply(err.http || 503);
    }
  };
}
