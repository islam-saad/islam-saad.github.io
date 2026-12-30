/* Islam Saad portfolio. Plain JavaScript, one block per part of the page. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
$('#yr').textContent = new Date().getFullYear();

/* ---------- Logo and pixel shapes ("2" marks an accent pixel) ---------- */
const LOGO = [[36,69],[36,91],[36,113],[36,135],[36,157],[102,25],[124,25],[146,25],[80,47],[80,69],[102,91],[124,91],[146,113],[146,135],[80,157],[102,157],[124,157]];
$$('[data-logo]').forEach(g => { g.innerHTML = LOGO.concat([[36,25]]).map(([x, y], i) => `<rect x="${x}" y="${y}" width="19" height="19" rx="4"${i === 17 ? ' class="dot"' : ''}/>`).join(''); });
const SHAPES = {

  mail: ['1111111111112','1100000000011','1010000000101','1001000001001','1000100010001','1000011100001','1000000000001','1000000000001','1111111111111'],
  clm: ['1111111111111','1000000000001','1000000000201','1000000000201','1000001000201','1000001000201','1010001000201','1010001000201','1111111111111'],
  banners: ['1111111111111','1022200000001','1111111111111','0000000000000','1111111101111','1000000101001','1011100101001','1000000101221','1022200101001','1000000101001','1111111101111'],
  landing: ['1111111111111','1010100000001','1111111111111','1000000000001','1011111110001','1011110000001','1000000000001','1022222000001','1000000000001','1111111111111'],
  app: ['01111110','10000001','10110001','10000001','10222201','10000001','10111001','10000001','11111111','11100111','01111110']
};
function cells(name) {
  if (name === 'logo') return LOGO.map(([x, y]) => ({ x: x / 22, y: y / 22, a: 0 })).concat([{ x: 36 / 22, y: 25 / 22, a: 1 }]);
  const o = []; SHAPES[name].forEach((r, y) => [...r].forEach((c, x) => { if (c !== '0') o.push({ x, y, a: c === '2' ? 1 : 0 }); })); return o;
}

/* ---------- Pixels ----------
   A shape is a list of cells on a grid. Every pixel owns one cell, so two never sit on top of each other.
   To change shape, a pixel closes where it is and another opens in its own cell, like an airport board. */
const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, io = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
const rnd = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
function fit(name, b) {
  const c = cells(name), xs = c.map(p => p.x), ys = c.map(p => p.y), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 + 1, h = Math.max(...ys) - y0 + 1;
  const u = Math.min(b.w / w, b.h / h), ox = b.x + (b.w - w * u) / 2 + u / 2, oy = b.y + (b.h - h * u) / 2 + u / 2;
  return c.map(p => ({ x: ox + (p.x - x0) * u, y: oy + (p.y - y0) * u, s: u * 19 / 22, a: p.a })).sort((p, q) => p.x - q.x || p.y - q.y);
}
const sq = (x, X, Y, s, col) => { if (s <= .2) return; x.fillStyle = col; x.beginPath(); x.roundRect(X - s / 2, Y - s / 2, s, s, s * 4 / 19); x.fill(); };
/* when(X, Y) says how far into the change this spot of the screen flips */
function morph(x, A, B, t, ca, cb, when, near) {
  const put = (o, k, grow) => {
    let s = o.s * grow, col = o.a ? k[1] : k[0]; if (grow <= 0) return;
    if (near && t === 0) { const d = Math.hypot(o.x - near.x, o.y - near.y) / (o.s * 2.4); if (d < 1) { s *= .72 + .28 * d; col = k[1]; } }
    sq(x, o.x, o.y, s, col);
  };
  if (t < 1) for (const o of A) put(o, ca, 1 - io(cl((t - when(o.x, o.y) + .02) / .13)));
  if (t > 0) for (const o of B) put(o, cb, io(cl((t - when(o.x, o.y) - .2) / .14)));
}

