import { createCipheriv, createDecipheriv, randomBytes, timingSafeEqual } from 'node:crypto';
import { TOTP } from 'otpauth';
import QRCode from 'qrcode';
import { bundledImages, check, field, slug, save, https, withLinks } from './catalog.mjs';
import { aliasName, reserved } from './redirect.mjs';

export function seal(value,key){
  const iv=randomBytes(12), cipher=createCipheriv('aes-256-gcm',Buffer.from(key,'hex'),iv);
  const data=Buffer.concat([cipher.update(value),cipher.final()]);
  return Buffer.concat([iv,cipher.getAuthTag(),data]).toString('base64');
}
export function unseal(value,key){
  const b=Buffer.from(value,'base64'),cipher=createDecipheriv('aes-256-gcm',Buffer.from(key,'hex'),b.subarray(0,12));
  cipher.setAuthTag(b.subarray(12,28));
  return Buffer.concat([cipher.update(b.subarray(28)),cipher.final()]).toString();
}
const otp = secret => new TOTP({issuer:'CPTEALE',label:'Administration',secret,period:30,digits:6});
const verify = (secret,code)=>{
  check(typeof code==='string' && /^\d{6}$/.test(code),401);
  const timestamp=Date.now();
  const delta=otp(secret).validate({token:code,timestamp,window:1});
  check(delta!==null,401);
  return Math.floor(timestamp/30000)+delta;
};
export async function loginCheck(db,data,key){
  const [row]=await db.q('SELECT totp FROM cp_security WHERE id=1');
  if(!row.totp)return;
  check(data.otp,428);
  const step=verify(unseal(row.totp,key),data.otp);
  check((await db.q('UPDATE cp_security SET laststep=$1 WHERE id=1 AND totp=$2 AND (laststep IS NULL OR laststep<$1) RETURNING id',[step,row.totp])).length,401);
}
export async function recover(db,data,{digest,derive,random}){
  check(typeof data.code==='string' && data.code.length>=32,401);
  const salt=random(),verifier=(await derive(data.password,salt)).toString('hex');
  const result=await db.q(`WITH valid AS (UPDATE cp_security SET recovery=NULL,totp=NULL,laststep=NULL,pending=NULL WHERE id=1 AND recovery ? $1 RETURNING id)
    UPDATE cp_owner SET salt=$2, verifier=$3,session_hash=NULL,expires=NULL WHERE id IN (SELECT id FROM valid) RETURNING id`,
    [digest(data.code),salt,verifier]);
  check(result.length,401);
  await db.log('recovered');
}
const handleOk=name=>check(typeof name==='string' && /^[a-z0-9][a-z0-9-]{2,35}$/.test(name));
const getSecurity=async db=>(await db.q('SELECT totp IS NOT NULL AS mfa, recovery IS NOT NULL AS codes,backup FROM cp_security WHERE id=1'))[0];
async function setCodes(db,{digest,random},step){
  const codes=Array.from({length:6},()=>random().slice(0,32));
  const hashes=JSON.stringify(codes.map(digest));
  if(step){
    const done=await db.q(`UPDATE cp_security SET totp=pending, pending=NULL,laststep=$1,recovery=$2::jsonb
      WHERE id=1 AND pending=$3 AND deadline>now() AND totp IS NULL RETURNING id`,[step.value,hashes,step.pending]);
    check(done.length,409);
  }else await db.q('UPDATE cp_security SET recovery=$1::jsonb WHERE id=1',[hashes]);
  await db.log(step?'mfa':'codes');
  return {codes};
}
export async function manage(db,d,h){
  const {q}=db;
  const {action,handle}=d;
  if(action==='list'){
    const posts=await q('SELECT kind,slug,draft,live IS NOT NULL AS visible,live IS DISTINCT FROM draft AS changed,rev FROM cp_posts ORDER BY modified DESC,slug');
    const photos=await q('SELECT id FROM cp_photos ORDER BY created DESC LIMIT 100');
    return {posts:posts.map(p=>p.kind==='products'?{...p,draft:withLinks(p.draft)}:p),photos,bundledImages};
  }
  if(action==='save')return save(q,d);
  if(action==='aliases')return {aliases:await q('SELECT name,target FROM cp_alias ORDER BY name'),reserved};
  if(action==='alias'){
    check(aliasName(d.name));
    // Inside the site, a custom address leads to a product page or follows the first link of a product.
    const product=typeof d.target==='string' && d.target.match(/^\/(?:products|go)\/([a-z0-9-]+)$/)?.[1];
    const target=product?d.target:https(d.target);
    check(target);
    if(product)check(slug(product) && (await q("SELECT 1 FROM cp_posts WHERE kind='products' AND slug=$1",[product])).length);
    const rows=await q(`INSERT INTO cp_alias(name,target) VALUES ($1,$2)
      ON CONFLICT (name) DO ${d.replace===true?'UPDATE SET target=excluded.target':'NOTHING'} RETURNING name`,[d.name,target]);
    check(rows.length,409);
    return {};
  }
  if(action==='unalias'){
    check(slug(d.name));
    check((await q('DELETE FROM cp_alias WHERE name=$1 RETURNING name',[d.name])).length,404);
    return {};
  }
  if(action==='upload'){
    check((await q('SELECT count(*)::int AS n FROM cp_photos'))[0].n<100,413);
    const jpeg=field(d.jpeg,540000,true);
    check(/^\/9j\/[A-Za-z0-9+/=]+$/.test(jpeg));
    check(Buffer.from(jpeg,'base64').subarray(-2).toString('hex')==='ffd9');
    const id='photo-'+h.random().slice(0,32);
    await q('INSERT INTO cp_photos(id,jpeg) VALUES ($1,$2)',[id,jpeg]);
    return {id};
  }
  if(action==='security'){
    return {state:await getSecurity(db),log:await q('SELECT event,created FROM cp_log ORDER BY id DESC LIMIT 12')};
  }
  if(['mfaBegin','mfaConfirm','codes'].includes(action)){
    check(await db.limit('security',10,900),429);
    const owner=await db.owner();
    const password=fieldPassword(d.password);
    check(timingSafeEqual(await h.derive(password,owner.salt),Buffer.from(owner.verifier,'hex')),401);
    if(action==='codes'){
      await loginCheck(db,d,h.key);
      return setCodes(db,h);
    }
    check(!(await getSecurity(db)).mfa,409);
    if(action==='mfaBegin'){
      const token=otp();
      await q("UPDATE cp_security SET pending=$1,deadline=now()+interval '10 minutes' WHERE id=1 AND totp IS NULL",[seal(token.secret.base32,h.key)]);
      return {qr:await QRCode.toDataURL(token.toString(),{width:256})};
    }
    const [row]=await q('SELECT pending FROM cp_security WHERE id=1 AND deadline>now()');
    check(row?.pending,409);
    return setCodes(db,h,{pending:row.pending,value:verify(unseal(row.pending,h.key),d.otp)});
  }
  if(action==='clients'){
    const people=await q('SELECT handle,verifier IS NOT NULL AS active, until_date FROM cp_people ORDER BY handle');
    const grants=await q('SELECT handle,slug,sale,currency,updated FROM cp_access ORDER BY updated DESC');
    const tickets=await q('SELECT * FROM cp_requests ORDER BY closed,created DESC LIMIT 150');
    return {people,grants,tickets};
  }
  if(action==='answer'){
    check(Number.isInteger(d.id));
    const rows=await q('UPDATE cp_requests SET answer=$1,closed=$2 WHERE id=$3 RETURNING id',[field(d.answer,3000,true),!!d.closed,d.id]);
    check(rows.length,404);
    return {};
  }
  handleOk(handle);
  if(action==='invite'){
    const code=h.random();
    let results;
    if(d.replace===true){
      results=await q("UPDATE cp_people SET invite=$2,until_date=now()+interval '48 hours',salt=NULL,verifier=NULL,session_hash=NULL,expires=NULL,recovery=NULL WHERE handle=$1 RETURNING handle",[handle,h.digest(code)]);
    }else{
      results=await q("INSERT INTO cp_people(handle,invite,until_date) VALUES($1,$2,now()+interval '48 hours') ON CONFLICT DO NOTHING RETURNING handle",[handle,h.digest(code)]);
    }
    check(results.length,409);
    return {code};
  }
  check(slug(d.slug));
  if(action==='grant'){
    const url=https(d.url),licence=field(d.licence,350);
    const sale=d.sale==null?null:Number(d.sale);
    check(sale==null || (Number.isSafeInteger(sale)&&sale>=0&&sale<1000000000));
    check(['EUR','CAD','USD','XOF'].includes(d.currency));
    check((await q("SELECT 1 FROM cp_posts WHERE kind='products' AND slug=$1 AND live IS NOT NULL",[d.slug])).length);
    await q(`INSERT INTO cp_access(handle,slug,url,licence,sale,currency) VALUES ($1,$2,$3,$4,$5,$6)
      ON CONFLICT (handle,slug) DO UPDATE SET url=excluded.url,licence=excluded.licence,sale=excluded.sale,currency=excluded.currency,updated=now()`,
      [handle,d.slug,url?seal(url,h.key):'',licence?seal(licence,h.key):'',sale,d.currency]);
    return {};
  }
  if(action==='revoke'){
    await q('DELETE FROM cp_access WHERE handle=$1 AND slug=$2',[handle,d.slug]);
    return {};
  }
  check(false);
}
function fieldPassword(password){
  check(typeof password==='string' && password.length>=15 && password.length<=200);
  return password;
}
export async function account(db,req,d,h,fingerprint){
  const {q}=db;
  const name='__Host-cpclient';
  const reply=(status,body,token)=>h.reply(status,body,token,name);
  const {action,handle}=d;
  if(['activate','login','register','recover'].includes(action)){
    handleOk(handle);
    check(await db.limit(fingerprint,10,900),429);
    const password=fieldPassword(d.password);
    const token=h.random(),secret=h.digest(token);
    if(action!=='login'){
      if(action==='register'){
        check(!['admin','administrator','administrateur','support','cpteale','general'].includes(handle),409);
        check(await db.limit('register:'+fingerprint,5,3600),429);
        check(await db.limit('signup',60,600),429);
      }
      const recovery=h.random(),saved=h.digest(recovery);
      const salt=h.random(), verifier=(await h.derive(password,salt)).toString('hex');
      if(action==='register'){
        const result=await q(`INSERT INTO cp_people(handle,salt,verifier,session_hash,expires,recovery)
          VALUES ($1,$2,$3,$4,now()+interval '8 hours',$5) ON CONFLICT DO NOTHING RETURNING handle`,[handle,salt,verifier,secret,saved]);
        check(result.length,409);
      }else{
        const hash=h.digest(field(d.code,80,true));
        const rule=action==='recover'?'recovery=$2 AND verifier IS NOT NULL':'invite=$2 AND until_date>now() AND verifier IS NULL';
        const result=await q(`UPDATE cp_people SET salt=$3,verifier=$4,invite=NULL,until_date=NULL,session_hash=$5,expires=now()+interval '8 hours',recovery=$6
          WHERE handle=$1 AND ${rule} RETURNING handle`,[handle,hash,salt,verifier,secret,saved]);
        check(result.length,401);
      }
      return reply(200,{recovery},token);
    }else{
      const [row]=await q('SELECT salt, verifier FROM cp_people WHERE handle=$1',[handle]);
      const derived=await h.derive(password,row?.salt||h.random());
      check(row?.verifier && timingSafeEqual(derived,Buffer.from(row.verifier,'hex')),401);
      check((await q("UPDATE cp_people SET session_hash=$1,expires=now()+interval '8 hours' WHERE handle=$2 AND verifier=$3 RETURNING handle",[secret,handle,row.verifier])).length,401);
    }
    return reply(204,null,token);
  }
  const token=(req.headers.get('cookie')||'').match(/(?:^|;\s*)__Host-cpclient=([a-f0-9]{64})(?:;|$)/)?.[1];
  check(token,401);
  const session=h.digest(token);
  const [person]=await q('SELECT handle FROM cp_people WHERE session_hash=$1 AND expires>now()',[session]);
  if(action==='logout'){
    await q('UPDATE cp_people SET session_hash=NULL,expires=NULL WHERE session_hash=$1',[session]);
    return reply(204,null,'');
  }
  check(person,401);
  const who=person.handle;
  if(action==='me'){
    const items=await q(`SELECT a.slug,a.licence,a.url<>'' AS download,p.live AS product FROM cp_access a JOIN cp_posts p ON p.slug=a.slug AND p.kind='products' WHERE a.handle=$1 AND p.live IS NOT NULL ORDER BY a.updated DESC`,[who]);
    const tickets=await q('SELECT id,slug,body,answer,closed,created FROM cp_requests WHERE handle=$1 ORDER BY created DESC',[who]);
    return reply(200,{handle:who,items:items.map(i=>({...i,licence:i.licence?unseal(i.licence,h.key):''})),tickets});
  }
  check(slug(d.slug));
  if(action==='support'){
    check(await db.limit('ticket:'+who,10,3600)&&await db.limit('messages:'+fingerprint,20,3600),429);
    if(d.slug!=='general')check((await q("SELECT 1 FROM cp_access WHERE handle=$1 AND slug=$2",[who,d.slug])).length,403);
    await q('INSERT INTO cp_requests(handle,slug,body) VALUES ($1,$2,$3)',[who,d.slug,field(d.body,2500,true)]);
    return reply(204);
  }
  const [grant]=await q("SELECT a.url FROM cp_access a JOIN cp_posts p ON p.slug=a.slug AND p.kind='products' WHERE a.handle=$1 AND a.slug=$2 AND p.live IS NOT NULL",[who,d.slug]);
  check(grant,403);
  if(action==='download'){
    check(grant.url,404);
    await db.add([{m:'delivery',v:d.slug}]);
    return reply(200,{url:unseal(grant.url,h.key)});
  }
  check(false);
}
