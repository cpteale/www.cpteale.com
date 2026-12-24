import { neon } from '@neondatabase/serverless';
import { migrate } from './catalog.mjs';

let ready;
export async function database() {
  if (!ready) {
    const url = process.env.CPTEALE_DATABASE_URL || process.env.DATABASE_URL;
    if (!url) throw Error('Storage not configured');
    const client = neon(url);
    ready = createStore((query, params) => client.query(query, params)).catch(err => {
      ready = undefined;
      throw err;
    });
  }
  return ready;
}

export async function createStore(query) {
  const [{ready}] = await query("SELECT to_regclass('public.cp_unique') IS NOT NULL AND to_regclass('public.cp_alias') IS NOT NULL AND EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='cp_people' AND table_schema='public' AND column_name='recovery') AS ready");
  if(!ready){
    await query("CREATE TABLE IF NOT EXISTS cp_owner (id int PRIMARY KEY CHECK (id=1), salt text NOT NULL, verifier text NOT NULL, session_hash text, expires timestamptz)");
    await query("CREATE TABLE IF NOT EXISTS cp_bucket (key text PRIMARY KEY, n integer NOT NULL, expires timestamptz NOT NULL)");
    await query("CREATE TABLE IF NOT EXISTS cp_count (day date NOT NULL, metric text NOT NULL, label text NOT NULL, n integer NOT NULL, PRIMARY KEY (day,metric,label))");
    await migrate(query);
  }
  async function clean() {
    await query(`WITH u AS (DELETE FROM cp_unique WHERE day < (now() AT TIME ZONE 'UTC')::date),
      l AS (DELETE FROM cp_log WHERE created < now()-interval '30 days'),
      b AS (DELETE FROM cp_bucket WHERE expires < now()),
      a AS (DELETE FROM cp_count WHERE day < (now() AT TIME ZONE 'UTC')::date - 29),
      p AS (UPDATE cp_people SET session_hash=NULL,expires=NULL WHERE expires<now()),
      i AS (UPDATE cp_people SET invite=NULL,until_date=NULL WHERE until_date<now()),
      s AS (UPDATE cp_security SET pending=NULL,deadline=NULL WHERE deadline<now())
      UPDATE cp_owner SET session_hash=NULL, expires=NULL WHERE expires < now()`);
  }
  await clean();
  let nextCleanup = Date.now() + 3600000;
  return {
    q:query,
    async log(event) {await query('INSERT INTO cp_log(event) VALUES ($1)',[event]);},
    async limit(key, max, seconds) {
      if (Date.now() >= nextCleanup) {
        nextCleanup = Date.now() + 3600000;
        await clean();
      }
      const rows = await query("INSERT INTO cp_bucket AS b VALUES ($1,1,now()+make_interval(secs=>$2)) ON CONFLICT (key) DO UPDATE SET n=CASE WHEN b.expires<=now() THEN 1 ELSE b.n+1 END, expires=CASE WHEN b.expires<=now() THEN excluded.expires ELSE b.expires END WHERE b.n < $3 OR b.expires<=now() RETURNING n", [key, seconds, max]);
      return rows.length === 1;
    },
    async create(salt, verifier) {
      const rows = await query("INSERT INTO cp_owner (id,salt,verifier) VALUES (1,$1,$2) ON CONFLICT DO NOTHING RETURNING id", [salt, verifier]);
      return rows.length === 1;
    },
    async owner() {
      return (await query('SELECT salt,verifier FROM cp_owner WHERE id=1'))[0];
    },
    async start(hash) {
      await query("UPDATE cp_owner SET session_hash=$1, expires=now()+interval '8 hours' WHERE id=1", [hash]);
    },
    async valid(hash) {
      return (await query("SELECT id FROM cp_owner WHERE session_hash=$1 AND expires>now()", [hash])).length === 1;
    },
    async logout(hash) {
      await query("UPDATE cp_owner SET session_hash=NULL,expires=NULL WHERE session_hash=$1", [hash]);
    },
    async add(entries,tag) {
      if(tag) await query("WITH fresh AS (INSERT INTO cp_unique VALUES ((now() AT TIME ZONE 'UTC')::date,$1) ON CONFLICT DO NOTHING RETURNING day) INSERT INTO cp_count SELECT day,'unique','daily',1 FROM fresh ON CONFLICT (day,metric,label) DO UPDATE SET n=cp_count.n+1", [tag]);
      await query("INSERT INTO cp_count AS c SELECT (now() AT TIME ZONE 'UTC')::date, m, v, 1 FROM jsonb_to_recordset($1::jsonb) AS rows(m text,v text) ON CONFLICT (day,metric,label) DO UPDATE SET n=c.n+1", [JSON.stringify(entries)]);
    },
    async read(days) {
      return query("SELECT day::text,metric,label,n FROM cp_count WHERE day >= (now() AT TIME ZONE 'UTC')::date - ($1::int - 1) ORDER BY day", [days]);
    }
  };
}
