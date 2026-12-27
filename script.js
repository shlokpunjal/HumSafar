// ---------- Data (sample estimates: cost = INR per person per day) ----------
const PLACES = [
  // Top destinations
  {id:'jaipur',n:'Jaipur',s:'Rajasthan',st:'Rajasthan',g:'top',d:'The Pink City, known for forts, palaces and busy bazaars.',se:'Oct–Mar',mo:[10,11,12,1,2,3],c:3500,q:'Jaipur, Rajasthan'},
  {id:'varanasi',n:'Varanasi',s:'Uttar Pradesh',st:'Uttar Pradesh',g:'top',d:'One of India\'s oldest living cities, with ghats and evening aarti on the Ganga.',se:'Oct–Mar',mo:[10,11,12,1,2,3],c:2500,q:'Varanasi, Uttar Pradesh'},
  {id:'kerala-backwaters',n:'Kerala Backwaters',s:'Kerala',st:'Kerala',g:'top',d:'Slow houseboat journeys through palm-lined canals around Alleppey.',se:'Nov–Feb',mo:[11,12,1,2],c:4500,q:'Alappuzha backwaters, Kerala'},
  {id:'goa',n:'Goa',s:'Goa',st:'Goa',g:'top',d:'Beaches, old churches and a relaxed coastal pace.',se:'Nov–Feb',mo:[11,12,1,2],c:4000,q:'Goa, India'},
  {id:'ladakh',n:'Leh-Ladakh',s:'Ladakh',st:'Ladakh',g:'top',d:'High-altitude desert, monasteries and clear mountain lakes.',se:'Jun–Sep',mo:[6,7,8,9],c:4500,q:'Leh, Ladakh'},
  {id:'udaipur',n:'Udaipur',s:'Rajasthan',st:'Rajasthan',g:'top',d:'The City of Lakes, with palaces reflected in calm water.',se:'Oct–Mar',mo:[10,11,12,1,2,3],c:3500,q:'Udaipur, Rajasthan'},
  {id:'rishikesh',n:'Rishikesh',s:'Uttarakhand',st:'Uttarakhand',g:'top',d:'A yoga town on the Ganga, with river rafting nearby.',se:'Sep–Apr',mo:[9,10,11,12,1,2,3,4],c:2500,q:'Rishikesh, Uttarakhand'},
  {id:'andaman',n:'Andaman Islands',s:'Andaman & Nicobar',st:'Andaman & Nicobar',g:'top',d:'Clear water, coral reefs and quiet beaches.',se:'Oct–May',mo:[10,11,12,1,2,3,4,5],c:6000,q:'Havelock Island, Andaman'},
  // UNESCO World Heritage sites
  {id:'taj-mahal',n:'Taj Mahal',s:'Agra, Uttar Pradesh',st:'Uttar Pradesh',g:'unesco',d:'White marble mausoleum built by Shah Jahan, a Mughal-era icon.',se:'Oct–Mar',mo:[10,11,12,1,2,3],c:3000,q:'Taj Mahal, Agra'},
  {id:'hampi',n:'Hampi',s:'Karnataka',st:'Karnataka',g:'unesco',d:'Ruins of the Vijayanagara capital among boulder-covered hills.',se:'Oct–Feb',mo:[10,11,12,1,2],c:2200,q:'Hampi, Karnataka'},
  {id:'ajanta',n:'Ajanta Caves',s:'Maharashtra',st:'Maharashtra',g:'unesco',d:'Rock-cut Buddhist caves known for ancient wall paintings.',se:'Oct–Mar',mo:[10,11,12,1,2,3],c:2000,q:'Ajanta Caves, Maharashtra'},
  {id:'konark',n:'Konark Sun Temple',s:'Odisha',st:'Odisha',g:'unesco',d:'A 13th-century temple built as a giant chariot of the Sun god.',se:'Oct–Feb',mo:[10,11,12,1,2],c:2200,q:'Konark Sun Temple, Odisha'},
  {id:'khajuraho',n:'Khajuraho Temples',s:'Madhya Pradesh',st:'Madhya Pradesh',g:'unesco',d:'Medieval temples famous for detailed stone sculpture.',se:'Oct–Mar',mo:[10,11,12,1,2,3],c:2200,q:'Khajuraho Group of Monuments'},
  {id:'red-fort',n:'Red Fort',s:'Delhi',st:'Delhi',g:'unesco',d:'Red sandstone Mughal fort in the heart of Old Delhi.',se:'Oct–Mar',mo:[10,11,12,1,2,3],c:3000,q:'Red Fort, Delhi'},
  // More places
  {id:'pandharpur',n:'Pandharpur',s:'Maharashtra',st:'Maharashtra',g:'more',d:'Home of the Vitthal temple on the Chandrabhaga river.',se:'Oct–Feb',mo:[10,11,12,1,2],c:1500,q:'Vitthal Rukmini Temple, Pandharpur'},
  {id:'mysuru',n:'Mysuru',s:'Karnataka',st:'Karnataka',g:'more',d:'A palace city, lit up during Dasara.',se:'Oct–Mar',mo:[10,11,12,1,2,3],c:2500,q:'Mysore Palace, Karnataka'},
  {id:'amritsar',n:'Amritsar',s:'Punjab',st:'Punjab',g:'more',d:'The Golden Temple and its community kitchen.',se:'Oct–Mar',mo:[10,11,12,1,2,3],c:2500,q:'Golden Temple, Amritsar'},
  {id:'darjeeling',n:'Darjeeling',s:'West Bengal',st:'West Bengal',g:'more',d:'Tea gardens and Himalayan views.',se:'Mar–May, Oct–Nov',mo:[3,4,5,10,11],c:3000,q:'Darjeeling, West Bengal'},
  {id:'spiti',n:'Spiti Valley',s:'Himachal Pradesh',st:'Himachal Pradesh',g:'more',d:'Remote mountain villages and old monasteries.',se:'Jun–Sep',mo:[6,7,8,9],c:3500,q:'Spiti Valley, Himachal Pradesh'},
  {id:'kutch',n:'Rann of Kutch',s:'Gujarat',st:'Gujarat',g:'more',d:'A white salt desert, best seen during winter.',se:'Nov–Feb',mo:[11,12,1,2],c:3500,q:'Rann of Kutch, Gujarat'}
];

