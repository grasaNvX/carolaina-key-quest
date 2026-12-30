'use strict';
const el=id=>document.getElementById(id);
let offset=0,locked=[],busy=false;
const chapter=()=>Number(el('chapter').value);
for(const c of chapters)el('chapter').add(new Option(c.id+' · '+c.title,c.id));
function gate(show){
  el('desk').hidden=el('logout').hidden=show;
  el('login').hidden=!show;
  if(show){
    el('list').replaceChildren();
    el('message').value='';
    el('steps').hidden=true;
    el('start').hidden=false;
    el('sql').value='';
  }
}
async function request(data){
  const params=new URLSearchParams({chapter:chapter(),filter:el('filter').value,q:el('search').value.trim(),offset});
  const res=await fetch('/api/admin'+(data?'':'?'+params),data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{cache:'no-store'});
  if(res.status===401){if(el('steps').hidden)gate(true);throw Error('Acces neconfirmat sau sesiune expirată.')}
  const result=await res.json();
  if(!res.ok)throw Error(result.error||'Cerere refuzată.');
  return result;
}
async function run(task){
  if(busy)return;
  busy=true;
  el('status').textContent='Se încarcă…';
  el('desk').inert=true;
  try{el('status').textContent=await task()||''}
  catch(e){el('status').textContent=e.message}
  finally{busy=false;el('desk').inert=false}
}
el('start').onclick=()=>run(async()=>{
  const {key}=await request({action:'start'});
  if(!key)return load();
  if(!/^[a-f0-9]{64}$/.test(key))throw Error('Cod invalid.');
  el('sql').value=`INSERT INTO admin_sessions(token_hash, expires) VALUES ('${key}', unixepoch()+604800);`;
  el('steps').hidden=false;el('start').hidden=true;
});
el('copy').onclick=async()=>{
  el('sql').select();
  try{await navigator.clipboard.writeText(el('sql').value);el('status').textContent='Comandă copiată.'}
  catch{el('status').textContent='Copiază manual textul selectat.'}
};
el('verify').onclick=()=>run(load);
el('logout').onclick=()=>run(async()=>{await request({action:'logout'});gate(true);return 'Te-ai deconectat.'});
function change(data,prompt){
  if(prompt&&!confirm(prompt))return;
  run(async()=>{await request(data);await load();return 'Modificare salvată.'});
}
function card(c){
  const node=document.createElement('article');
  node.classList.toggle('muted',!!(c.hidden||c.parent_hidden));
  node.innerHTML='<div class="lineup"><strong></strong><span></span><span class="flags"></span><a target="_blank" rel="noopener"></a></div><p></p><div class="controls"></div>';
  const get=s=>node.querySelector(s);
  get('strong').textContent=c.nickname+(c.official?' · AUTOR':'');
  get('span').textContent='#'+c.id+' · '+new Date(c.created*1000).toLocaleString('ro-RO')+(c.parent?' · Răspuns la #'+c.parent:'');
  get('.flags').textContent=[c.hidden?'Ascuns':'',c.parent_hidden?'Părinte ascuns':'',c.pinned?'Fixat':'',c.flags?'Raportări · '+c.flags:''].filter(Boolean).join(' · ');
  const ch=chapters.find(x=>x.id===c.chapter);
  get('a').href=(ch?.legacy?'/chapters/chapter-'+c.chapter:'/reader?c='+c.chapter)+'#discussion';
  get('a').textContent='Cap. '+c.chapter+' ↗';
  get('p').textContent=c.message;
  function button(label,action,prompt){
    const b=document.createElement('button');b.textContent=label;
    b.onclick=()=>change({action,id:c.id},prompt);get('.controls').append(b);
  }
  if(c.hidden)button('Restabilește','restore');
  else button('Ascunde','hide',c.parent?null:'Ascunzi mesajul și răspunsurile lui?');
  if(!c.parent&&!c.hidden)button(c.pinned?'Desprinde':'Fixează',c.pinned?'unpin':'pin');
  if(c.flags)button('Închide raportările','dismiss','Elimini raportările pentru acest mesaj? Vizibilitatea rămâne neschimbată.');
  return node;
}
async function load(){
  const data=await request();
  if(!data.items.length&&offset){offset-=20;return load()}
  gate(false);locked=data.locked;
  el('chapterTools').hidden=!chapter();el('hint').hidden=!!chapter();
  el('lock').textContent=locked.includes(chapter())?'Redeschide comentariile':'Oprește comentariile noi';
  el('list').replaceChildren(...data.items.map(card));
  if(!data.items.length)el('list').textContent='Nu există mesaje pentru această selecție.';
  el('page').textContent='Pagina '+(1+offset/20);
  el('prev').disabled=!offset;el('next').disabled=!data.more;
}
el('lock').onclick=()=>change({action:locked.includes(chapter())?'unlock':'lock',chapter:chapter()},'Schimbi accesul la comentarii pentru capitolul '+chapter()+'?');
el('post').onsubmit=e=>{
  e.preventDefault();
  if(!confirm('Publici ca Grasa în capitolul '+chapter()+'?'))return;
  run(async()=>{
    await request({action:'publish',chapter:chapter(),message:el('message').value,spoiler:el('spoiler').checked});
    el('post').reset();el('filter').value='';el('search').value='';offset=0;
    await load();return 'Mesaj publicat.';
  });
};
function refresh(n=0){offset=n;run(load)}
el('filters').onsubmit=e=>{e.preventDefault();refresh()};
el('chapter').onchange=el('filter').onchange=()=>refresh();
el('next').onclick=()=>{refresh(offset+20);scrollTo(0,0)};
el('prev').onclick=()=>{refresh(offset-20);scrollTo(0,0)};
window.addEventListener('pageshow',e=>{if(e.persisted)run(load)});
run(load);