/* Opening film: background, headline and pixels all follow the scroll position */
const SCENES = [
  { shape: 'logo', bg: '#00A878', fg: '#121417', word: '#ffffff', px: ['#ffffff', '#121417'] },
  { shape: 'mail', bg: '#1F2A6B', fg: '#ffffff', word: '#FFC93C', px: ['#ffffff', '#FFC93C'] },
  { shape: 'clm', bg: '#121417', fg: '#ffffff', word: '#19D39E', px: ['#ffffff', '#19D39E'] },
  { shape: 'banners', bg: '#FFC93C', fg: '#121417', word: '#B3260A', px: ['#121417', '#FF5A36'] },
  { shape: 'landing', bg: '#ffffff', fg: '#121417', word: '#00805B', px: ['#1F2A6B', '#00A878'] },
  { shape: 'app', bg: '#FF5A36', fg: '#121417', word: '#ffffff', px: ['#ffffff', '#121417'] }
];
const film = (() => {
  const cv = $('#stage'), x = cv.getContext('2d'), hero = $('.hero'), links = $$('.hero h1 a'), mouse = { x: -999, y: -999 };
  /* plain words of the headline can dim while the active one stays lit */
  [...$('.hero h1').childNodes].forEach(n => { if (n.nodeType === 3 && n.data.trim()) { const s = document.createElement('span'); s.className = 't'; s.textContent = n.data; n.replaceWith(s); } });
  let W = 0, H = 0, shapes = [], cols = 0, T = 0, rows = 0, scene = -1, at = -1;
  function size() {
    const k = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * k; cv.height = H * k; x.setTransform(k, 0, 0, k, 0, 0);
    const text = $('.hero-text').getBoundingClientRect(), top = $('.film').getBoundingClientRect().top, wide = W > 900;
    const b = wide ? { x: W * .56, y: H * .16, w: W * .38, h: H * .7 } : { x: W * .1, y: 76, w: W * .8, h: Math.max(90, text.top - top - 76 - 24) };
    shapes = SCENES.map(s => fit(s.shape, b)); cols = wide ? 14 : 7; T = W / cols; rows = Math.ceil(H / T); at = -1; draw(last);
  }
  let last = 0;
  function draw(p) {
    last = p; const f = p * (SCENES.length - 1), i = Math.min(SCENES.length - 2, Math.floor(f)), t = cl((f - i - .38) / .62), A = SCENES[i], B = SCENES[i + 1];
    x.fillStyle = A.bg; x.fillRect(0, 0, W, H);
    if (t > 0) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const u = io(cl((t - ((c / cols) * .3 + ((rows - r) / rows) * .3 + rnd(c * 7 + r * 31 + i * 97) * .1)) / .3)); if (!u) continue;
      const s = T * u, full = u > .985; x.fillStyle = B.bg; x.beginPath(); full ? x.rect(c * T - .5, r * T - .5, T + 1, T + 1) : x.roundRect(c * T + (T - s) / 2, r * T + (T - s) / 2, s, s, s * 4 / 19); x.fill();
    }
    morph(x, shapes[i], shapes[i + 1], t, A.px, B.px, (X, Y) => X / W * .3 + (1 - Y / H) * .3 + .04, mouse);
    const n = t > .32 ? i + 1 : i;
    if (n !== scene) {
      scene = n; const S = SCENES[n]; hero.style.setProperty('--hb', S.bg); hero.style.setProperty('--hf', S.fg); hero.style.setProperty('--hw', S.word);
      hero.classList.toggle('play-on', n > 0); links.forEach((l, k) => l.classList.toggle('on', k === n - 1));
    }
  }
  cv.parentElement.addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); mouse.x = e.clientX - b.left; mouse.y = e.clientY - b.top; if (e.pointerType === 'mouse') draw(last); });
  return { size, draw, get scene() { return SCENES[Math.max(0, scene)]; } };
})();
film.size(); film.draw(0); document.fonts.ready.then(film.size); addEventListener('resize', film.size);

/* Small mark in the header: takes the shape of the section on screen */
const mini = (() => {
  const cv = $('#mini'), x = cv.getContext('2d'), k = Math.min(devicePixelRatio || 1, 2), W = 46, H = 42; cv.width = W * k; cv.height = H * k; x.setTransform(k, 0, 0, k, 0, 0);
  const box = { x: 1, y: 1, w: W - 2, h: H - 2 }; let from = 'logo', to = 'logo', col = ['#ffffff', '#121417'], raf = 0, t0 = 0;
  const paint = t => { x.clearRect(0, 0, W, H); morph(x, fit(from, box), fit(to, box), t, col, col, X => .05 + X / W * .55); };
  function run(n) { const t = cl((n - t0) / 520); paint(t); if (t < 1) raf = requestAnimationFrame(run); else { raf = 0; from = to; paint(0); } }
  paint(0);
  return { set(name, c) { const same = c.join() === col.join(); col = c; if (name !== to) { from = to; to = name; if (calm) { from = to; paint(0); } else { cancelAnimationFrame(raf); t0 = performance.now(); raf = requestAnimationFrame(run); } } else if (!same && !raf) paint(0); } };
})();

