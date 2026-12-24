import initial from '../content.js';
export const slug = value => typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length<=64;
export function check(ok,status=400) {
  if (!ok) throw Object.assign(new Error('Invalid operation'),{http:status});
}
export function field(x,max=120,required=false) {
  check(x==null||typeof x==='string');
  const value = (x||'').trim();
  check(value.length<=max && (!required||value));
  return value;
}
export function https(x) {
  if(!x) return '';
  const value=field(x,1000,true);
  check(/^https:\/\//i.test(value) && URL.canParse(value));
  const url=new URL(value);
  check(url.protocol==='https:' && !url.username && !url.password);
  return url.href;
}
export const linkTypes = Object.freeze(['website','buy','download','source','video','docs']);
// Products saved before typed links hold one action and one URL. The browser then sent French visitors of FSim Replay to its /fr/ page.
export function linksOf(doc) {
  if(Array.isArray(doc.links)) return doc.links;
  if(!doc.url || !linkTypes.includes(doc.action)) return [];
  return [{type:doc.action,url:[doc.url==='https://fsimreplay.com/'?doc.url+'fr/':doc.url,doc.url]}];
}
export const withLinks = doc => ({...doc,links:linksOf(doc)});
const media = new Set(['vol-dakar','dakar','cockpit','replay',...initial.products.flatMap(p=>[p.cover,...p.images.map(i=>i[0])])]);
export const bundledImages = Object.freeze([...media]);
const validImage=id=>media.has(id)||/^photo-[a-f0-9]{32}$/.test(id);
export function clean(kind,raw) {
  check(['products','news'].includes(kind) && raw && slug(raw.id));
  function pair(name,n,required=false) {
    const a=raw[name]||[];
    check(Array.isArray(a));
    const values=[field(a[0],n,required),field(a[1],n,required)];
    check(Boolean(values[0])===Boolean(values[1]));
    return values;
  }
  const item={id:raw.id,title:pair('title',100,true),summary:pair('summary',300,true),cover:field(raw.cover,70,true),date:field(raw.date,10,kind==='news')};
  check(validImage(item.cover));
  if(item.date) check(/^\d{4}-\d\d-\d\d$/.test(item.date)&& Number.isFinite(Date.parse(item.date)) && new Date(item.date).toISOString().slice(0,10)===item.date);
  if(kind==='news'){
    check(!raw.product||slug(raw.product));
    return {...item,body:pair('body',12000,true),product:raw.product||''};
  }
  const {category,status,images}=raw;
  check(['app','scenery','livery'].includes(category) && ['available','beta','soon','development'].includes(status));
  check(raw.links==null||Array.isArray(raw.links));
  // One link per type: the type is part of the short address /go/<product>/<type>.
  const links=linksOf(raw).map(link=>{
    check(link && linkTypes.includes(link.type) && Array.isArray(link.url));
    const fr=https(link.url[0]);
    check(fr);
    return {type:link.type,url:[fr,https(link.url[1])||fr]};
  });
  check(new Set(links.map(link=>link.type)).size===links.length);
  check(Array.isArray(images) && images.length>0 && images.length<=20);
  const gallery=images.map(i=>{
    check(Array.isArray(i) && typeof i[0]==='string' && validImage(i[0]));
    return [i[0],field(i[1],180,true),field(i[2],180,true)];
  });
  const video=raw.video==='/assets/video/map-fr.mp4'?raw.video:https(raw.video);
  return {...item,category,status,images:gallery,description:pair('description',5000,true),
    requirements:pair('requirements',1500),guide:pair('guide',3500),changes:pair('changes',3500),
    compat:field(raw.compat),size:field(raw.size,30),version:field(raw.version,40),
    links,video,compare:raw.compare===true||(raw.compare==null&&item.id==='dakar')};
}
export async function migrate(q) {
  await q(`CREATE TABLE IF NOT EXISTS cp_posts (
    kind text,slug text, draft jsonb NOT NULL,live jsonb,rev int NOT NULL DEFAULT 1,
    modified timestamptz DEFAULT now(),PRIMARY KEY (kind,slug))`);
  const seeds = Object.entries(initial).flatMap(([kind,items])=>items.map(item=>({kind,slug:item.id,doc:clean(kind,item)})));
  await q(`INSERT INTO cp_posts(kind,slug,draft,live)
    SELECT kind,slug,doc,doc FROM jsonb_to_recordset($1::jsonb) AS s(kind text,slug text,doc jsonb)
    ON CONFLICT DO NOTHING`,[JSON.stringify(seeds)]);
  await q('CREATE TABLE IF NOT EXISTS cp_photos(id text PRIMARY KEY, jpeg text NOT NULL, created timestamptz DEFAULT now())');
  await q('CREATE TABLE IF NOT EXISTS cp_people (handle text PRIMARY KEY, invite text, until_date timestamptz, salt text, verifier text, session_hash text, expires timestamptz, created timestamptz DEFAULT now())');
  await q('ALTER TABLE cp_people ADD COLUMN IF NOT EXISTS recovery text');
  await q('CREATE TABLE IF NOT EXISTS cp_access (handle text REFERENCES cp_people, slug text, url text, licence text, sale int, currency text, updated timestamptz DEFAULT now(), PRIMARY KEY(handle,slug))');
  await q("CREATE TABLE IF NOT EXISTS cp_requests (id serial PRIMARY KEY, handle text REFERENCES cp_people, slug text, body text, answer text, closed boolean DEFAULT false, created timestamptz DEFAULT now())");
  await q("CREATE TABLE IF NOT EXISTS cp_security (id int PRIMARY KEY, totp text, pending text, deadline timestamptz, laststep bigint, recovery jsonb, backup timestamptz)");
  await q("INSERT INTO cp_security(id) VALUES(1) ON CONFLICT DO NOTHING");
  await q('CREATE TABLE IF NOT EXISTS cp_log (id serial PRIMARY KEY, event text, created timestamptz DEFAULT now())');
  await q('CREATE TABLE IF NOT EXISTS cp_unique (day date, tag text, PRIMARY KEY(day,tag))');
  await q('CREATE TABLE IF NOT EXISTS cp_alias (name text PRIMARY KEY, target text NOT NULL, created timestamptz DEFAULT now())');
}
export async function publicData(q){
  const rows=await q('SELECT kind,live FROM cp_posts WHERE live IS NOT NULL ORDER BY modified,slug');
  const products=rows.filter(r=>r.kind==='products').map(r=>withLinks(r.live));
  const weight=p=>initial.products.findIndex(i=>i.id===p.id);
  products.sort((a,b)=>(weight(a)+1||100)-(weight(b)+1||100));
  const news=rows.filter(r=>r.kind==='news').map(r=>r.live).sort((a,b)=>b.date.localeCompare(a.date));
  return {products,news};
}
export async function save(q,data){
  const {kind,rev,mode}=data;
  check(['draft','publish','hide'].includes(mode) && Number.isInteger(rev) && rev>=0);
  const item=clean(kind,data.item);
  if(kind==='products'&&rev){
    const [row]=await q('SELECT draft,live FROM cp_posts WHERE kind=$1 AND slug=$2 AND rev=$3',[kind,item.id,rev]);
    check(row,409);
    const prev=row.live||row.draft;
    item.history=prev.history||[];
    if(prev.version&&prev.version!==item.version && (mode==='publish'||mode==='hide') && row.live){
      item.history=[{version:prev.version,date:prev.date,changes:prev.changes},...item.history].slice(0,20);
    }
  }
  const payload=JSON.stringify(item);
  const rows=rev===0
    ? await q(`INSERT INTO cp_posts (kind,slug,draft,live) VALUES ($1,$2,$3::jsonb,CASE WHEN $4 THEN $3::jsonb END)
          ON CONFLICT DO NOTHING RETURNING rev`,[kind,item.id,payload,mode==='publish'])
    : await q(`UPDATE cp_posts SET draft=$3::jsonb,live=CASE WHEN $4='publish' THEN $3::jsonb WHEN $4='hide' THEN NULL ELSE live END,rev=rev+1,modified=now()
          WHERE kind=$1 AND slug=$2 AND rev=$5 RETURNING rev`,[kind,item.id,payload,mode,rev]);
  check(rows.length,409);
  return rows[0];
}
