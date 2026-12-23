import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { createStore } from './lib/store.mjs';
import { handler } from './lib/service.mjs';

const origin = 'https://www.cpteale.com';
const rnd = () => randomBytes(32).toString('hex');
test('private dashboard and anonymous aggregate counts against PostgreSQL', async t => {
  const pg = new PGlite();
  t.after(() => pg.close());
  const store = await createStore(async (sql, params) => (await pg.query(sql,params)).rows);
  const code = rnd(), password = rnd();
  const key = createHash('sha256').update(code).digest('hex');
  const call = (section, body, cookie='', from=origin, suffix='') =>
    handler(section,async()=>store,key)(new Request(origin+'/api/'+section+suffix, {
      headers:{'Content-Type':'application/json',origin:from,cookie,'x-vercel-ip-country':'SN'},
      method:body?'POST':'GET',body:body?JSON.stringify(body):undefined
    }));
  const login = { action:'login',password };
  const activate = { action:'activate',password,code };
  const read = (cookie, suffix) => call('admin',null,cookie,origin,suffix);
  assert.equal((await read()).status,401);
  assert.equal((await call('admin',activate,'','https://example.org')).status,403);
  assert.equal((await call('admin',{...activate,code:rnd()})).status,401);
  const result = await call('admin',activate);
  assert.equal(result.status,204);
  const first = result.headers.get('set-cookie');
  assert.match(first,/HttpOnly; Secure; SameSite=Strict/);
  assert.equal((await call('admin',activate)).status,401);
  assert.equal((await call('admin',{...login,password:rnd()})).status,401);
  const cookie = (await call('admin',login)).headers.get('set-cookie').split(';')[0];
  assert.equal((await read(first)).status,401);
  assert.equal((await read(cookie,'?days=999')).status,400);
  assert.equal((await call('measure',{type:'project',id:'other'})).status,400);
  assert.equal((await call('measure',{type:'page',id:'admin',lang:'en'})).status,400);
  for (const [type,id] of [['page','home'],['page','home'],['page','support'],['project','dakar'],['email','general']]) {
    assert.equal((await call('measure',{type,id,lang:'fr'})).status,204);
  }
  const response = await read(cookie,'?days=30');
  assert.equal(response.status,200);
  assert.match(response.headers.get('cache-control'),/no-store/);
  const {rows,days} = await response.json();
  assert.equal(days,30);
  assert.equal(rows.find(e=>e.label==='home').n,2);
  assert.equal(rows.find(e=>e.label==='SN').n,3);
  assert.equal(rows.find(e=>e.label==='dakar').n,1);
  assert.equal((await call('admin',{action:'logout'},cookie)).status,204);
  assert.equal((await read(cookie)).status,401);
  const next = (await call('admin',login)).headers.get('set-cookie');
  await pg.query("UPDATE cp_owner SET expires=now()-interval '1 hour'");
  assert.equal((await read(next)).status,401);
  for (let i=0;i<2;i++) await call('admin',{...login,password:rnd()});
  assert.equal((await call('admin',login)).status,429);
});