/* ---------- Mailer switches ---------- */
{
  const mail = $('#mail'), note = $('#mailNote'), base = note.textContent;
  const say = {
    mobile: 'At phone width the two columns stack and the button fills the row, so a thumb can’t miss it.',
    dark: 'I pick the dark colours myself. If I don’t, the inbox picks them for me.',
    noimg: 'Many inboxes hide images first. The message and the button still work without them.',
    tables: 'Every outline is a table. That’s what keeps the layout standing in classic Outlook.'
  };
  $$('[data-mail]').forEach(b => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true', k = b.dataset.mail;
    b.setAttribute('aria-pressed', on); mail.classList.toggle(k, on);
    const last = on ? k : ($('[data-mail][aria-pressed=true]') || { dataset: {} }).dataset.mail;
    note.textContent = last ? say[last] : base;
  }));
}

/* ---------- CLM deck ---------- */
{
  const box = $('#slides'), sl = $$('.sl', box), local = $('#local'), refs = $('#refs'); let at = -1, week = '4';
  local.innerHTML = sl.map((s, i) => `<button type="button" aria-label="Slide ${i + 1}"><i></i></button>`).join('');
  const dots = $$('button', local), go = i => box.scrollTo({ left: Math.max(0, Math.min(sl.length - 1, i)) * box.clientWidth, behavior: calm ? 'auto' : 'smooth' });
  const bars = $$('#bars i');
  function chart(on) { bars.forEach((b, i) => { const v = +b.dataset.v.split(',').find(p => p.startsWith(week + ':')).split(':')[1]; b.textContent = v + '%'; b.style.transitionDelay = i * .18 + 's'; b.style.transform = on ? `translateY(${100 - v * 1.25}%)` : 'translateY(100%)'; }); }
  function enter(i) { if (i === at) return; at = i; dots.forEach((d, n) => d.setAttribute('aria-current', n === i)); sl.forEach((s, n) => s.classList.toggle('in', n === i)); chart(i === 1); }
  dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
  $$('[data-go]').forEach(b => b.addEventListener('click', () => go(at + +b.dataset.go)));
  box.addEventListener('scroll', () => enter(Math.round(box.scrollLeft / box.clientWidth)), { passive: true });
  box.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); go(at + d); } });
  $$('[data-week]').forEach(b => b.addEventListener('click', () => { week = b.dataset.week; $$('[data-week]').forEach(o => o.setAttribute('aria-pressed', o === b)); chart(true); }));
  const opener = $('.ref');
  $$('[data-ref]').forEach(b => b.addEventListener('click', () => { refs.hidden = !refs.hidden; (refs.hidden ? opener : $('button', refs)).focus(); }));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !refs.hidden) { refs.hidden = true; opener.focus(); } });
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { enter(0); o.disconnect(); } }, { threshold: .4 }).observe(box);
  addEventListener('resize', () => { if (at > 0) box.scrollLeft = at * box.clientWidth; });
}

/* ---------- Banners ---------- */
{
  const ads = $('#ads'), play = () => { ads.classList.remove('run'); void ads.offsetWidth; ads.classList.add('run'); };
  $('#replay').addEventListener('click', play);
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { play(); o.disconnect(); } }, { threshold: .4 }).observe($('.mpu', ads));
}

