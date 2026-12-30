'use strict';
const latest = chapters.at(-1);
const view = {layout:'grid', newest:true, ...read('catalog')};
let page = 1;
const perPage = 12;
const dateFormat = new Intl.DateTimeFormat('ro-RO',{day:'numeric', month:'short', year:'numeric'});
const info = ch => `<div class="meta"><time datetime="${ch.date}">${icon('calendar')}${dateFormat.format(new Date(ch.date+'T12:00:00'))}</time><span>${icon('pages')}${ch.pages} pagini</span></div>`;
$('#count').textContent = chapters.length + ' capitole';
const age = Date.now() - new Date(latest.date+'T00:00:00').getTime();
$('#recent').innerHTML = `<a class="latest" href="${url(latest)}">
  <img src="${latest.thumb}" alt="" width="720" height="396">
  <div class="details">
    <div class="label">Ultimul capitol ${age>=0 && age<7*86400000 ? '<b>NEW</b>' : ''}</div>
    <h2><span>${pad(latest.id)}.</span> ${latest.title}</h2>${info(latest)}
  </div>
  <span class="btn">Citește<span> capitolul</span>${icon('arrow')}</span>
</a>`;

function render() {
  const historyData = read('history');
  const current = chapters.find(ch => ch.id === historyData.last && historyData[ch.id]);
  $('#start').innerHTML = `<a class="btn primary" href="${url(current || chapters[0])}">${icon('book')}
    <span>${current ? `Continuă lectura<small>Cap. ${current.id} · Pagina ${historyData[current.id].page}</small>` : 'Începe să citești'}</span>
    </a><a class="btn" href="${url(latest)}">${icon('last')}Ultimul capitol</a>`;
  $('#order span').textContent = view.newest ? 'Cele mai noi' : 'Cele mai vechi';
  $('#order').classList.toggle('ascending',!view.newest);
  $$('[data-view]').forEach(btn => btn.setAttribute('aria-pressed', btn.dataset.view === view.layout));
  const items = view.newest ? [...chapters].reverse() : chapters;
  $('#catalog').className = view.layout;
  $('#catalog').innerHTML = items.slice((page-1)*perPage,page*perPage).map(ch => {
    const item = historyData[ch.id];
    const done = item?.done;
    const percent = done ? 100 : item ? 100 * (item.page-1 + (item.fraction || 0)) / ch.pages : 0;
    const status = done ? 'Citit' : item ? `Început · pag. ${item.page}` : 'Necitit';
    const action = `Marchează capitolul ${ch.id} ca ${done ? 'necitit' : 'citit'}`;
    return `<article class="card">
      <a href="${url(ch)}">
        <div class="thumb"><img src="${ch.thumb}" alt="" width="720" height="396" loading="lazy"></div>
        <div class="desc"><div class="label">Capitolul ${pad(ch.id)}</div><h3>${ch.title}</h3>${info(ch)}</div>
        <div class="state ${done?'done':item?'started':''}">${status}</div>
        <div class="line"><i style="width:${item?Math.max(1,percent):0}%"></i></div>
      </a>
      <button class="square" data-mark="${ch.id}" title="${action}" aria-label="${action}" aria-pressed="${!!done}">${icon('check')}</button>
    </article>`;
  }).join('');
  const total = Math.ceil(chapters.length/perPage);
  $('#paging').innerHTML = total < 2 ? '' : `<button class="square" aria-label="Înapoi" data-step="-1" ${page===1?'disabled':''}>${icon('left')}</button>
    <label>Pagina <select aria-label="Pagina catalogului">${Array.from({length:total},(_,i)=>`<option ${i+1===page?'selected':''}>${i+1}</option>`).join('')}</select> din ${total}</label>
    <button class="square" aria-label="Înainte" data-step="1" ${page===total?'disabled':''}>${icon('right')}</button>`;
}
$('#catalog').onclick = e => {
  const btn = e.target.closest('[data-mark]');
  if (!btn) return;
  const id = Number(btn.dataset.mark);
  const h = read('history');
  if (h[id]?.done) {
    delete h[id];
    if (h.last === id) h.last = chapters.map(ch=>ch.id).filter(k=>h[k]?.time).sort((a,b)=>h[b].time-h[a].time)[0];
  } else h[id] = {...(h[id] || {page:1}),done:true};
  write('history',h);
  render();
  $(`[data-mark="${id}"]`).focus({preventScroll:true});
};
function jump(n) {
  page = n;
  render();
  $('#capitole').scrollIntoView();
}
$('#paging').onclick = e => {
  const btn = e.target.closest('button');
  if (btn) jump(page + Number(btn.dataset.step));
};
$('#paging').onchange = e => jump(Number(e.target.value));
$('.tools').onclick = e => {
  const btn = e.target.closest('button');
  if (!btn) return;
  if (btn.id === 'order') { view.newest = !view.newest; page = 1; }
  else view.layout = btn.dataset.view;
  write('catalog',view);
  render();
};
render();
for (const event of ['pageshow','progressreset','storage']) window.addEventListener(event,render);