// Photos load from the lead image of each Wikipedia article.
const WIKI = {'jaipur':'Hawa_Mahal','varanasi':'Dashashwamedh_Ghat','kerala-backwaters':'Kerala_backwaters','goa':'Fort_Aguada','ladakh':'Pangong_Tso','udaipur':'City_Palace,_Udaipur','rishikesh':'Lakshman_Jhula','andaman':'Radhanagar_Beach','taj-mahal':'Taj_Mahal','hampi':'Hampi','ajanta':'Ajanta_Caves','konark':'Konark_Sun_Temple','khajuraho':'Khajuraho_Group_of_Monuments','red-fort':'Red_Fort'};
function failPhoto(img) {
  const frame = img.parentNode;
  img.remove();
  if (frame) frame.classList.add('noimg');
}

function loadPhoto(cardEl) {
  const img = cardEl.querySelector('img');
  if (!img) return;
  const title = img.dataset.wiki;
  if (!title) { failPhoto(img); return; }
  fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(title))
    .then(r => { if (!r.ok) throw 0; return r.json(); })
    .then(j => {
      const u = j.thumbnail && j.thumbnail.source;
      if (!u) throw 0;
      img.addEventListener('load', () => img.classList.add('loaded'), { once: true });
      img.addEventListener('error', () => failPhoto(img), { once: true });
      img.src = u.replace(/\/\d+px-/, '/500px-');
    })
    .catch(() => failPhoto(img));
}