/* ---------- Registration form ---------- */
{
  const f = $('#reg'), el = id => document.getElementById(id), touched = new Set();
  const rule = {
    fn: v => v.trim().length > 1 ? '' : 'Write your name as it should appear on the badge.',
    em: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Check the email, it needs an @ and a domain.',
    sp: v => v ? '' : 'Choose your specialty.',
    ok: () => el('ok').checked ? '' : 'Tick the box to register.'
  };
  const check = id => { const m = rule[id](el(id).value), box = el(id).closest('.fld'); el(id + '-e').textContent = m; box.classList.toggle('bad', !!m); box.classList.toggle('good', !m); el(id).setAttribute('aria-invalid', !!m); return !m; };
  const px = el('badgePx').getContext('2d');
  const tint = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  function badge() {
    const name = el('fn').value.trim(); el('bName').textContent = name || 'Your name'; el('bRole').textContent = el('sp').value || (document.documentElement.dataset.brand === 'other' ? 'Your role' : 'Your specialty');
    /* the pattern is drawn from the letters of the name */
    let h = 7; for (const ch of name) h = (h * 31 + ch.codePointAt(0)) >>> 0;
    px.clearRect(0, 0, 300, 60);
    for (let x = 0; x < 20; x++) for (let y = 0; y < 4; y++) { h = (h * 1103515245 + 12345) >>> 0; const r = (h >>> 16) % 7; if (name ? r < 4 : y === 3) { px.fillStyle = name && r === 0 ? tint('--sun') : tint('--navy'); px.beginPath(); px.roundRect(x * 15, y * 15, 12.5, 12.5, 2.6); px.fill(); } }
  }
  Object.keys(rule).forEach(id => { el(id).setAttribute('aria-describedby', id + '-e'); el(id).addEventListener('blur', () => { if (el(id).value || touched.has(id)) { touched.add(id); check(id); } }); ['input', 'change'].forEach(ev => el(id).addEventListener(ev, () => { badge(); if (touched.has(id)) check(id); })); });
  f.addEventListener('submit', e => { e.preventDefault(); const bad = Object.keys(rule).filter(id => { touched.add(id); return !check(id); }); if (bad.length) { el('done').textContent = ''; el(bad[0]).focus(); return; } el('done').textContent = `You’re in, ${el('fn').value.trim().split(/\s+/)[0]}. Sleep well on Sunday.`; });
  badge();
}

/* ---------- Live poll ---------- */
{
  const O = ['The alarm', 'The inbox', 'The first meeting', 'Remembering the password'], v = [0, 0, 0, 0], lean = [.2, .34, .3, .16]; let mine = -1, timer = 0;
  const opts = $('#opts'), res = $('#res'), fx = $('#fx');
  opts.innerHTML = O.map(o => `<button type="button" aria-pressed="false">${o}</button>`).join('');
  res.innerHTML = O.map(o => `<div class="row"><span><b>${o}</b><em></em></span><u></u></div>`).join('');
  const rows = $$('.row', res);
  function paint() { const t = v.reduce((a, b) => a + b, 0); $('#total').textContent = t; rows.forEach((r, i) => { const p = t ? Math.round(v[i] / t * 100) : 0; $('em', r).textContent = p + '%'; $('u', r).style.width = p + '%'; r.classList.toggle('me', i === mine); }); }
  function burst() { if (calm) return; const c = ['#00A878', '#FF5A36', '#FFC93C', '#fff']; for (let i = 0; i < 16; i++) { const d = document.createElement('i'); d.style.cssText = `left:${10 + Math.random() * 80}%;background:${c[i % 4]};--dx:${Math.random() * 90 - 45}px;animation-delay:${Math.random() * .4}s`; d.addEventListener('animationend', () => d.remove()); fx.append(d); } }
  function crowd() { let r = Math.random(), i = 0; while (r > lean[i] && i < 3) r -= lean[i++]; v[i]++; paint(); }
  $$('button', opts).forEach((b, i) => b.addEventListener('click', () => {
    if (mine >= 0) v[mine]--; mine = i; v[i]++; $$('button', opts).forEach((o, n) => o.setAttribute('aria-pressed', n === i));
    $('#voted').textContent = 'Vote sent. Look at the big screen.'; paint(); burst();
    if (!timer) { let n = 0; timer = setInterval(() => { crowd(); if (++n > 58) clearInterval(timer); }, 130); }
  }));
  paint();
}

