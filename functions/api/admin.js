import '../../chapters.js';

const cookie='__Host-fdm';
const ttl=604800;
const valid=n=>Number.isSafeInteger(n)&&n>0;
const json=(data,status=200,extra={})=>Response.json(data,{status,headers:{
  'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extra
}});
const sessionCookie=value=>({'Set-Cookie':`${cookie}=${value}; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=${value?ttl:0}`});
async function hash(value){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
}
export async function onRequest({request,env}){
  const url=new URL(request.url);
  const post=request.method==='POST';
  if(url.hostname!=='carolaina-key-quest.pages.dev'||(!post&&request.method!=='GET'))return json({},403);
  if(post&&(request.headers.get('Origin')!==url.origin||request.headers.get('Content-Type')!=='application/json'))return json({},403);
  const stmt=(sql,...args)=>env.DB.prepare(sql).bind(...args);
  try{
    const data=post?await request.json():{};
    const token=(request.headers.get('Cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1);
    const key=token?await hash(token):'';
    const authenticated=key&&await stmt('SELECT 1 FROM admin_sessions WHERE token_hash=? AND expires>unixepoch()',key).first();
    if(!authenticated){
      if(post&&data.action==='start'){
        const secret=crypto.randomUUID()+crypto.randomUUID();
        return json({key:await hash(secret)},200,sessionCookie(secret));
      }
      return json({error:'Autentificare necesară.'},401);
    }
    if(!post){
      const params=url.searchParams;
      const ch=Number(params.get('chapter'))||0;
      const search=(params.get('q')||'').slice(0,40);
      const offset=Math.max(0,parseInt(params.get('offset'))||0);
      const filter=params.get('filter');
      const condition=filter==='reports'?'flags>0':filter==='hidden'?'hidden=1':filter==='pinned'?'pinned=1':'1';
      const [list,locked]=await env.DB.batch([
        stmt(`SELECT c.id,c.chapter,c.nickname,c.message,c.parent,c.created,c.official,c.hidden,c.pinned,
          (SELECT count(*) FROM reports WHERE comment=c.id) flags,
          (SELECT hidden FROM comments WHERE id=c.parent) parent_hidden
          FROM comments c WHERE message<>'' AND (?=0 OR chapter=?) AND instr(lower(nickname),lower(?))>0 AND ${condition}
          ORDER BY id DESC LIMIT 21 OFFSET ?`,ch,ch,search,offset),
        env.DB.prepare('SELECT chapter FROM locked_chapters')
      ]);
      return json({items:list.results.slice(0,20),more:list.results.length>20,locked:locked.results.map(x=>x.chapter)});
    }
    const {action,id,chapter}=data;
    if(action==='logout'){
      await stmt('DELETE FROM admin_sessions WHERE token_hash=? OR expires<=unixepoch()',key).run();
      return json({ok:true},200,sessionCookie(''));
    }
    if(action==='lock'||action==='unlock'||action==='publish'){
      if(!globalThis.fdmChapterIds.includes(chapter))return json({error:'Alege capitolul.'},400);
      if(action==='publish'){
        const text=typeof data.message==='string'?data.message.trim():'';
        if(!text||text.length>1000)return json({error:'Scrie între 1 și 1.000 de caractere.'},400);
        await stmt("INSERT INTO comments(chapter,nickname,message,author,official,spoiler) VALUES(?,'Grasa',?,'admin',1,?)",chapter,text,data.spoiler?1:0).run();
      }else await stmt(action==='lock'?'INSERT OR IGNORE INTO locked_chapters VALUES(?)':'DELETE FROM locked_chapters WHERE chapter=?',chapter).run();
    }else{
      const operations={
        hide:'UPDATE comments SET hidden=1,pinned=0 WHERE id=?',
        restore:"UPDATE comments SET hidden=0 WHERE id=? AND message<>''",
        pin:'UPDATE comments SET pinned=1 WHERE id=? AND parent IS NULL AND hidden=0',
        unpin:'UPDATE comments SET pinned=0 WHERE id=?',
        dismiss:'DELETE FROM reports WHERE comment=?'
      };
      if(!valid(id)||!Object.hasOwn(operations,action))return json({error:'Acțiune invalidă.'},400);
      await stmt(operations[action],id).run();
    }
    return json({ok:true});
  }catch{return json({error:'Operația nu a reușit. Reîncearcă.'},500)}
}
