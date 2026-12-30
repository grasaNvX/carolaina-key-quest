'use strict';
history.scrollRestoration = 'manual';
const body = document.body;
const id = Number(body.dataset.legacy || new URLSearchParams(location.search).get('c'));
const index = chapters.findIndex(c => c.id === id);
if (index < 0) location.replace(prefix+'index.html#capitole');
else begin(chapters[index]);

function begin(ch) {
  const prev = chapters[index-1], next = chapters[index+1];
  const pages = $('#pages'), controls = $('#controls'), end = $('#finish');
  const saved = read('history')[id];
  const clamp = (x,min,max) => Math.min(max,Math.max(min,x));
  let page = clamp(saved?.page || 1,1,ch.pages);
  let fraction = saved?.fraction || 0;
  let completed = !!saved?.done;
  let programmaticY = null, viewportWidth = innerWidth;
  let saving = true, hideTimer, saveTimer, touch, scrollFrame;
  const single = () => prefs.mode === 'single';
  const imageURL = i => `${prefix}${ch.folder}/pg${String(i).padStart(3,'0')}.webp`;
  document.title = `Capitolul ${id} – ${ch.title} | Fata de Moraras`;
  $('#chapter-picker').innerHTML = `<h1><span>Capitolul ${pad(id)}</span><strong>${ch.title}</strong></h1>${icon('down')}
    <select aria-label="Selectează capitolul">${chapters.map(c=>`<option value="${url(c)}" ${id===c.id?'selected':''}>${pad(c.id)} · ${c.title}</option>`).join('')}</select>`;
  $('#chapter-picker select').onchange = e => location.assign(e.target.value);

  function chapterButton(c, label, name) {
    return c ? `<a class="square" href="${url(c)}" aria-label="${label}" title="${label}">${icon(name)}</a>` :
      `<button disabled class="square" aria-label="${label}">${icon(name)}</button>`;
  }
  controls.innerHTML = `
    <button class="square" id="first" title="La început (Home)" aria-label="La început">${icon('up')}</button>
    <div class="turns">
      ${chapterButton(prev,'Capitolul anterior','previous')}
      <button class="square" id="prev" title="Pagina anterioară" aria-label="Pagina anterioară">${icon('left')}</button>
      <label id="position"><span></span>${icon('down')}
        <select aria-label="Selectează pagina">${Array.from({length:ch.pages},(_,i)=>`<option value="${i+1}">Pagina ${i+1} din ${ch.pages}</option>`).join('')}</select>
      </label>
      <button class="square" id="next" title="Pagina următoare" aria-label="Pagina următoare">${icon('right')}</button>
      ${chapterButton(next,'Capitolul următor','last')}
    </div>
    <button class="square" id="focus" title="Ascunde comenzile (H) · Tap pentru revenire" aria-label="Ascunde comenzile">${icon('focus')}</button>`;
  end.innerHTML = `<div class="last-box">${next ? `
    <img src="${prefix}${next.thumb}" alt="" loading="lazy" width="720" height="396">
    <div class="label">Urmează capitolul ${pad(next.id)}</div>
    <h2>${next.title}</h2><p>${next.description||''}</p>
    <a class="btn primary" href="${url(next)}">Continuă lectura ${icon('arrow')}</a>` : `
    <img class="end-logo" src="${prefix}assets/eye.svg" width="80" height="68" alt="">
    <div class="label">Ai ajuns la zi</div><h2>Va urma…</h2>
    <p>…când găsește Grasa cheia.<br>De la Skoda, că pe aia a pierdut-o iar.</p>
    <a class="btn primary" href="${prefix}index.html">Înapoi acasă ${icon('arrow')}</a>`}
    <a class="all" href="${prefix}index.html#capitole">Toate capitolele</a></div>`;

  // Reserve the page geometry before any network request, including mixed formats.
  if (typeof mountComments === "function") mountComments(end,id);
  const images = Array.from({length:ch.pages},(_,i) => {
    const n = i+1, img = new Image();
    [img.width,img.height] = ch.sizes?.[n] || [ch.width||1024,ch.height||1536];
    img.style.setProperty("--ratio",img.width/img.height);
    img.alt = `Capitolul ${id}, pagina ${n} din ${ch.pages}`;

    img.addEventListener('error', () => {
      img.alt = `Pagina ${n} nu s-a încărcat. Apasă pentru a reîncerca.`;
      img.classList.add('error');
    });
    img.addEventListener('load', () => img.classList.remove('error'));
    pages.append(img);
    return img;
  });
  const topBar = () => $('#reader-head').offsetHeight;
  const current = () => images[page-1];
  function loadAround() {
    // In single mode only the current page and its neighbours need sources.
    for (let i=page-1; i<=page+1; i++) {
      const img = images[i-1];
      if (!img || img.hasAttribute('src')) continue;
      img.fetchPriority = i===page?'high':'low';
      img.src = imageURL(i);
    }
    if (!single()) {
      for (const [i,img] of images.entries()) {
        if (img.hasAttribute('src')) continue;
        img.loading = 'lazy';
        img.src = imageURL(i+1);
      }
    }
    current().loading = 'eager';
  }
  function save() {
    clearTimeout(saveTimer);
    if (!saving) return;
    const h = read('history');
    h.last = id;
    h[id] = {page, fraction, done:completed, time:Date.now()};
    write('history',h);
  }
  function paint() {
    $('#position span').textContent = `Pagina ${page} din ${ch.pages}`;
    $('#position select').value = page;
    $('#prev').disabled = page===1 && scrollY<1;
    $('#first').disabled = page===1 && scrollY<1;
    const isEnd = page === ch.pages;
    $('#next').disabled = isEnd && end.getBoundingClientRect().top < innerHeight*.55;
    $('#next').ariaLabel = $('#next').title = isEnd ? 'Finalul capitolului' : 'Pagina următoare';
    $('#meter').hidden = !prefs.progress;
    $('#meter').style.transform = `scaleX(${page/ch.pages})`;
  }
  function position(n, part=0) {
    page = clamp(n,1,ch.pages);
    fraction = part;
    images.forEach((img,i) => img.hidden = single() && i!==page-1);
    end.hidden = single() && page!==ch.pages;
    const target = single() ? 0 : current().offsetTop - topBar() + fraction * current().offsetHeight;
    window.scrollTo(0,Math.max(0,target));
    programmaticY = scrollY;
    loadAround();
    if (page === ch.pages && current().getBoundingClientRect().bottom<=innerHeight-controls.offsetHeight+2) completed = true;
    paint();
    save();
  }
  function layout() {
    body.dataset.paper = prefs.paper;
    body.classList.toggle('single',single());
    body.style.setProperty('--width',prefs.width+'px');
    body.style.setProperty('--gap',prefs.gap+'px');
    position(page,fraction);
  }
  function track() {
    scrollFrame = 0;
    const old = page;
    if (!single()) {
      // The reading line chooses a page; the signed offset preserves the exact viewport.
      const y = scrollY+topBar();
      const line = y + (innerHeight-topBar()-controls.offsetHeight)*.28;
      while (page<ch.pages && images[page].offsetTop <= line) page++;
      while (page>1 && current().offsetTop > line) page--;
      fraction = Math.min(1,(y-current().offsetTop)/current().offsetHeight);
    }
    if (page===ch.pages && current().getBoundingClientRect().bottom<=innerHeight-controls.offsetHeight+2) completed=true;
    if (page!==old) loadAround();
    paint();
    clearTimeout(saveTimer);
    saveTimer=setTimeout(save,160);
  }
  function go(n) {
    saving = true;
    if (n>ch.pages) {
      end.scrollIntoView({block:'start'});
      completed=true;
      save();
    } else position(n);
    reveal();
  }
  function step(dir) {
    if (dir<0 && !end.hidden && end.getBoundingClientRect().top<innerHeight*.55) go(page);
    else go(page+dir);
  }
  $('#first').onclick = () => go(1);
  $('#prev').onclick = () => step(-1);
  $('#next').onclick = () => step(1);
  $('#position select').onchange = e => go(Number(e.target.value));
  function hide() {
    clearTimeout(hideTimer);
    if (settings.open || body.matches(':has(:focus-visible)') || document.activeElement.tagName==='SELECT') return;
    body.classList.add('quiet');
  }
  function reveal() {
    body.classList.remove('quiet');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hide,3200);
  }
  function toggle() {
    if (body.classList.contains('quiet')) reveal();
    else {
      document.activeElement.blur();
      hide();
    }
  }
  $('#focus').onclick = toggle;
  body.addEventListener('click',e=>{
    if (e.target.closest('#discussion,button,a,dialog,select,label,header,nav')) return;
    if (e.target.matches('img.error')) {
      e.target.src = e.target.src;
      return;
    }
    toggle();
  });
  document.addEventListener('focusin',reveal);
  document.addEventListener('focusout',()=>{if(!body.classList.contains('quiet')) reveal()});
  for (const bar of [$('#reader-head'),controls]) {
    bar.addEventListener('pointermove',reveal);
    bar.addEventListener('pointerdown',reveal);
  }
  settings.onclose = reveal;
  const full = $('#full');
  if (document.fullscreenEnabled && document.documentElement.requestFullscreen) {
    full.hidden = false;
    full.onclick = async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch { full.hidden = true; }
    };
    document.onfullscreenchange = () => {
      full.innerHTML = icon(document.fullscreenElement?'shrink':'full');
      full.ariaLabel = full.title = document.fullscreenElement?'Ieși din ecran complet (F)':'Ecran complet (F)';
    };
  }
  document.addEventListener('keydown',e => {
    if (e.target.closest?.("#discussion") || settings.open || e.altKey || e.ctrlKey || e.metaKey || e.target.matches?.('input,select')) return;
    const shortcuts = {
      ArrowLeft:()=>step(-1), ArrowRight:()=>step(1),
      Home:()=>go(1), End:()=>go(ch.pages), h:toggle, Escape:reveal,
      f:()=>{if(!full.hidden)full.click()},
      '[':()=>{if(prev)location.assign(url(prev))}, ']':()=>{if(next)location.assign(url(next))}
    };
    if (single()) Object.assign(shortcuts,{PageDown:()=>step(1),PageUp:()=>step(-1)});
    if (Object.hasOwn(shortcuts,e.key)) { e.preventDefault(); shortcuts[e.key](); }
  });
  window.addEventListener('touchstart', e=>{
    touch = single() && e.touches.length===1 && !e.target.closest('#discussion,button,select,a,dialog') ? e.touches[0] : null;
  },{passive:true});
  window.addEventListener('touchend', e=>{
    if (!touch || e.touches.length || (window.visualViewport?.scale || 1)>1.01) return;
    const dx=e.changedTouches[0].clientX-touch.clientX, dy=e.changedTouches[0].clientY-touch.clientY;
    touch=null;
    if (Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.6) step(dx<0?1:-1);
  },{passive:true});
  window.addEventListener('touchcancel',()=>touch=null);
  window.addEventListener('scroll',()=>{
    if (!scrollFrame) scrollFrame=requestAnimationFrame(track);
    if (scrollY>10 && !single() && scrollY!==programmaticY) hide();
    programmaticY = null;
    if (scrollY===0) reveal();
    if (!saving && scrollY>0) saving=true;
  },{passive:true});
  window.addEventListener('preferences',layout);
  window.addEventListener('progressreset',()=>{
    saving=false;
    completed=false;
    position(1);
    reveal();
  });
  window.addEventListener('resize',()=>{
    if (innerWidth===viewportWidth) return;
    viewportWidth=innerWidth;
    if (!single()) position(page,fraction);
  });
  function flush() { if (scrollFrame) track(); save(); }
  window.addEventListener('pagehide',flush);
  document.addEventListener('visibilitychange',()=>{if(document.hidden) flush()});
  window.addEventListener('pageshow', e=>{
    if (!e.persisted) return;
    const item = read('history')[id];
    saving=!!item;
    completed=!!item?.done;
    Object.assign(prefs,read('options'));
    page=item?.page || 1;
    fraction=item?.fraction || 0;
    layout();
    reveal();
  });
  layout();
  reveal();
}