/* ---------- Two demo brands, one set of code ---------- */
{
  const ALT = {
    '.inbox-bar': '<b>Mondavia Coffee</b><span>Your Monday has a new roast</span>', '.m-inn': '(coffee, actually)', '.m-alt': 'Sunrise over a very full cup',
    '.m-copy h3': 'Half of all Mondays start without coffee', '.m-copy p:nth-of-type(1)': 'Hi Mona,', '.m-copy p:nth-of-type(2)': 'The new Monday roast ships every Sunday evening, so it’s on your desk before the first meeting is.',
    '.m-btn a': 'See the new range', '.m-two td:nth-child(1)': '<b>One bag</b>Every Sunday', '.m-two td:nth-child(2)': '<b>Free delivery</b>before 10 am', '.m-foot': 'Mondavia Coffee does not exist either. Side effects may include finishing things. <u>Unsubscribe from Mondays</u>',
    '.mailer .where': 'I send campaigns like this through Salesforce Marketing Cloud, Marketo, Brevo and Mailchimp.',
    '.clm .piece-text p:not(.where)': 'The same deck, now for a sales team selling to cafés. Swipe it, change the season on the chart, open the sources.', '.clm .where': 'It runs on an iPad with no signal, so nobody has to ask for the wifi password.',
    '.s1 p': 'The spring range for cafés', '.s2 h3 span': 'The Monday roast sells before noon', '[data-week="4"]': 'Winter', '[data-week="12"]': 'Summer', '.bars>div:nth-child(1) b': 'Monday roast', '.bars>div:nth-child(2) b': 'House blend', '.bars>div:nth-child(3) b': 'Decaf',
    '.s3 h3': 'Orders stay up until Thursday', '.tm': 'Monday roast', '.tc': 'House blend', '.s4 h3': 'Before you order', '.s4 ul': '<li>Do not serve during a 9 am stand-up.</li><li>Stop if customers start to enjoy Mondays.</li><li>Not tested on people who drink tea.</li>', '.refs p': '1. Sales on file. The file is under a coffee cup.',
    '.f2': 'Freshly roasted. Every Sunday.', '.go': 'Shop now',
    '.when': 'Monday 1 February 2027<br>Coffee from 10, obviously', '[for=sp]': 'Role', '#sp': '<option value="">Choose one</option><option>Barista</option><option>Café owner</option><option>Professional drinker</option><option>Night shift</option>',
    '#clm h2': 'Sales decks'
  };
  const h3 = $('.s2 h3'), txt = h3.firstChild, sp = document.createElement('span'); sp.textContent = txt.data; txt.replaceWith(sp);
  const keep = new Map(); let now = 'pharma';
  const api = window.setBrand = m => {
    if (m === now) return; now = m;
    for (const [s, v] of Object.entries(ALT)) $$(s).forEach(el => {
      if (el.matches('h2')) { if (!keep.has(el)) keep.set(el, el.getAttribute('aria-label') || el.textContent); el.dispatchEvent(new CustomEvent('retitle', { detail: m === 'other' ? v : keep.get(el) })); return; }
      if (!keep.has(el)) keep.set(el, el.innerHTML); el.innerHTML = m === 'other' ? v : keep.get(el);
    });
    document.documentElement.dataset.brand = m;
    $('#sp').dispatchEvent(new Event('change')); $('#done').textContent = '';
    $$('#mode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m));
    $('#flip').textContent = m === 'other' ? 'Back to the pharma version' : 'Show me the coffee version';
  };
  $$('#mode button').forEach(b => b.addEventListener('click', () => api(b.dataset.m)));
  $('#flip').addEventListener('click', () => { api(now === 'pharma' ? 'other' : 'pharma'); $('#mailer').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); });
  $('#clm h2').addEventListener('retitle', e => { if (!e.target.dataset.split) e.target.textContent = e.detail; });
}

