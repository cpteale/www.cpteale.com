import { readFile } from 'node:fs/promises';
import { Pool } from '@neondatabase/serverless';
import { createStore } from '../lib/store.mjs';
import { decodeArchive,restore } from '../lib/archive.mjs';

// This utility refuses non-empty destinations. No connection to production by default.
async function main(){
  const file=decodeArchive(await readFile(process.argv[2]),process.env.CPTEALE_ARCHIVE_KEY?.trim());
  const destination=process.env.CPTEALE_NEW_DATABASE_URL;
  if(!destination){
    console.log('Archive vérifiée',file.created,file.data.cp_posts.length,'publications');
    return;
  }
  if(process.argv[3]!=='--restore-to-empty')throw Error('flag required');
  const pool=new Pool({connectionString:destination});
  const client=await pool.connect();
  const q=async (sql,params)=>(await client.query(sql,params)).rows;
  try{
    await q('BEGIN');
    const rows=await q("SELECT tablename FROM pg_catalog.pg_tables WHERE schemaname='public'");
    if(rows.length)throw Error('Expected an empty database');
    await createStore(q);
    await restore(q,file);
    await q('COMMIT');
    console.log('Copie restaurée',file.created);
  }catch(e){
    await q('ROLLBACK');
    throw e;
  }finally{client.release();await pool.end();}
}
main().catch(()=>{console.error('Restauration interrompue. Vérifier la clé, le fichier et la destination vide.');process.exitCode=1;});
