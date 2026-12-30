/* The design/build comparison and the video dates. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const T = { idle: 'Same email? Look closely before you press.', found: 'Three differences: the logo moved, a line got cut, the button is the wrong colour.', done: 'Now they match. I still read it once more.', go: ['Compare them', 'Fix them', 'Start again'] };

/* 1 ink, 2 green, 3 grey */
const A = ['2220000000333', '', '2222222222222', '2222222220022', '2222222220022', '2221222221222', '2111112111112', '', '1111111111000', '', '1111111000000', '', '3333333333333', '', '2222200000000', '2222200000000'];
const B = A.slice(); B[0] = '0022200000333'; B[10] = '1110000000000'; B[14] = B[15] = '1111100000000';
const C = { 1: '#121417', 2: '#00A878', 3: '#c6cbd0' }, boxes = [[0, 0, 5, 1], [0, 10, 7, 1], [0, 14, 5, 2]];
const px = rows => rows.map((r, y) => [...r].map((c, x) => c === '0' ? '' : `<rect x="${x + .07}" y="${y + .07}" width=".86" height=".86" rx=".18" fill="${C[c]}"/>`).join('')).join('');
const a = $('#cmpA'), b = $('#cmpB'), go = $('#cmpGo');
if (go) {
  [a, b].forEach(s => s.setAttribute('viewBox', '-1.4 -1.4 15.8 18.8'));
  a.innerHTML = px(A);
  let step = 0;
  const show = () => {
    b.innerHTML = px(step === 2 ? A : B) + boxes.map(([x, y, w, h]) => `<rect class="box" x="${x - .28}" y="${y - .28}" width="${w + .56}" height="${h + .56}" rx=".4"/>`).join('');
    $('#cmp').classList.toggle('found', step === 1);
    $('#cmpSay').textContent = [T.idle, T.found, T.done][step]; go.textContent = T.go[step];
  };
  go.addEventListener('click', () => { step = (step + 1) % 3; show(); }); show();
}

document.querySelectorAll('[data-live]').forEach(f => {
  const d = new Date(f.dataset.live), v = f.querySelector('video');
  if (new Date() < d) {
    v.removeAttribute('src'); v.controls = false;
    const s = document.createElement('span'); s.className = 'soon';
    s.textContent = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' }); f.append(s);
  } else v.addEventListener('play', () => document.querySelectorAll('.reel video').forEach(o => o !== v && o.pause()));
});
})();
