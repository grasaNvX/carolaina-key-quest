'use strict';
function mountComments(root,chapter) {
  // GitHub Pages serves only the static reader.
  if(location.hostname.endsWith('.github.io')||location.protocol==='file:') return;
  const panel=document.createElement('section');
  panel.id='discussion';
  panel.innerHTML=`<div class="row"><h2>Comentarii <small></small></h2>
    <select aria-label="Ordinea comentariilor"><option value="new">Recente</option><option value="top">Apreciate</option></select></div>
    <form>
      <input name="nickname" placeholder="Pseudonim" aria-label="Pseudonim" required minlength="2" maxlength="24">
      <textarea name="message" rows="3" placeholder="Ce părere ai despre capitol?" aria-label="Mesaj" maxlength="1000" required></textarea>
      <div class="row"><label><input type="checkbox" name="spoiler"> Conține spoilere</label><button class="btn primary">Publică</button></div>
    </form>
    <div class="discussion-status" role="status"></div><div class="threads"></div>`;
  root.append(panel);
  const find=s=>panel.querySelector(s);
  const form=find('form'),sort=find('select'),threads=find('.threads'),status=find('[role=status]');
  let visitor=read('guest').token || crypto.randomUUID();
  form.elements.nickname.value=read('guest').name||'';
  write('guest',{token:visitor,name:form.elements.nickname.value});
  let busy=false,reply=null,widget,loader;
  const challengeBox=document.createElement('div');
  challengeBox.className='challenge';
  function button(label,fn,holder){
    const b=document.createElement('button');
    b.type='button'; b.textContent=label;b.onclick=fn;holder.append(b);return b;
  }
  async function api(data,parent=0,offset=0){
    const headers={'X-Visitor':visitor};
    if(data) headers['Content-Type']='application/json';
    const response=await fetch(`/api/comments?chapter=${chapter}&sort=${sort.value}&parent=${parent}&offset=${offset}`,
      {method:data?'POST':'GET',headers,body:data?JSON.stringify(data):undefined,signal:AbortSignal.timeout(15000)});
    const result=await response.json();
    if(!response.ok) throw new Error(result.error||'Cerere refuzată.');
    return result;
  }
  function challenge(holder){
    holder.append(challengeBox);
    if(!loader) loader=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.onload=resolve;script.onerror=()=>{loader=null;reject(new Error('Verificarea nu s-a încărcat.'))};
      document.head.append(script);
    });
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('Verificarea a expirat.')),90000);
      loader.then(()=>{
        widget=turnstile.render(challengeBox,{sitekey:'0x4AAAAAAHJ3ryd4mLu-6KkV',action:'comments',size:'flexible',appearance:'interaction-only',
          callback:t=>{clearTimeout(timer);resolve(t)},
          'error-callback':()=>{clearTimeout(timer);reject(new Error('Verificare eșuată. Încearcă din nou.'));return true}});
      }).catch(reject);
    });
  }
  function cancel(){
    reply=null;panel.querySelector('.cancel-reply')?.remove();
    form.querySelector('.primary').textContent='Publică';
  }
  function error(e){return e.name==='Error'?e.message:'Conexiune indisponibilă. Încearcă din nou.'}
  async function send(data,holder,success){
    if(busy)return;
    busy=true;panel.setAttribute('aria-busy','true');
    const note=document.createElement('p');note.setAttribute('role','status');holder.append(note);
    note.textContent='Se verifică…';
    try{
      if(data.action!=='delete')data.challenge=await challenge(holder);
      const result=await api(data);
      note.remove();await success(result);
    }catch(e){note.textContent=error(e);setTimeout(()=>note.remove(),9000)}
    finally{
      if(widget!==undefined){turnstile.remove(widget);widget=undefined}
      challengeBox.remove();busy=false;panel.removeAttribute('aria-busy');
    }
  }
  function item(c,parent){
    const article=document.createElement('article');
    article.innerHTML=`<header><b></b><strong></strong><time></time></header><p></p><div class="reactions"></div><div class="answers"></div>`;
    const get=s=>article.querySelector(s),actions=get('.reactions'),answers=get('.answers');
    get('b').textContent=Array.from(c.nickname)[0].toUpperCase();
    get('strong').textContent=c.nickname;
    for(const text of [c.official?'AUTOR':'',c.pinned?'FIXAT':'']){
      if(!text)continue;
      const tag=document.createElement('span');
      tag.className='comment-tag';tag.textContent=text;get('time').before(tag);
    }
    get('time').textContent=new Date(c.created*1000).toLocaleString('ro-RO',{dateStyle:'short',timeStyle:'short'});
    get('p').textContent=c.message;
    if(c.spoiler){
      const p=get('p');p.hidden=true;
      const reveal=button('Arată spoilerul',()=>{p.hidden=!p.hidden;reveal.textContent=p.hidden?'Arată spoilerul':'Ascunde spoilerul'},article);
      p.before(reveal);
    }
    const like=button('',()=>send({action:'like',id:c.id,liked:!c.liked},article,result=>{
      c.votes=result.votes ?? Math.max(0,c.votes+(c.liked?-1:1));c.liked=!c.liked;update();
    }),actions);
    like.className='heart';
    like.setAttribute('aria-label','Apreciez comentariul');
    like.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M12 21C9 18 2 13.5 2 8a5.5 5.5 0 0 1 10-3.1A5.5 5.5 0 0 1 22 8c0 5.5-7 10-10 13Z"/></svg>';
    const count=document.createElement('span');
    like.append(count);
    function update(){
      count.textContent=c.votes ?? 0;
      like.setAttribute('aria-label','Apreciez comentariul. Aprecieri: '+count.textContent);
      like.setAttribute('aria-pressed',!!c.liked);
    }
    update();
    if(!parent&&!form.hidden)button('Răspunde',()=>{
      cancel();reply=c.id;
      button('Răspuns pentru '+c.nickname+' ×',cancel,form).className='cancel-reply';
      form.querySelector('.primary').textContent='Răspunde';
      form.scrollIntoView({block:'center'});form.elements.message.focus({preventScroll:true});
    },actions);
    if(c.mine)button('Șterge',()=>{
      if(confirm('Ștergi comentariul? Răspunsurile lui vor fi ascunse.'))send({action:'delete',id:c.id},article,()=>{cancel();return refresh()});
    },actions);
    else {
      const report=button(c.reported?'Raportat':'Raportează',()=>{
        if(confirm('Trimiți comentariul spre moderare?'))send({action:'report',id:c.id},article,()=>{report.textContent='Raportat';report.disabled=true});
      },actions);
      report.disabled=!!c.reported;
    }
    if(!parent&&c.replies)button('Răspunsuri ('+c.replies+')',e=>load(answers,c.id,0,e.currentTarget),answers);
    return article;
  }
  async function load(holder,parent=0,offset=0,trigger){
    if(trigger)trigger.disabled=true;
    try{
      const data=await api(null,parent,offset);
      if(!holder.isConnected)return;
      trigger?.remove();
      find('small').textContent=data.total;
      form.hidden=data.locked;
      if(!parent)status.textContent=data.locked?'Comentariile noi sunt oprite temporar.':data.total?'':'Niciun comentariu încă. Tu ai găsit cheia?';
      for(const row of data.items)holder.append(item(row,parent));
      if(data.more)button('Încarcă mai multe',e=>load(holder,parent,offset+20,e.currentTarget),holder);
    }catch{
      if(trigger){trigger.disabled=false;trigger.textContent='Reîncearcă';return}
      status.textContent='Comentariile sunt momentan indisponibile. ';
      button('Reîncearcă',refresh,status);
    }
  }
  async function refresh(){
    threads.replaceChildren();status.textContent='Se încarcă…';
    const group=document.createElement('div');threads.append(group);
    await load(group);
  }
  sort.onchange=refresh;
  form.onsubmit=e=>{
    e.preventDefault();
    const nickname=form.elements.nickname.value.trim(),message=form.elements.message.value.trim();
    if(nickname.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'')==='grasa'){
      status.textContent='Grasa este numele rezervat autorului. Alege alt pseudonim.';
      form.elements.nickname.focus();return;
    }
    if(!message||nickname.length<2){status.textContent='Completează pseudonimul și mesajul.';return}
    const parent=reply;
    send({action:'post',nickname,message,parent,spoiler:form.elements.spoiler.checked},form,async()=>{
      write('guest',{token:visitor,name:nickname});
      form.elements.message.value='';form.elements.spoiler.checked=false;cancel();sort.value='new';
      await refresh();status.textContent=parent?'Răspuns publicat.':'Comentariu publicat.';
    });
  };
  const observer=new IntersectionObserver(entries=>{
    if(entries.some(e=>e.isIntersecting)){observer.disconnect();refresh()}
  },{rootMargin:'350px'});
  observer.observe(panel);
}