const people = [
  ['Matei','Matei Milcu','Student în Timișoara. Mare fan isekai.','Se așază la laptop hotărât să învețe. Rezistă câteva minute. În valiză ține o bandană atât de bine ascunsă încât n-a găsit-o nici maică-sa.'],
  ['Carolaina','Carolaina','De pe Argentinia-69, cu o provocare.','Verișoara lui Alex a ales toată Craiova ca ascunzătoare pentru o singură cheie. Timpul de căutare e limitat.'],
  ['Alex','Alex Moraraș','În Rovine i se spune „Bacalbașa”.','Cântă la duș, se îmbracă la costum ca să vadă un meci și conduce un Opel Mokka alb.'],
  ['Alin','Alin Constantinescu','Omul care pune întrebările firești.','Stă liniștit pe o bancă în Craiova când apare Matei. N-ar fi nimic ciudat, dacă Matei n-ar trebui să fie în Timișoara.'],
  ['AliVulpe','Alie Fox','O prietenă mai veche a lui Matei.','Poartă o geacă de blugi și un pandantiv rotund. Alin are destule întrebări despre cum a ajuns ea în Craiova.'],
  ['Grasa','Filip „Grasa”','La volanul unei Skoda Fabia.','Matei îi închide telefonul fix când e mai interesant. Grasa ia cheile și pornește să afle singur ce s-a întâmplat.'],
  ['Stefan','Ștefan','37 de tracțiuni sunt doar încălzirea.','Îi ajung o creangă și o singură mână pentru antrenament. Când îl sună Grasa, își face timp pentru un drum până în Craiova.']
];
$('#cast').innerHTML = people.map(([file,name,summary],i)=>`<button data-person="${i}" aria-haspopup="dialog">
  <img loading="lazy" src="assets/people/${file}.webp" width="410" height="495" alt="">
  <strong>${name} ${icon('arrow')}</strong><span>${summary}</span></button>`).join('');
$('#cast').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  const [file,name,summary,bio] = people[b.dataset.person];
  $('#profile').innerHTML = `<img src="assets/people/${file}.webp" alt="">
    <div><h2 id="name">${name}</h2><p>${summary}</p><p>${bio}</p></div>
    <button class="square" aria-label="Închide">${icon('close')}</button>`;
  $('#profile button').onclick = () => $('#profile').close();
  $('#profile').showModal();
};

function menu(show) {
  $('.menu').setAttribute('aria-expanded',show);
  $('.menu').innerHTML = icon(show?'close':'menu');
  $('#links').classList.toggle('open',show);
}
document.addEventListener('click',e => menu(e.target.closest('.menu') && !$('#links').classList.contains('open') || false));
document.addEventListener('keydown',e => { if(e.key==='Escape') menu(false); });
function activeSection() {
  const bottom = scrollY+innerHeight >= document.documentElement.scrollHeight-3;
  const section = bottom || $('#personaje').getBoundingClientRect().top < 130 ? 'personaje' :
    $('#capitole').getBoundingClientRect().top < 130 ? 'capitole' : 'acasa';
  for (const a of $$('#links a')) {
    if (a.hash === '#'+section) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll',activeSection,{passive:true});
activeSection();
