'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const paths = {
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  settings:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h5m4 0h9M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0m6 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0m-5 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  menu:'M3 5h18M3 12h18M3 19h18', close:'M5 5l14 14M19 5 5 19',
  arrow:'M3 12h17m-7-7 7 7-7 7', right:'m9 5 7 7-7 7', left:'m15 5-7 7 7 7',
  up:'M12 21V3M5 10l7-7 7 7', down:'m6 9 6 6 6-6',
  last:'M4 5l9 7-9 7zM18 5v14',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list:'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13',
  sort:'M4 5h10M4 11h7M4 17h4M17 7v14m-4-4 4 4 4-4',
  calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M3 10h18M8 3v4m8-4v4',
  pages:'M6 17V3h11l4 4v10zM3 7v14h14M16 3v5h5',
  check:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3 3 7-7',
  full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  shrink:'M9 3v6H3m12-6v6h6m0 6h-6v6m-6 0v-6H3',
  focus:'M2 12Q12 -3 22 12 12 27 2 12ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  previous:'M5 5v14m14 0-10-7 10-7z'
};
function icon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
}
$$('[data-icon]').forEach(i => i.outerHTML = icon(i.dataset.icon));
const prefix = document.body.hasAttribute('data-legacy') ? '../' : '';
const url = ch => prefix + (ch.legacy ? `chapters/chapter-${ch.id}.html` : `reader.html?c=${ch.id}`);
const pad = n => String(n).padStart(2,'0');
const key = 'fdm.v1.';
let fallback = {};
function read(name) {
  try { return JSON.parse(localStorage.getItem(key + name)) || {}; }
  catch { return fallback[name] || {}; }
}
function write(name, data) {
  fallback[name] = data;
  try { localStorage.setItem(key + name, JSON.stringify(data)); }
  catch {
    if (!$('#warning')) document.body.insertAdjacentHTML('beforeend','<p role="status" id="warning">Browserul a blocat salvarea locală.</p>');
  }
}
const prefs = {mode:'scroll', width:860, gap:12, paper:'black', progress:true, ...read('options')};
const settings = document.createElement('dialog');
settings.id = 'options';
settings.setAttribute('aria-labelledby','settings-title');
settings.innerHTML = `<form method="dialog">
  <div class="row"><h2 id="settings-title">Setări de citire</h2><button class="square" aria-label="Închide">${icon('close')}</button></div>
  <fieldset><legend>Mod de citire</legend>
    <div class="modes">
      <label><input type="radio" name="mode" value="scroll"><span>Scroll vertical</span></label>
      <label><input type="radio" name="mode" value="single"><span>Pagină cu pagină</span></label>
    </div>
  </fieldset>
  <label class="width-setting">Lățime pe desktop <output for="width"></output><input type="range" id="width" name="width" min="480" max="1200" step="20"></label>
  <label>Spațiu între pagini <output for="gap"></output><input type="range" id="gap" name="gap" min="0" max="48" step="2"></label>
  <fieldset><legend>Fundal de citire</legend><div class="papers">
    <label><input name="paper" type="radio" value="black"><span>Negru</span></label>
    <label><input name="paper" type="radio" value="gray"><span>Gri închis</span></label>
    <label><input name="paper" type="radio" value="white"><span>Alb</span></label>
  </div></fieldset>
  <label class="row">Bară de progres <input type="checkbox" name="progress" role="switch"></label>
  <button type="button" class="reset">Resetează progresul</button>
  <div id="confirm" hidden>
    <p>Ștergi progresul tuturor capitolelor de pe acest dispozitiv? Preferințele rămân salvate.</p>
    <button class="btn" type="button" id="cancel">Anulează</button>
    <button class="btn primary" type="button" id="erase">Șterge progresul</button>
  </div>
</form>`;
document.body.append(settings);
function syncSettings() {
  const form = settings.querySelector('form');
  for (const [k,v] of Object.entries(prefs)) {
    if (k === 'progress') form.elements[k].checked = v;
    else if (form.elements[k]) form.elements[k].value = v;
  }
  for (const k of ['width','gap']) $(`output[for="${k}"]`).value = prefs[k] + ' px';
  $('#gap').disabled = prefs.mode === 'single';
}
settings.oninput = ({target:t}) => {
  prefs[t.name] = t.type === 'checkbox' ? t.checked : t.type === 'range' ? t.valueAsNumber : t.value;
  syncSettings();
  write('options',prefs);
  window.dispatchEvent(new Event('preferences'));
};
$('[data-settings]').onclick = () => {
  syncSettings();
  $('#confirm').hidden = true;
  $('.reset').hidden = false;
  settings.showModal();
};
$('.reset').onclick = () => {
  $('.reset').hidden = true;
  $('#confirm').hidden = false;
  $('#cancel').focus();
};
$('#cancel').onclick = () => {
  $('#confirm').hidden = true;
  $('.reset').hidden = false;
  $('.reset').focus();
};
$('#erase').onclick = () => {
  write('history',{});
  settings.close();
  window.dispatchEvent(new Event('progressreset'));
};
$$('dialog').forEach(d => d.addEventListener('click', e => {
  const b = d.getBoundingClientRect();
  if (e.target === d && (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)) d.close();
}));
