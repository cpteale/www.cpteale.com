import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { createStore } from './lib/store.mjs';
import { handler } from './lib/service.mjs';
import { snapshot, decodeArchive, restore } from './lib/archive.mjs';
import { unseal } from './lib/platform.mjs';
import { TOTP } from 'otpauth';
import backup from './api/backup.mjs';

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
  assert.equal(rows.find(e=>e.metric==='unique').n,1);
  assert.equal((await backup.fetch(new Request(origin+'/api/backup'))).status,401);
  const admin=(action,extra={})=>call('manage',{action,...extra},cookie);
  const catalog=async()=>await (await call('catalog')).json();
  assert.equal((await call('manage',{action:'list'})).status,401);
  const items=await catalog();
  assert.equal(items.products.length,6);
  assert.equal(items.news.length,2);
  // Refreshing the dashboard returns only titles. The editors still need every image.
  for (const period of [7,14,30]){
    const report=await (await read(cookie,'?days='+period)).json();
    assert.equal(report.titles.length,items.products.length);
    const library=await (await admin('list')).json();
    assert.ok(library.bundledImages.includes('vol-dakar'));
    const options=new Set([...library.bundledImages,...library.photos.map(p=>p.id)]);
    for(const {draft} of library.posts){
      assert.ok(options.has(draft.cover));
      for(const [file] of draft.images||[])assert.ok(options.has(file));
    }
  }
  for(const [kind,original] of [['products',items.products[0]],['news',items.news[0]]]){
    const item={...original,id:'test-post',title:['Essai','Test']};
    const save=(mode,rev)=>admin('save',{item,kind,mode,rev});
    const find=async()=>(await catalog())[kind].find(i=>i.id===item.id);
    assert.equal((await save('draft',0)).status,200);
    assert.equal(await find(),undefined);
    assert.equal((await save('publish',1)).status,200);
    assert.deepEqual((await find()).title,item.title);
    item.title[0]='Brouillon';
    assert.equal((await save('draft',2)).status,200);
    assert.equal((await find()).title[0],'Essai');
    assert.equal((await save('publish',2)).status,409);
    assert.equal((await save('hide',3)).status,200);
    assert.equal(await find(),undefined);
  }
  const jpeg=Buffer.from([255,216,255,224,255,217]).toString('base64');
  const photo=await (await admin('upload',{jpeg})).json();
  assert.ok((await (await admin('list')).json()).photos.some(p=>p.id===photo.id));
  assert.equal((await call('catalog',null,'',origin,'?image='+photo.id)).status,200);
  const handle='pilote',slug='dakar';
  const invitation=await (await admin('invite',{handle})).json();
  const enroll={...activate,handle,code:invitation.code};
  const client=(await call('account',enroll)).headers.get('set-cookie').split(';')[0];
  assert.equal((await call('account',enroll)).status,401);
  assert.equal((await read(client)).status,401);
  const customer=(action,extra={})=>call('account',{action,slug,...extra},client);
  const registration={handle:'new-pilot',password:rnd(),action:'register'};
  const signup=await call('account',registration);
  assert.equal(signup.status,200);
  const signupToken=signup.headers.get('set-cookie').split(';')[0];
  assert.equal((await call('account',registration)).status,409);
  assert.equal((await call('account',{action:'me'},signupToken)).status,200);
  assert.equal((await call('manage',{action:'list'},signupToken)).status,401);
  const resetRequest={action:'recover',handle:registration.handle,password:rnd(),code:(await signup.json()).recovery};
  const resetAccount=await call('account',resetRequest);
  assert.equal(resetAccount.status,200);
  assert.equal((await call('account',resetRequest)).status,401);
  assert.equal((await call('account',{action:'me'},signupToken)).status,401);
  const registered=resetAccount.headers.get('set-cookie').split(';')[0];
  assert.equal((await customer('download')).status,403);
  const grant={handle,slug,url:'https://example.com/dakar',licence:rnd(),currency:'EUR',sale:1100};
  assert.equal((await admin('grant',{...grant,url:'http://example.org'})).status,400);
  assert.equal((await admin('grant',grant)).status,200);
  assert.deepEqual((await (await read(cookie)).json()).activity,{accounts:2,tickets:0,sales:{EUR:1100}});
  assert.equal((await call('account',{action:'download',slug},registered)).status,403);
  assert.equal((await (await call('account',{action:'me'},registered)).json()).items.length,0);
  assert.equal((await (await customer('me')).json()).items[0].licence,grant.licence);
  assert.equal((await (await customer('download')).json()).url,grant.url);
  assert.equal((await customer('support',{body:'Test'})).status,204);
  const {tickets}=await (await admin('clients')).json();
  assert.equal((await admin('answer',{id:tickets[0].id,answer:'OK',closed:true})).status,200);
  assert.equal((await (await customer('me')).json()).tickets[0].answer,'OK');
  assert.equal((await call('account',{action:'support',slug:'general',body:'Hello'},registered)).status,204);
  assert.equal((await (await call('account',{action:'me'},registered)).json()).tickets.length,1);
  assert.ok(!JSON.stringify(await catalog()).includes(grant.licence));
  const archiveKey=rnd();
  let bytes;
  await snapshot(store,async (name,buffer,mode)=>{assert.equal(mode.access,'private');bytes=buffer;},archiveKey);
  const file=decodeArchive(bytes,archiveKey);
  assert.equal(file.data.cp_photos[0].jpeg,jpeg);
  assert.equal(file.data.cp_owner[0].session_hash,undefined);
  assert.equal(file.data.cp_people[0].session_hash,undefined);
  await assert.rejects(restore(store.q,file));
  const replica=new PGlite();
  try{
    const target=await createStore(async(sql,p)=>(await replica.query(sql,p)).rows);
    await restore(target.q,file);
    assert.equal((await target.q('SELECT answer FROM cp_requests WHERE handle=$1',[handle]))[0].answer,'OK');
    assert.equal((await target.q('SELECT count(*)::int AS n FROM cp_posts'))[0].n,10);
    assert.equal(unseal((await target.q('SELECT licence FROM cp_access'))[0].licence,process.env.CPTEALE_VAULT||key),grant.licence);
  }finally{await replica.close();}
  assert.equal((await admin('revoke',{handle,slug})).status,200);
  assert.equal((await customer('download')).status,403);
  assert.equal((await call('admin',{action:'logout'},cookie)).status,204);
  assert.equal((await read(cookie)).status,401);
  const next = (await call('admin',login)).headers.get('set-cookie');
  await pg.query("UPDATE cp_owner SET expires=now()-interval '1 hour'");
  assert.equal((await read(next)).status,401);
  for (let i=0;i<2;i++) await call('admin',{...login,password:rnd()});
  assert.equal((await call('admin',login)).status,429);
  await pg.query('DELETE FROM cp_bucket');
  const last=(await call('admin',login)).headers.get('set-cookie').split(';')[0];
  const start=await call('manage',{action:'mfaBegin',password},last);
  assert.equal(start.status,200);
  const [{pending}]=await store.q('SELECT pending FROM cp_security');
  const otp=new TOTP({secret:unseal(pending,process.env.CPTEALE_VAULT||key)}).generate();
  const result2=await call('manage',{action:'mfaConfirm',password,otp},last);
  assert.equal(result2.status,200);
  const {codes}=await result2.json();
  assert.equal((await call('admin',login)).status,428);
  assert.equal((await call('admin',{...login,otp})).status,401);
  await pg.query('UPDATE cp_security SET laststep=NULL');
  assert.equal((await call('admin',{...login,otp})).status,204);
  const recovery={action:'recover',password:rnd(),code:codes[0]};
  assert.equal((await call('admin',recovery)).status,204);
  assert.equal((await call('admin',recovery)).status,401);
  assert.equal((await call('admin',{...login,password:recovery.password})).status,204);
});