const $ = s => document.querySelector(s);
const inr = n => '₹' + n.toLocaleString('en-IN');
const mapUrl = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
const fine = matchMedia('(pointer:fine)').matches;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- Saved places (localStorage, safe if blocked) ----------
let saved = [];
try { saved = JSON.parse(localStorage.getItem('humsafar-trip')) || []; } catch (e) { saved = []; }
const persist = () => { try { localStorage.setItem('humsafar-trip', JSON.stringify(saved)); } catch (e) {} };

// ---------- Render ----------
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
const heartLabel = p => saved.includes(p.id) ? `Remove ${p.n} from My Trip` : `Save ${p.n} to My Trip`;
const heart = p => `<button class="heart${saved.includes(p.id) ? ' on' : ''}" data-save="${p.id}" aria-label="${heartLabel(p)}" aria-pressed="${saved.includes(p.id)}">${HEART}</button>`;

const card = (p, i) => `
<article class="card rv" style="transition-delay:${(i % 4) * 80}ms" data-id="${p.id}">
  <div class="frame" data-name="${p.n}">
    <img alt="${p.n}, ${p.s}" data-wiki="${WIKI[p.id] || ''}" decoding="async">
    <span class="stamp">SAVED</span>
  </div>
  ${heart(p)}
  <div class="body">
    <p class="meta">${p.s}</p>
    <h3>${p.n}</h3>
    <p class="season">Best time: ${p.se}</p>
    <p>${p.d}</p>
    <div class="row"><span class="cost">About ${inr(p.c)}/day</span>
    <a class="maps" target="_blank" rel="noopener" href="${mapUrl(p.q)}">View on Maps</a></div>
  </div>
</article>`;

const item = p => `
<li class="rv" data-id="${p.id}">
  <div class="info"><strong>${p.n}</strong><span>${p.s} · Best time: ${p.se} · About ${inr(p.c)}/day</span></div>
  <a class="maps" target="_blank" rel="noopener" href="${mapUrl(p.q)}">View on Maps</a>${heart(p)}
</li>`;

const by = g => PLACES.filter(p => p.g === g);
$('#gTop').innerHTML = by('top').map(card).join('');
$('#gUnesco').innerHTML = by('unesco').map(card).join('');
$('#gMore').innerHTML = by('more').map(item).join('');

// Photos load as cards approach the viewport
const photoIO = 'IntersectionObserver' in window
  ? new IntersectionObserver((es, o) => es.forEach(e => {
      if (e.isIntersecting) { o.unobserve(e.target); loadPhoto(e.target); }
    }), { rootMargin: '300px 0px' })
  : null;
document.querySelectorAll('.card').forEach(c => photoIO ? photoIO.observe(c) : loadPhoto(c));

function renderTrip() {
  const list = PLACES.filter(p => saved.includes(p.id));
  $('#tripList').innerHTML = list.length
    ? list.map(p => `<li><strong>${p.n}<small>${p.s} · Best time: ${p.se}</small></strong><span>${inr(p.c)}/day</span>${heart(p)}</li>`).join('')
    : '<li class="empty">Nothing saved yet. Tap a heart to add a place.</li>';
  const sum = list.reduce((t, p) => t + p.c, 0);
  $('#total').textContent = list.length ? `${list.length} place${list.length > 1 ? 's' : ''} saved · about ${inr(sum)} for one day at each` : '';
  const b = $('#badge'); b.textContent = saved.length; b.classList.add('pop'); setTimeout(() => b.classList.remove('pop'), 300);
  document.querySelectorAll('[data-save]').forEach(h => {
    const place = PLACES.find(p => p.id === h.dataset.save);
    const on = saved.includes(h.dataset.save);
    h.classList.toggle('on', on); h.setAttribute('aria-pressed', on);
    if (place) h.setAttribute('aria-label', heartLabel(place));
  });
}

// ---------- Save / unsave with passport-stamp ----------
document.addEventListener('click', e => {
  const h = e.target.closest('[data-save]');
  if (!h) return;
  const id = h.dataset.save;
  const adding = !saved.includes(id);
  saved = adding ? [...saved, id] : saved.filter(x => x !== id);
  persist(); renderTrip();
  const cardEl = h.closest('.card'), frame = cardEl && cardEl.querySelector('.frame');
  if (adding && frame) { frame.classList.remove('stamping'); void frame.offsetWidth; frame.classList.add('stamping'); }
});