/* ---------- Scroll ----------
   Nothing here takes over the scrollbar. Every effect is a position: scroll back and it plays back. */
{
  const secs = $$('main > section'), root = document.documentElement, map = { mailer: 'mail', clm: 'clm', banners: 'banners', landing: 'landing', event: 'app' };
  const bg = s => { const v = getComputedStyle(s).backgroundColor; return v === 'rgba(0, 0, 0, 0)' ? 'rgb(255, 255, 255)' : v; };
  const dark = v => { const [r, g, b] = v.match(/\d+/g).map(Number); return r * .3 + g * .59 + b * .11 < 90; };
  const mode = $('#mode');
  /* header colours and shape, demo switch */
  function chrome(vh) {
    const s = secs.find(e => { const b = e.getBoundingClientRect(); return b.top <= 68 && b.bottom > 68; }) || secs[0], hero = s === secs[0];
    const v = hero ? film.scene.bg : bg(s), d = hero ? film.scene.fg === '#ffffff' : dark(v);
    root.style.setProperty('--bar', hero && !calm ? 'transparent' : v); root.style.setProperty('--barf', d ? '#fff' : '#121417'); root.style.setProperty('--barb', d ? '#121417' : '#fff');
    const mid = secs.find(e => { const b = e.getBoundingClientRect(); return b.top <= vh * .45 && b.bottom > vh * .45; }) || secs[0];
    const strong = /255, 255, 255|233, 236, 251|255, 234, 242|255, 231, 224|255, 201, 60|#fff|#FFC93C/i.test(v);
    mini.set(mid === secs[0] ? 'logo' : map[mid.id] || 'logo', d ? ['#ffffff', '#19D39E'] : strong ? ['#121417', '#FF5A36'] : ['#ffffff', '#121417']);
    $('#wa').classList.toggle('up', mid !== secs[0] && mid.id !== 'contact');
    mode.classList.toggle('up', !!map[mid.id] || mid.id === 'outside' && $('#outside').getBoundingClientRect().top > 0);
  }
  if (calm) { const f = () => chrome(innerHeight); addEventListener('scroll', f, { passive: true }); f(); }
  else {
    root.classList.add('moves');
    /* 1. Colour runs through the letters: several colours at once, then each word settles */
    const HUES = { light: ['#FF5A36', '#00A878', '#1F2A6B', '#E0187A', '#00A878'], dark: ['#FF5A36', '#FFC93C', '#19D39E', '#8FA2FF', '#FF9CC2'], green: ['#ffffff', '#FFE27A', '#1F2A6B', '#ffffff', '#FFE27A'], coral: ['#ffffff', '#FFE27A', '#1F2A6B', '#ffffff', '#FFE27A'], sun: ['#B3260A', '#1F2A6B', '#00694B', '#B3260A', '#8A0F4D'] };
    const tone = s => s.matches('.intro,.clm,.contact,.ai') ? 'dark' : s.matches('.career') ? 'green' : s.matches('.event') ? 'coral' : s.matches('.outside') ? 'sun' : 'light';
    const OFF = { light: '#d3d6da', dark: '#3c4148', green: '#ffffff', coral: '#ffffff', sun: '#ffffff' };
    function split(el, text) {
      if (text != null) el.textContent = text; el.dataset.split = 1; const byLetter = el.tagName === 'H2' && !el.closest('.hold');
      el.setAttribute('aria-label', el.textContent.trim()); if (!/^H/.test(el.tagName)) el.removeAttribute('aria-label');
      const walk = n => { if (n.nodeType === 3) { const f = document.createDocumentFragment(); n.data.split(/(\s+)/).forEach(t => { if (!t) return; if (/^\s+$/.test(t)) { f.append(' '); return; } const w = document.createElement('span'); w.className = 'w'; if (byLetter) [...t].forEach(ch => { const l = document.createElement('span'); l.className = 'l'; l.textContent = ch; w.append(l); }); else w.textContent = t; f.append(w); }); n.replaceWith(f); } else [...n.childNodes].forEach(walk); };
      [...el.childNodes].forEach(walk); return $$(byLetter ? '.l' : '.w', el);
    }
    const fills = $$('[data-fill]').map(el => { const s = el.closest('section'), hold = el.classList.contains('hold'), o = { el, t: tone(s), hold, big: el.tagName === 'H2', last: -1, bits: hold ? $$('h2,p', el).flatMap(e => split(e)) : split(el) }; el.addEventListener('retitle', e => { o.bits = split(el, e.detail); o.last = -1; ask(); }); return o; });

    /* 2. Each section grows into the last one as columns of pixels, stacked from the bottom, one per cell */
    const edges = [];
    secs.forEach((s, i) => { const n = secs[i + 1]; if (!i || !n || bg(s) === bg(n)) return; const c = document.createElement('canvas'); c.className = 'edge'; c.setAttribute('aria-hidden', 'true'); s.append(c); edges.push({ s, n, c, x: c.getContext('2d'), last: -1, seed: i * 50 }); });
    function sizeEdges() {
      const k = Math.min(devicePixelRatio || 1, 2);
      edges.forEach(e => { const pad = e.s.classList.contains('intro') ? 150 : parseFloat(getComputedStyle(e.s).paddingBottom); e.w = e.s.clientWidth; e.cols = Math.round(e.w / Math.max(20, Math.min(46, pad / 3.2))); e.t = e.w / e.cols; e.h = e.t * 3; e.c.style.height = e.h + 'px'; e.c.width = e.w * k; e.c.height = e.h * k; e.x.setTransform(k, 0, 0, k, 0, 0); e.last = -1; });
    }
    function drawEdge(e, p) {
      if (Math.abs(p - e.last) < .003) return; e.last = p; const { x, t } = e; x.clearRect(0, 0, e.w, e.h); const col = bg(e.n);
      for (let c = 0; c < e.cols; c++) { const h = 1 + Math.floor((Math.sin(c * .55 + e.seed) + Math.sin(c * .21 + e.seed * 2) + 2) / 4 * 2.6 * (.55 + rnd(c + e.seed) * .6)); for (let r = 0; r < Math.min(3, h); r++) { const u = io(cl((p - r * .26 - rnd(c * 3 + e.seed) * .2) / .28)); sq(x, c * t + t / 2, e.h - r * t - t / 2, t * 19 / 22 * u, col); } }
    }

    /* 3. Pieces settle, logo assembles */
    const settle = $$('.ipad,.phone,.big,.page,.inbox,.ad').map(el => ({ el, last: -1 })), jobs = $$('.jobs details'), hero = secs[0];
    const parts = $$('.contact .mark rect').map((el, i) => ({ el, dx: (i % 6 - 2.5) * 74, dy: -90 - Math.floor(i / 6) * 74, d: i / 18 * .5 })); parts.forEach(q => { q.el.style.transformBox = 'fill-box'; q.el.style.transformOrigin = 'center'; }); $('.contact .mark').style.overflow = 'visible';

    let raf = 0, smooth = 0;
    function frame() {
      raf = 0; const vh = innerHeight, y = scrollY, left = root.scrollHeight - vh - y;
      const prog = (top, from, to) => { const need = top - to * vh; return need <= 0 ? 1 : cl((from * vh - top) / Math.max(1, Math.min((from - to) * vh, (from * vh - top) + left))); };
      /* the film eases towards the scroll position, so a mouse wheel looks as smooth as a trackpad */
      const goal = cl(y / (hero.offsetHeight - vh)); smooth += (goal - smooth) * .16; if (Math.abs(goal - smooth) < .0006) smooth = goal; else ask();
      if (y < hero.offsetHeight) film.draw(smooth); 
      fills.forEach(f => {
        const b = f.el.getBoundingClientRect(); let p;
        if (f.hold) { const s = f.el.parentElement.getBoundingClientRect(); p = cl((vh * .3 - s.top) / (s.height - vh * .95)); } else { if (b.top > vh * 1.1 && f.last === 0) return; p = f.big ? prog(b.top, .94, .42) : prog(b.top, .9, .42); }
        const wave = f.hold ? 7 : f.big ? Math.max(6, Math.round(f.bits.length * .5)) : 6, n = Math.round(p * (f.bits.length + wave)); if (n === f.last) return; f.last = n; const H = HUES[f.t];
        f.bits.forEach((w, i) => { const a = n - i; w.style.color = a <= 0 ? OFF[f.t] : a > wave ? '' : H[Math.floor(i / (f.big ? 1 : 1)) % H.length]; });
      });
      edges.forEach(e => { const b = e.s.getBoundingClientRect().bottom; if (b > -10 && b < vh * 1.3) drawEdge(e, cl((vh * 1.02 - b) / (vh * .5))); });
      settle.forEach(o => { const p = prog(o.el.parentElement.getBoundingClientRect().top, 1, .42), q = 1 - Math.pow(1 - p, 2); if (Math.abs(q - o.last) > .002) { o.last = q; o.el.style.setProperty('--p', q.toFixed(3)); } });
      jobs.forEach(d => d.classList.toggle('lit', d.getBoundingClientRect().top < vh * .62));
      const cp = prog($('.contact').getBoundingClientRect().top, .8, .1);
      parts.forEach(q => { const e = io(cl((cp - q.d) / .5)); q.el.style.transform = `translate(${q.dx * (1 - e)}px,${q.dy * (1 - e)}px) scale(${.3 + .7 * e})`; q.el.style.opacity = e > .02 ? 1 : 0; });
      chrome(vh);
    }
    function ask() { if (!raf) raf = requestAnimationFrame(frame); }
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', () => { sizeEdges(); ask(); });
    document.fonts.ready.then(() => { film.size(); sizeEdges(); ask(); }); sizeEdges(); smooth = cl(scrollY / Math.max(1, hero.offsetHeight - innerHeight)); film.size(); frame();
  }
}
})();
