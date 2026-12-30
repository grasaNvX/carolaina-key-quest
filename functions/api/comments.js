import '../../chapters.js';

const json = (data,status=200) => Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const fail = (error,status=400) => json({error},status);
const valid = n => Number.isSafeInteger(n) && n>0;
async function digest(value) {
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
}

export async function onRequest({request,env}) {
  try {
    const url=new URL(request.url);
    const q=url.searchParams;
    const chapter=Number(q.get('chapter'));
    if(!globalThis.fdmChapterIds.includes(chapter)) return fail('Capitol inexistent.',404);
    const token=request.headers.get('X-Visitor')||'';
    if(!/^[a-f0-9-]{36}$/.test(token)) return fail('Identificator invalid.');
    const actor=await digest('visitor:'+token);
    const stmt=(sql,...args)=>env.DB.prepare(sql).bind(...args);
    const visible='hidden=0 AND chapter=? AND (parent IS NULL OR parent IN (SELECT id FROM comments WHERE hidden=0 AND chapter=? AND parent IS NULL))';
    if(request.method==='GET'){
      const offset=Number(q.get('offset')||0),parent=Number(q.get('parent')||0);
      if(!valid(offset+1)||!valid(parent+1)) return fail('Pagină invalidă.');
      const order=parent?'id ASC':q.get('sort')==='top'?'pinned DESC,votes DESC,id DESC':'pinned DESC,id DESC';
      const list=stmt(`SELECT id,nickname,message,created,spoiler,official,pinned,author=? AS mine,
        (SELECT count(*) FROM likes WHERE comment=c.id) AS votes,
        EXISTS(SELECT 1 FROM likes WHERE comment=c.id AND actor=?) AS liked,
        EXISTS(SELECT 1 FROM reports WHERE comment=c.id AND actor=?) AS reported,
        (SELECT count(*) FROM comments WHERE parent=c.id AND hidden=0) AS replies
        FROM comments c WHERE ${visible} AND parent IS ? ORDER BY ${order} LIMIT 21 OFFSET ?`,
        actor,actor,actor,chapter,chapter,parent||null,offset);
      const [rows,count,lock]=await env.DB.batch([list,stmt('SELECT count(*) AS total FROM comments WHERE '+visible,chapter,chapter),stmt('SELECT chapter FROM locked_chapters WHERE chapter=?',chapter)]);
      return json({items:rows.results.slice(0,20),more:rows.results.length>20,total:count.results[0].total,locked:!!lock.results.length});
    }
    if(request.method!=='POST') return fail('Metodă invalidă.',405);
    if(request.headers.get('Origin')!==url.origin || !request.headers.get('Content-Type')?.startsWith('application/json')) return fail('Cerere refuzată.',403);
    if(Number(request.headers.get('Content-Length'))>36000) return fail('Cerere prea mare.',413);
    const data=await request.json().catch(()=>null);
    if(!data) return fail('Date invalide.');
    const {action,id,parent}=data;
    if(action==='delete'){
      if(!valid(id)) return fail('Comentariu invalid.');
      const deleted=await stmt("UPDATE comments SET hidden=1,message='',nickname='' WHERE chapter=? AND id=? AND author=? AND hidden=0",chapter,id,actor).run();
      return deleted.meta.changes?json({ok:true}):fail('Ștergere refuzată.',403);
    }
    const nickname=typeof data.nickname==='string'?data.nickname.trim():'';
    const message=typeof data.message==='string'?data.message.trim():'';
    if(action==='post'){
      const normalized=nickname.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');
      if(normalized==='grasa')return fail('Grasa este numele rezervat autorului. Alege alt pseudonim.',403);
      if(await stmt('SELECT 1 FROM locked_chapters WHERE chapter=?',chapter).first())return fail('Comentariile sunt în pauză.',403);
      if(nickname.length<2||nickname.length>24||!message||message.length>5000|| (parent!=null&&!valid(parent))) return fail('Verifică numele și mesajul.');
      if(/https?:|www\.|[\w-]+\.[a-z]{2,}\b|\x00/i.test(nickname+' '+message)) return fail('Linkurile nu sunt permise.');
    } else if(!['like','report'].includes(action)||!valid(id)) return fail('Acțiune invalidă.');
    if(!env.COMMENT_SALT||!env.TURNSTILE_SECRET) return fail('Configurare incompletă.',503);
    if(typeof data.challenge!=='string'||!data.challenge||data.challenge.length>2048) return fail('Verificare necesară.',403);
    const result=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{
      method:'POST',body:new URLSearchParams({secret:env.TURNSTILE_SECRET,response:data.challenge})
    }).then(r=>r.json());
    if(!result.success||result.hostname!==url.hostname||result.action!=='comments') return fail('Verificarea a expirat. Încearcă din nou.',403);
    const target=action==='post'?parent:id;
    if(target && !await stmt('SELECT id FROM comments WHERE '+visible+' AND id=?'+(action==='post'?' AND parent IS NULL':''),chapter,chapter,target).first()) return fail('Comentariul nu mai este disponibil.',404);
    // Keep only a temporary salted network identifier for posting limits.
    const network=await digest(env.COMMENT_SALT+':'+(request.headers.get('CF-Connecting-IP')||actor));
    if(action==='post'){
      const [,insert]=await env.DB.batch([
        stmt('DELETE FROM cooldown WHERE expires<=unixepoch() AND actor<>?',network),
        stmt(`INSERT INTO comments(chapter,parent,nickname,message,author,spoiler)
        SELECT ?,?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM cooldown WHERE actor=? AND expires>unixepoch())
        AND NOT EXISTS(SELECT 1 FROM comments WHERE chapter=? AND author=? AND message=? AND created>unixepoch()-300)`,
        chapter,parent??null,nickname,message,actor,data.spoiler?1:0,network,chapter,actor,message),
        stmt('INSERT OR IGNORE INTO cooldown(actor,expires) VALUES(?,unixepoch()+30)',network),
        stmt('UPDATE cooldown SET expires=unixepoch()+30 WHERE actor=? AND expires<=unixepoch()',network)
      ]);
      if(!insert.meta.changes)return fail('Așteaptă 30 de secunde între mesaje și evită duplicatele.',429);
      return json({ok:true},201);
    }
    if(action==='report') await stmt('INSERT OR IGNORE INTO reports VALUES(?,?)',id,actor).run();
    else if(data.liked) await stmt('INSERT OR IGNORE INTO likes VALUES(?,?)',id,actor).run();
    else await stmt('DELETE FROM likes WHERE comment=? AND actor=?',id,actor).run();
    if(action==='like'){
      const {votes}=await stmt('SELECT count(*) AS votes FROM likes WHERE comment=?',id).first();
      return json({ok:true,votes});
    }
    return json({ok:true});
  } catch { return fail('Comentariile sunt momentan indisponibile.',503); }
}
