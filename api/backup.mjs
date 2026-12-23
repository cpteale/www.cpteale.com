import { timingSafeEqual } from 'node:crypto';
import { put } from '@vercel/blob';
import { database } from '../lib/store.mjs';
import { snapshot } from '../lib/archive.mjs';
export default {
  async fetch(req){
    const secret=process.env.CRON_SECRET?.trim();
    const bearer=Buffer.from(req.headers.get('authorization')||'');
    const expected=Buffer.from('Bearer '+secret);
    const respond=status=>new Response(null,{status,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex'}});
    if(req.method!=='GET'||!secret||bearer.length!==expected.length||!timingSafeEqual(bearer,expected))return respond(401);
    try{
      await snapshot(await database(),put,process.env.CPTEALE_ARCHIVE_KEY?.trim());
      return respond(204);
    }catch{return respond(503);}
  }
};
