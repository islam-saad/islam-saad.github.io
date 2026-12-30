/* Visit counter (Google Analytics). Nothing loads and no cookie is set until the visitor says yes. */
(() => {
'use strict';
const ID = 'G-EB50QMZ4S9', KEY = 'is-count', LIVE = location.hostname === 'islam-saad.github.io';
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const save = v => { try { localStorage.setItem(KEY, v); } catch {} };
let on = false;

function start() {
  if (on || !LIVE) return; on = true;
  window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); };
  gtag('js', new Date());
  gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
  const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID; document.head.append(s);
}

/* Clicks that matter: WhatsApp, email, CV */
document.addEventListener('click', e => {
  const a = e.target.closest('a'); if (!a || !on) return;
  const n = /wa\.me/.test(a.href) ? 'click_whatsapp' : /^mailto/.test(a.href) ? 'click_email' : /_CV\.pdf/.test(a.href) ? 'click_cv' : '';
  if (n) gtag('event', n);
});

function ask() {
  if (document.querySelector('.ask-count')) return;
  const b = document.createElement('section'); b.className = 'ask-count'; b.setAttribute('aria-label', 'Cookie choice');
  b.innerHTML = '<p>We use cookies (Google Analytics) to improve this site.</p><div><button type="button" class="ok" data-a="yes">Accept</button><button type="button" data-a="no">Decline</button></div>';
  b.addEventListener('click', e => {
    const v = e.target.dataset.a; if (!v) return; const was = on; save(v); b.remove();
    if (v === 'yes') start(); else if (was) { document.cookie.split(';').map(c => c.split('=')[0].trim()).filter(c => c.startsWith('_ga')).forEach(c => { document.cookie = c + '=;path=/;max-age=0'; document.cookie = c + '=;path=/;domain=' + location.hostname + ';max-age=0'; }); location.reload(); }
  });
  document.body.append(b);
}
document.getElementById('cookies').addEventListener('click', ask);
const v = read(); if (v === 'yes') start(); else if (v !== 'no') ask();
})();
