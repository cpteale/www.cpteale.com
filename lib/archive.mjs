import {gzipSync,gunzipSync} from 'node:zlib';
import {seal,unseal} from './platform.mjs';

// Only durable data. Never restore login sessions, pending invitations or rate-limit tokens.
const columns={
  cp_owner:'id,salt,verifier',cp_security:'id,totp,recovery,laststep',
  cp_posts:'kind,slug,draft,live,rev,modified',
  cp_people:'handle,salt,verifier,created,recovery',
  cp_access:'handle,slug,url,licence,sale,currency,updated',
  cp_requests:'id,handle,slug,body,answer,closed,created',
  cp_count:'day,metric,label,n',cp_photos:'id,jpeg,created',
  cp_alias:'name,target,created'
};
export async function snapshot(db,write,key){
  if(!/^[a-f0-9]{64}$/.test(key||''))throw Error('Backup key missing');
  const created=new Date();
  const parts=Object.entries(columns).filter(([t])=>t!=='cp_photos').map(([table,fields])=>
    `'${table}',(SELECT coalesce(jsonb_agg(r),'[]'::jsonb) FROM (SELECT ${fields} FROM ${table}) r)`);
  const [{data,photos}]=await db.q(`SELECT jsonb_build_object(${parts.join(',')}) AS data, ARRAY(SELECT id FROM cp_photos ORDER BY id) AS photos`);
  data.cp_photos=[];
  for(let i=0;i<photos.length;i+=6){
    const group=await db.q('SELECT id,jpeg,created FROM cp_photos WHERE id=ANY($1::text[])',[photos.slice(i,i+6)]);
    data.cp_photos.push(...group);
  }
  if(data.cp_photos.length!==photos.length || data.cp_owner.length!==1)throw Error('Incomplete data');
  const zip=gzipSync(JSON.stringify({version:1,created,data}));
  const encrypted=Buffer.from(seal(zip.toString('base64'),key),'base64');
  if(encrypted.length>70000000)throw Error('Archive too large');
  await write('cpteale/day-'+created.getUTCDay()+'.bin',encrypted,{access:'private',contentType:'application/octet-stream',allowOverwrite:true,addRandomSuffix:false});
  await db.q('UPDATE cp_security SET backup=$1 WHERE id=1',[created.toISOString()]);
}
export function decodeArchive(bytes,key){
  const file=JSON.parse(gunzipSync(Buffer.from(unseal(bytes.toString('base64'),key),'base64')));
  // Archives written before custom addresses existed have no cp_alias list.
  if(file.data && !('cp_alias' in file.data))file.data.cp_alias=[];
  if(file.version!==1||!Object.keys(columns).every(t=>Array.isArray(file.data[t])))throw Error('Invalid backup');
  return file;
}
// Run only in a transaction against a NEW database initialized with createStore.
export async function restore(q,file){
  const [{used}]=await q('SELECT EXISTS(SELECT 1 FROM cp_owner UNION ALL SELECT 1 FROM cp_people UNION ALL SELECT 1 FROM cp_count UNION ALL SELECT 1 FROM cp_photos UNION ALL SELECT 1 FROM cp_posts WHERE rev>1) AS used');
  if(used)throw Error('Destination already in use');
  await q('DELETE FROM cp_posts');
  await q('DELETE FROM cp_security');
  for(const [table,fields] of Object.entries(columns)){
    for(let i=0;i<file.data[table].length;i+=6){
      await q(`INSERT INTO ${table}(${fields}) SELECT ${fields} FROM jsonb_populate_recordset(NULL::${table},$1::jsonb)`,[JSON.stringify(file.data[table].slice(i,i+6))]);
    }
  }
  await q("SELECT setval('cp_requests_id_seq',coalesce(max(id),0)+1,false) FROM cp_requests");
}