$('#req').addEventListener('click', () => {
  $('#msg').textContent = saved.length
    ? `Request noted for ${saved.length} place${saved.length > 1 ? 's' : ''}. This is a demo, so nothing is sent.`
    : 'Save at least one place first, then request your trip.';
});

// ---------- Scroll reveal ----------
const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), {threshold:.12});
document.querySelectorAll('.rv').forEach(el => io.observe(el));

// ---------- Cursor, hero parallax, image tilt (mouse devices only) ----------
if (fine && !calm) {
  document.documentElement.classList.add('has-cursor');
  const dot = $('.cursor-dot'), ring = $('.cursor-ring');
  let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
  document.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    dot.style.transform = `translate(${mx}px,${my}px)`;
    document.querySelectorAll('.shape').forEach(s => {
      const d = +s.dataset.depth;
      s.style.transform = `translate(${(mx / innerWidth - .5) * d}px,${(my / innerHeight - .5) * d}px)`;
    });
  });
  (function loop() {
    rx += (mx - rx) * .16; ry += (my - ry) * .16;
    ring.style.transform = `translate(${rx}px,${ry}px)`;
    requestAnimationFrame(loop);
  })();
  document.addEventListener('mouseover', e => ring.classList.toggle('big', !!e.target.closest('a,button,.card,.list li')));
  document.querySelectorAll('.card .frame').forEach(f => {
    f.addEventListener('mousemove', e => {
      const r = f.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      f.style.transform = `perspective(700px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg)`;
    });
    f.addEventListener('mouseleave', () => f.style.transform = '');
  });
}

renderTrip();

// ---------- Filter places (state / cost / best month) ----------
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const COST_OPTIONS = [
  {v:'', t:'Any cost'},
  {v:'low', t:'Under ₹2,500/day'},
  {v:'mid', t:'₹2,500–₹4,000/day'},
  {v:'high', t:'Over ₹4,000/day'},
];
const STATE_OPTIONS = [{v:'', t:'All states'}, ...[...new Set(PLACES.map(p => p.st))].sort().map(st => ({v:st, t:st}))];
const MONTH_OPTIONS = [{v:'', t:'Any month'}, ...MONTHS.map((m, i) => ({v:String(i + 1), t:m}))];

const filterValues = {state:'', cost:'', month:''};
const filterFields = [];

function syncFilterField(f) {
  const selected = Math.max(0, f.options.findIndex(o => o.v === f.value));
  f.items.forEach((li, i) => {
    li.setAttribute('aria-selected', String(i === selected));
    li.classList.toggle('active', f.open && i === f.active);
  });
  f.valueEl.textContent = f.options[selected].t;
  f.btn.setAttribute('aria-expanded', String(f.open));
  f.menu.hidden = !f.open;
  if (f.open) f.btn.setAttribute('aria-activedescendant', f.items[f.active].id);
  else f.btn.removeAttribute('aria-activedescendant');
  if (f.open) f.items[f.active].scrollIntoView({block:'nearest'});
}

function closeFilter(f, refocus) {
  if (!f.open) return;
  f.open = false;
  syncFilterField(f);
  if (refocus) f.btn.focus();
}

function closeAllFilters() { filterFields.forEach(f => closeFilter(f, false)); }

function openFilter(f) {
  closeAllFilters();
  f.open = true;
  const selected = f.options.findIndex(o => o.v === f.value);
  f.active = selected >= 0 ? selected : 0;
  syncFilterField(f);
}

function moveFilterActive(f, i) {
  const n = f.items.length;
  f.active = ((i % n) + n) % n;
  syncFilterField(f);
}

function chooseFilter(f, i) {
  f.value = f.options[i].v;
  filterValues[f.key] = f.value;
  f.active = i;
  closeFilter(f, true);
  applyFilters();
}

