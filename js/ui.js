/* KanaCraft · page chrome: language, simple view, panels, chips */
(function () {
  'use strict';
  const I = window.KC_I18N, $ = (id) => document.getElementById(id);
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  const q = new URLSearchParams(location.search);
  let lang = q.get('lang') || store.get('kc-lang') || ((navigator.language || '').toLowerCase().startsWith('id') ? 'id' : 'en');
  if (!I[lang]) lang = 'en';
  let simple = q.get('view') === 'simple' || store.get('kc-view') === 'simple';
  const touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  const CHIPS = ['sakuin', 'desk', 'board', 'wip', 'window', 'maker'];
  let current = null, opener = null;

  function render() {
    const t = I[lang];
    document.documentElement.lang = lang;
    document.title = t.title;
    const md = document.querySelector('meta[name="description"]'); if (md) md.setAttribute('content', t.desc);
    $('langBtn').textContent = t.langShort; $('langBtn').setAttribute('aria-label', t.lang);
    $('viewBtn').textContent = simple ? t.room : t.simple;
    $('gameLabel').textContent = t.title;
    $('room').setAttribute('aria-label', t.title + '. ' + t.hintKeys);
    $('hint').textContent = touch ? t.hintTouch : t.hintKeys;
    $('chipsLabel').textContent = t.chipsLabel;
    $('chips').innerHTML = '';
    for (const k of CHIPS) { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = t.names[k]; b.addEventListener('click', () => { opener = b; window.KC_goTo(k); }); $('chips').appendChild(b); }
    const P = t.panels;
    $('sIntro').textContent = t.simpleIntro; $('sShelf').textContent = t.shelf; $('sContact').textContent = t.contact;
    $('sSakuin').textContent = P.sakuin.b[0]; $('sSakuin2').textContent = P.sakuin.b[1] + ' ' + P.sakuin.tag + '.'; $('sSakuinLink').textContent = P.sakuin.link[0];
    $('sWipT').textContent = P.wip.t; $('sWip').textContent = P.wip.b[0];
    $('fT').textContent = t.footer; $('pC').textContent = t.close;
    document.body.classList.toggle('simple', simple);
    if (window.KC_setLang) window.KC_setLang(lang);
    if (current) fill(current);
  }

  function fill(k) {
    const t = I[lang], p = t.panels[k];
    $('pK').textContent = p.tag || t.names[k];
    $('pT').textContent = p.t;
    $('pB').innerHTML = ''; for (const s of p.b) { const e = document.createElement('p'); e.textContent = s; $('pB').appendChild(e); }
    const a = $('pL');
    if (p.link) { a.hidden = false; a.textContent = p.link[0]; a.href = p.link[1]; if (/^https?:/.test(p.link[1])) { a.target = '_blank'; a.rel = 'noopener'; } else { a.removeAttribute('target'); a.removeAttribute('rel'); } }
    else a.hidden = true;
  }
  window.KC_openPanel = (k) => { current = k; if (!opener) opener = document.activeElement; fill(k); $('panel').hidden = false; requestAnimationFrame(() => $('panel').classList.add('on')); setTimeout(() => ($('pL').hidden ? $('pC') : $('pL')).focus(), 30); };
  window.KC_closePanel = () => { current = null; $('panel').classList.remove('on'); $('panel').hidden = true; const o = opener; opener = null; if (window.KC_panelClosed) window.KC_panelClosed(); if (o && o !== document.body && o.classList && o.classList.contains('chip')) o.focus(); };
  $('pC').addEventListener('click', window.KC_closePanel);
  $('panel').addEventListener('click', (e) => { if (e.target === $('panel')) window.KC_closePanel(); });
  $('panel').addEventListener('keydown', (e) => {
    if (e.key === 'Escape') window.KC_closePanel();
    if (e.key === 'Tab') { const f = [...$('panel').querySelectorAll('a:not([hidden]),button')]; const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
  });
  $('langBtn').addEventListener('click', () => { lang = lang === 'en' ? 'id' : 'en'; store.set('kc-lang', lang); render(); });
  $('viewBtn').addEventListener('click', () => { simple = !simple; store.set('kc-view', simple ? 'simple' : 'room'); render(); });
  render();
})();