function initFilter(idBase, key, options) {
  const btn = $('#' + idBase), menu = $('#' + idBase + 'Menu'), valueEl = $('#' + idBase + 'Value');
  btn.setAttribute('role', 'combobox');
  btn.setAttribute('aria-autocomplete', 'none');
  const items = options.map((o, i) => {
    const li = document.createElement('li');
    li.id = menu.id + '-opt-' + i;
    li.setAttribute('role', 'option');
    li.dataset.i = String(i);
    li.textContent = o.t;
    menu.appendChild(li);
    return li;
  });
  const f = {key, options, items, value:'', active:0, open:false, btn, menu, valueEl};
  filterFields.push(f);
  syncFilterField(f);

  btn.addEventListener('click', () => f.open ? closeFilter(f, false) : openFilter(f));
  btn.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!f.open) openFilter(f);
      else moveFilterActive(f, f.active + (e.key === 'ArrowDown' ? 1 : -1));
    } else if (f.open && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      chooseFilter(f, f.active);
    } else if (f.open && e.key === 'Home') {
      e.preventDefault(); moveFilterActive(f, 0);
    } else if (f.open && e.key === 'End') {
      e.preventDefault(); moveFilterActive(f, f.items.length - 1);
    } else if (f.open && e.key === 'Escape') {
      e.preventDefault(); closeFilter(f, true);
    }
  });
  menu.addEventListener('click', e => {
    const li = e.target.closest('li[role="option"]');
    if (li) chooseFilter(f, +li.dataset.i);
  });
  menu.addEventListener('mousemove', e => {
    const li = e.target.closest('li[role="option"]');
    if (li && +li.dataset.i !== f.active) moveFilterActive(f, +li.dataset.i);
  });
  return f;
}

const costBucket = c => c < 2500 ? 'low' : c <= 4000 ? 'mid' : 'high';
function matchesFilters(p) {
  if (filterValues.state && p.st !== filterValues.state) return false;
  if (filterValues.cost && costBucket(p.c) !== filterValues.cost) return false;
  if (filterValues.month && !p.mo.includes(+filterValues.month)) return false;
  return true;
}

function applyFilters() {
  const active = !!(filterValues.state || filterValues.cost || filterValues.month);
  const visible = new Set(PLACES.filter(matchesFilters).map(p => p.id));
  let shown = 0;
  document.querySelectorAll('#gTop .card, #gUnesco .card, #gMore > li').forEach(el => {
    const on = visible.has(el.dataset.id);
    el.hidden = !on;
    if (on) shown++;
  });
  [['#gTop', '#top-sites'], ['#gUnesco', '#unesco'], ['#gMore', '#more']].forEach(([grid, sec]) => {
    const parent = $(sec);
    const empty = !$(grid).querySelector(':scope > :not([hidden])');
    let note = parent.querySelector('.no-match');
    if (empty) {
      if (!note) { note = document.createElement('p'); note.className = 'no-match'; note.textContent = 'No places match these filters here.'; parent.appendChild(note); }
    } else if (note) note.remove();
  });
  $('#fCount').textContent = active ? `Showing ${shown} of ${PLACES.length} places` : '';
}

initFilter('fState', 'state', STATE_OPTIONS);
initFilter('fCost', 'cost', COST_OPTIONS);
initFilter('fMonth', 'month', MONTH_OPTIONS);

document.addEventListener('pointerdown', e => { if (!e.target.closest('.field')) closeAllFilters(); });
document.addEventListener('keydown', e => { if (e.key === 'Tab') closeAllFilters(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && filterFields.some(f => f.open)) {
    const open = filterFields.find(f => f.open);
    closeFilter(open, true);
  }
});

$('#fClear').addEventListener('click', () => {
  filterFields.forEach(f => { f.value = ''; f.active = 0; filterValues[f.key] = ''; syncFilterField(f); });
  closeAllFilters();
  applyFilters();
});
applyFilters();
