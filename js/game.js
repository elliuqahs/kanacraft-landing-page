/* KanaCraft workshop · a small pixel room you can walk around in. No libraries. */
(function () {
  'use strict';
  const T = 16, COLS = 20, ROWS = 12, W = COLS * T, H = ROWS * T;
  const cv = document.getElementById('room');
  const ctx = cv.getContext('2d');
  let VW = W, camX = 0;
  function fit() { const b = cv.parentElement.getBoundingClientRect(); const a = b.height ? b.width / b.height : W / H; VW = Math.max(120, Math.min(W, Math.round(H * a))); cv.width = VW; cv.height = H; ctx.imageSmoothingEnabled = false; }
  fit(); window.addEventListener('resize', fit);
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const I = window.KC_I18N;
  let lang = 'en';
  const L = () => I[lang];

  // ---------- palette ----------
  const C = {
    ink: '#22348C', red: '#D64545', honey: '#E0A63A', paper: '#F8F6F0',
    wall: '#E9DFCF', wallDark: '#D8CBB6', trim: '#B9A88F',
    floor: '#C89A6A', floor2: '#B88A5C', floorLine: '#A97C50',
    wood: '#8A5A3B', woodD: '#6B4329', woodL: '#A8744F',
    metal: '#5B6072', dark: '#1C1C20', white: '#FFFFFF',
    leaf: '#3E8E5A', leafD: '#2C6B43', pot: '#C2643E',
    sheet: '#F3ECE2', blanket: '#5A78C8', blanketD: '#44609F',
    skin: '#F1C7A0', skinD: '#D9A77E', hair: '#2A211C',
    mint: '#9EF2E4', teal: '#006A60'
  };
  const rect = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };

  // ---------- map ----------
  // blocked floor tiles (row 0-2 is wall). key "x,y"
  const blocked = new Set();
  const block = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) blocked.add(x + ',' + y); };
  for (let x = 0; x < COLS; x++) { block(x, 0, x, 2); }
  block(1, 3, 4, 6);      // bed
  block(8, 3, 11, 4);     // desk
  block(13, 3, 13, 3);    // plant
  block(17, 3, 19, 4);    // bookshelf
  block(18, 7, 19, 8);    // coffee counter
  block(5, 9, 6, 9);      // sakuin pedestal
  block(13, 10, 14, 10);  // wip shelf
  block(0, 11, 19, 11);   // front edge
  block(0, 3, 0, 10);     // left wall
  block(5, 6, 5, 6);      // backpack
  block(15, 7, 16, 8);    // beanbag
  const free = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS && !blocked.has(x + ',' + y);

  // interactables: px hit rect + stand tile + facing
  const things = {
    door:   { r: [80, 8, 32, 40],  s: [5.5, 3.6], f: 'up' },
    window: { r: [128, 6, 96, 30], s: [12.5, 5.4], f: 'up' },
    desk:   { r: [128, 38, 64, 34], s: [11.9, 5.4], f: 'up' },
    board:  { r: [232, 8, 40, 32], s: [15.0, 3.6], f: 'up' },
    cat:    { r: [44, 72, 30, 18], s: [5.4, 5.9], f: 'left' },
    bed:    { r: [16, 40, 64, 72], s: [5.4, 5.0], f: 'left' },
    books:  { r: [272, 10, 48, 70], s: [18.0, 5.4], f: 'up' },
    coffee: { r: [288, 104, 32, 40], s: [17.0, 7.9], f: 'right' },
    plant:  { r: [206, 30, 18, 34], s: [13.4, 4.5], f: 'up' },
    sakuin: { r: [78, 126, 36, 34], s: [5.9, 8.2], f: 'down' },
    wip:    { r: [206, 142, 36, 30], s: [13.9, 9.2], f: 'down' }
  };

  // ---------- pathfinding (BFS on tiles) ----------
  function path(from, to) {
    const sx = Math.floor(from[0]), sy = Math.floor(from[1]);
    let tx = Math.floor(to[0]), ty = Math.floor(to[1]);
    if (!free(tx, ty)) { // nearest free tile
      let best = null, bd = 1e9;
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (free(x, y)) { const d = (x - tx) ** 2 + (y - ty) ** 2; if (d < bd) { bd = d; best = [x, y]; } }
      if (!best) return [];
      [tx, ty] = best; to = [tx + 0.5, ty + 0.5];
    }
    const key = (x, y) => x + ',' + y, prev = new Map([[key(sx, sy), null]]), q = [[sx, sy]];
    while (q.length) {
      const [x, y] = q.shift();
      if (x === tx && y === ty) break;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = key(nx, ny);
        if (!prev.has(k) && free(nx, ny)) { prev.set(k, [x, y]); q.push([nx, ny]); }
      }
    }
    if (!prev.has(key(tx, ty))) return [];
    const out = []; let c = [tx, ty];
    while (c && !(c[0] === sx && c[1] === sy)) { out.unshift([c[0] + 0.5, c[1] + 0.5]); c = prev.get(key(c[0], c[1])); }
    if (out.length) out[out.length - 1] = [to[0], to[1]]; else out.push([to[0], to[1]]);
    return out;
  }

  // ---------- characters ----------
  function mk(id, x, y, o) { return Object.assign({ id, x, y, f: 'down', moving: false, t: 0, route: [], speed: 3.2, onArrive: null, seed: Math.random() * 10,
    skin: '#F1C7A0', skinD: '#DDA982', blush: '#F0A090', string: '#F8F6F0', shoe: '#2A2A2E' }, o); }
  const player = mk('p', 5.5, 4.2, { shirt: '#D64545', shirtD: '#B23636', pants: '#3A3F55', pantsD: '#2E3246', hair: '#5B3A24', hairD: '#452B1A', hairL: '#7A5236', cap: '#E0A63A', shoe: '#F8F6F0' });
  const maker = mk('m', 9.9, 5.2, { shirt: '#22348C', shirtD: '#1A2870', pants: '#2A2A2E', pantsD: '#1E1E22', hair: '#2A211C', hairD: '#1A1410', hairL: '#4A3A30', phones: '#E0A63A', logo: '#F8F6F0' });
  maker.speed = 2.2; maker.f = 'up';

  function stepChar(ch, dt) {
    if (!ch.route.length) { ch.moving = false; return; }
    const [tx, ty] = ch.route[0], dx = tx - ch.x, dy = ty - ch.y, d = Math.hypot(dx, dy), st = ch.speed * dt;
    ch.moving = true; ch.t += dt;
    if (Math.abs(dx) > Math.abs(dy)) ch.f = dx > 0 ? 'right' : 'left'; else ch.f = dy > 0 ? 'down' : 'up';
    if (d <= st) { ch.x = tx; ch.y = ty; ch.route.shift(); if (!ch.route.length) { ch.moving = false; const cb = ch.onArrive; ch.onArrive = null; if (cb) cb(); } }
    else { ch.x += dx / d * st; ch.y += dy / d * st; }
  }

  // sprite cache: body drawn into a small canvas, then outlined
  const sprCache = new Map();
  function outline(c) {
    const w = c.width, h = c.height, x = c.getContext('2d'), d = x.getImageData(0, 0, w, h), o = x.createImageData(w, h);
    const A = (i, j) => (i < 0 || j < 0 || i >= w || j >= h) ? 0 : d.data[(j * w + i) * 4 + 3];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4;
      if (d.data[k + 3]) { o.data[k] = d.data[k]; o.data[k + 1] = d.data[k + 1]; o.data[k + 2] = d.data[k + 2]; o.data[k + 3] = 255; }
      else if (A(i - 1, j) || A(i + 1, j) || A(i, j - 1) || A(i, j + 1)) { o.data[k] = 28; o.data[k + 1] = 24; o.data[k + 2] = 36; o.data[k + 3] = 255; } }
    x.putImageData(o, 0, 0); return c;
  }
  function sprite(ch, f, frame, pose, blink) {
    const key = [ch.id, f, frame, pose, blink].join('|'); if (sprCache.has(key)) return sprCache.get(key);
    const c = document.createElement('canvas'); c.width = 18; c.height = 26; const g = c.getContext('2d');
    const r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const sit = pose === 'sit', type = pose === 'type';
    const ox = 3, oy = 2, lw = frame === 1 ? 1 : 0, rw = frame === 3 ? 1 : 0;
    // legs + shoes
    if (sit) { r(ox + 2, oy + 16, 8, 3, ch.pants); r(ox + 2, oy + 19, 3, 2, ch.pants); r(ox + 7, oy + 19, 3, 2, ch.pants); r(ox + 2, oy + 21, 3, 1, ch.shoe); r(ox + 7, oy + 21, 3, 1, ch.shoe); }
    else if (f === 'left' || f === 'right') {
      const a = frame % 2 ? 2 : 0; r(ox + 4 - a, oy + 16, 3, 5, ch.pants); r(ox + 6 + a, oy + 16, 3, 5, ch.pantsD); r(ox + 3 - a, oy + 21, 4, 1, ch.shoe); r(ox + 6 + a, oy + 21, 4, 1, ch.shoe);
    } else {
      r(ox + 3, oy + 16, 3, 5 - lw, ch.pants); r(ox + 7, oy + 16, 3, 5 - rw, ch.pantsD); r(ox + 3, oy + 21 - lw, 3, 1, ch.shoe); r(ox + 7, oy + 21 - rw, 3, 1, ch.shoe);
    }
    // torso (hoodie)
    r(ox + 2, oy + 9, 9, 8, ch.shirt); r(ox + 8, oy + 9, 3, 8, ch.shirtD); r(ox + 2, oy + 16, 9, 1, ch.shirtD);
    if (f === 'down') { r(ox + 4, oy + 13, 5, 2, ch.shirtD); r(ox + 5, oy + 9, 1, 3, ch.string); r(ox + 7, oy + 9, 1, 3, ch.string); if (ch.logo) r(ox + 5, oy + 11, 3, 1, ch.logo); }
    if (f === 'up') r(ox + 3, oy + 8, 7, 2, ch.shirtD); // hood
    // arms
    const sw = ch.moving && !sit ? (frame % 2 ? 1 : -1) : 0, tp = type ? (frame % 2) : 0;
    if (f === 'left') { r(ox + 5 + sw, oy + 10, 3, 6, ch.shirtD); r(ox + 5 + sw, oy + 16, 3, 1, ch.skin); }
    else if (f === 'right') { r(ox + 5 - sw, oy + 10, 3, 6, ch.shirtD); r(ox + 5 - sw, oy + 16, 3, 1, ch.skin); }
    else { r(ox, oy + 10 + (type ? tp : Math.max(0, sw)), 2, 6, ch.shirt); r(ox + 11, oy + 10 + (type ? 1 - tp : Math.max(0, -sw)), 2, 6, ch.shirtD);
      r(ox, oy + 16 + (type ? tp : Math.max(0, sw)), 2, 1, ch.skin); r(ox + 11, oy + 16 + (type ? 1 - tp : Math.max(0, -sw)), 2, 1, ch.skin); }
    // head
    r(ox + 2, oy + 1, 9, 8, ch.skin); r(ox + 9, oy + 2, 2, 7, ch.skinD);
    if (f === 'up') { r(ox + 1, oy, 11, 8, ch.hair); r(ox + 2, oy + 7, 9, 1, ch.hairD); }
    else {
      r(ox + 1, oy - 1, 11, 3, ch.hair); r(ox + 1, oy + 2, 2, 3, ch.hair); r(ox + 10, oy + 2, 2, 3, ch.hair); r(ox + 4, oy + 2, 3, 1, ch.hair); r(ox + 3, oy - 1, 4, 1, ch.hairL);
      if (f === 'down') { if (!blink) { r(ox + 4, oy + 4, 1, 2, '#1C1824'); r(ox + 8, oy + 4, 1, 2, '#1C1824'); } else { r(ox + 4, oy + 5, 2, 1, '#1C1824'); r(ox + 7, oy + 5, 2, 1, '#1C1824'); } r(ox + 3, oy + 6, 1, 1, ch.blush); r(ox + 9, oy + 6, 1, 1, ch.blush); r(ox + 5, oy + 7, 3, 1, ch.skinD); }
      else { const e = f === 'left' ? ox + 3 : ox + 9; if (!blink) r(e, oy + 4, 1, 2, '#1C1824'); else r(e, oy + 5, 1, 1, '#1C1824'); r(f === 'left' ? ox + 8 : ox + 1, oy + 1, 4, 5, ch.hair); r(f === 'left' ? ox + 2 : ox + 10, oy + 6, 1, 1, ch.blush); }
    }
    if (ch.cap && f !== 'up') { r(ox + 1, oy - 2, 11, 2, ch.cap); r(f === 'left' ? ox - 1 : f === 'right' ? ox + 10 : ox + 2, oy, f === 'down' ? 9 : 4, 1, ch.cap); }
    if (ch.cap && f === 'up') r(ox + 1, oy - 2, 11, 3, ch.cap);
    if (ch.phones) { r(ox, oy + 1, 2, 4, ch.phones); r(ox + 11, oy + 1, 2, 4, ch.phones); r(ox + 1, oy - 2, 11, 1, ch.phones); }
    outline(c); sprCache.set(key, c); return c;
  }
  function drawChar(ch, opt) {
    const pose = opt && opt.typing ? 'type' : opt && opt.sit ? 'sit' : 'stand';
    const frame = ch.moving ? Math.floor(ch.t * 8) % 4 : (pose === 'type' ? Math.floor(ch.t * 10) % 2 : 0);
    const blink = (Math.floor((time + ch.seed) * 10) % 42) === 0 ? 1 : 0;
    const bob = !ch.moving && pose === 'stand' && !reduce ? (Math.floor(time * 1.6 + ch.seed) % 2) : 0;
    const px = Math.round(ch.x * T) - 9, py = Math.round(ch.y * T) - 24 + bob - (pose !== 'stand' ? 2 : 0);
    ctx.fillStyle = 'rgba(20,16,30,.22)'; ctx.fillRect(px + 4, Math.round(ch.y * T) - 1, 10, 2); ctx.fillRect(px + 5, Math.round(ch.y * T), 8, 1);
    ctx.drawImage(sprite(ch, ch.f, frame, pose, blink), px, py);
  }

  // ---------- maker routine ----------
  const spots = {
    code:   { s: [9.9, 5.2], f: 'up', dur: [7, 12] },
    coffee: { s: [17.0, 7.9], f: 'right', dur: [3.5, 5] },
    board:  { s: [15.2, 3.6], f: 'up', dur: [3, 4] },
    plant:  { s: [13.2, 4.5], f: 'up', dur: [2.5, 3.5] },
    books:  { s: [17.6, 5.4], f: 'up', dur: [2.5, 3.5] }
  };
  let task = 'code', taskLeft = reduce ? 1e9 : 6, notes = 3, steam = [], drops = [], bubble = null;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  function nextTask() {
    const order = task === 'code' ? pick(['coffee', 'board', 'plant', 'books', 'coffee']) : 'code';
    const sp = spots[order];
    maker.route = path([maker.x, maker.y], sp.s);
    maker.onArrive = () => { task = order; maker.f = sp.f; taskLeft = sp.dur[0] + Math.random() * (sp.dur[1] - sp.dur[0]); if (order === 'board') notes = notes >= 7 ? 2 : notes + 1; };
    task = 'walk';
  }
  function updateMaker(dt) {
    stepChar(maker, dt);
    if (task === 'walk') return;
    maker.t += dt;
    taskLeft -= dt;
    if (task === 'coffee' && Math.random() < dt * 6) steam.push({ x: 296 + Math.random() * 4, y: 88, a: 1 });
    if (task === 'plant' && Math.random() < dt * 8) drops.push({ x: 212 + Math.random() * 6, y: 40, v: 20 });
    if (taskLeft <= 0) nextTask();
  }

  // ---------- scene ----------
  function sky() {
    const h = new Date().getHours(), q = new URLSearchParams(location.search).get('time');
    const k = q || (h >= 6 && h < 16 ? 'day' : h >= 16 && h < 19 ? 'dusk' : 'night');
    if (k === 'day') return { k, top: '#7EC0EE', bot: '#D4ECFA', far: '#9FB3CC', near: '#7C8AA3', night: false, lit: 0.12, sun: 'rgba(255,244,214,' };
    if (k === 'dusk') return { k, top: '#E8735A', bot: '#F8C98E', far: '#B0788A', near: '#7E5A78', night: false, lit: 0.4, sun: 'rgba(255,196,140,' };
    return { k: 'night', top: '#141833', bot: '#2B3160', far: '#262C52', near: '#1D2242', night: true, lit: 0.75, sun: null };
  }
  const S = sky();
  const box = (x, y, w, h, fill, edge) => { rect(x, y, w, h, edge); rect(x + 1, y + 1, w - 2, h - 2, fill); };
  const hl = (x, y, w, c) => rect(x, y, w, 1, c);
  // skyline, 2 layers, seeded
  const city = [[], []];
  (function () { let s = 11; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    for (let L = 0; L < 2; L++) { let x = 126; while (x < 228) { const w = 6 + Math.floor(r() * (L ? 14 : 10)), h = (L ? 10 : 16) + Math.floor(r() * (L ? 14 : 12)); const b = { x, w, h, win: [], ant: r() < .25 }; for (let wy = 3; wy < h - 2; wy += 3) for (let wx = 1; wx < w - 1; wx += 2) b.win.push([wx, wy, r() < S.lit]); city[L].push(b); x += w + (L ? 1 : 0); } } })();
  const clouds = [{ x: 132, y: 10, w: 16 }, { x: 178, y: 15, w: 12 }, { x: 206, y: 9, w: 10 }];
  const birds = [{ x: 120, y: 14, v: 9 }];
  const motes = Array.from({ length: 14 }, (_, i) => ({ x: 140 + (i * 53) % 100, y: 40 + (i * 29) % 70, p: i }));
  let trainX = -80;

  function drawWindow(t, dt) {
    const x = 128, y = 6, w = 96, h = 30;
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, S.top); g.addColorStop(1, S.bot); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    if (S.night) { for (let i = 0; i < 22; i++) { const tw = reduce ? 1 : (Math.sin(t * 2 + i) > .6 ? 0 : 1); if (tw) rect(x + (i * 37 % w), y + (i * 13 % 16), 1, 1, i % 4 ? '#C9D3FF' : '#FFFFFF'); } rect(x + 78, y + 4, 6, 6, '#F4EFD8'); rect(x + 80, y + 4, 4, 5, S.top); }
    else { if (S.k === 'dusk') { rect(x + 14, y + 14, 10, 10, '#FFD9A0'); rect(x + 12, y + 16, 14, 6, '#FFD9A0'); }
      for (const c of clouds) { if (!reduce) { c.x += dt * 2.2; if (c.x > x + w + 10) c.x = x - 24; } const cc = S.k === 'dusk' ? 'rgba(255,220,200,.9)' : 'rgba(255,255,255,.92)'; rect(c.x, y + c.y, c.w, 3, cc); rect(c.x + 3, y + c.y - 2, c.w - 7, 2, cc); rect(c.x + 1, y + c.y + 3, c.w - 2, 1, 'rgba(180,200,230,.6)'); }
      if (!reduce && S.k === 'day') for (const b of birds) { b.x += dt * b.v; if (b.x > x + w + 20) { b.x = x - 30; b.y = 8 + Math.random() * 10; } const f = Math.floor(t * 6) % 2; rect(b.x, y + b.y + f, 2, 1, '#2E3A55'); rect(b.x + 2, y + b.y, 1, 1, '#2E3A55'); rect(b.x + 3, y + b.y + f, 2, 1, '#2E3A55'); } }
    for (let L = 0; L < 2; L++) for (const b of city[L]) {
      const by = y + h - b.h - (L ? 0 : 3), col = L ? S.near : S.far; rect(b.x, by, b.w, b.h + 3, col); rect(b.x, by, 1, b.h + 3, 'rgba(255,255,255,.08)');
      if (b.ant) { rect(b.x + Math.floor(b.w / 2), by - 4, 1, 4, col); if (S.night && !reduce && Math.floor(t * 1.4) % 3 === 0) rect(b.x + Math.floor(b.w / 2), by - 5, 1, 1, '#FF5A5A'); }
      for (const [wx, wy, on] of b.win) rect(b.x + wx, by + wy, 1, 1, on ? (S.night ? '#FFD77A' : 'rgba(225,235,248,.55)') : (S.night ? 'rgba(0,0,0,.18)' : 'rgba(40,50,80,.18)'));
    }
    // elevated train
    if (!reduce) { trainX += dt * 26; if (trainX > 260) trainX = -160 - Math.random() * 200; }
    rect(x, y + h - 5, w, 1, S.night ? '#3A4170' : '#5D6B86');
    if (trainX > x - 60 && trainX < x + w) { for (let i = 0; i < 4; i++) { const cx = trainX + i * 13; rect(cx, y + h - 9, 12, 4, S.night ? '#C9D3FF' : '#E9EEF5'); rect(cx, y + h - 8, 12, 1, S.night ? '#FFD77A' : '#6C8BC8'); } }
    ctx.restore();
    // frame, sill, curtains
    rect(x - 3, y - 3, w + 6, 3, '#F4EEE3'); rect(x - 3, y + h, w + 6, 2, '#F4EEE3'); rect(x - 3, y, 3, h, '#F4EEE3'); rect(x + w, y, 3, h, '#F4EEE3'); rect(x + w / 2 - 1, y, 2, h, '#F4EEE3');
    rect(x - 3, y - 3, w + 6, 1, '#CFC3AE'); rect(x - 5, y + h + 2, w + 10, 3, '#D9CCB6'); hl(x - 5, y + h + 2, w + 10, '#EFE6D6');
    for (const cx of [x - 9, x + w + 3]) { rect(cx, y - 4, 7, h + 8, '#5E7FD4'); for (let i = 0; i < 3; i++) rect(cx + 1 + i * 2, y - 4, 1, h + 8, '#4A68B8'); rect(cx, y + h + 3, 7, 1, '#3E5AA3'); }
    rect(x - 10, y - 6, w + 20, 2, '#8A6A4E');
  }

  function drawWall(t, dt) {
    const g = ctx.createLinearGradient(0, 0, 0, 48); g.addColorStop(0, '#EDE4D4'); g.addColorStop(1, '#E2D6C2'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 48);
    for (let x = 0; x < W; x += 6) rect(x, 0, 1, 32, 'rgba(120,90,60,.035)');
    rect(0, 32, W, 12, '#D4C4AA'); for (let x = 2; x < W; x += 10) rect(x, 33, 8, 10, '#CBB99C'); hl(0, 32, W, '#E9DDC8');
    rect(0, 44, W, 4, '#9C8466'); hl(0, 44, W, '#B59C7C');
    // string lights
    for (let x = 4; x < W; x += 2) rect(x, 3 + Math.round(Math.sin(x / 14) * 1.5 + 1.5), 1, 1, '#6B5A48');
    const bulbs = []; for (let x = 8, i = 0; x < W; x += 14, i++) { const by = 5 + Math.round(Math.sin(x / 14) * 1.5 + 1.5); const on = S.night ? (reduce || Math.sin(t * 1.5 + i) > -.6) : false; rect(x, by, 2, 2, on ? ['#FFD77A', '#FF9A8A', '#9EF2E4'][i % 3] : '#CDBFA8'); bulbs.push([x + 1, by + 1, on]); }
    lightsBulbs = bulbs;
    drawWindow(t, dt);
    // AC unit
    box(14, 8, 38, 12, '#F6F3EE', '#BDB3A4'); rect(16, 16, 34, 1, '#CFC6B8'); rect(16, 18, 34, 1, '#CFC6B8'); rect(46, 10, 2, 1, S.night && Math.floor(t) % 2 ? '#6BE3A4' : '#58B88A');
    // door
    rect(80, 7, 32, 41, '#7A5236'); rect(82, 9, 28, 39, '#A9784F'); box(85, 12, 22, 14, '#B8875C', '#8F6240'); box(85, 29, 22, 16, '#B8875C', '#8F6240'); rect(104, 28, 3, 3, C.honey); rect(104, 28, 3, 1, '#F6D37A');
    hl(82, 9, 28, 'rgba(255,255,255,.15)'); rect(86, 20, 20, 3, '#F8F6F0'); rect(88, 21, 16, 1, C.ink); // name plate
    // poster + clock
    box(56, 12, 20, 26, C.ink, '#F8F6F0'); ctx.save(); ctx.translate(59, 15); ctx.scale(14 / 64, 14 / 64); ctx.fillStyle = C.paper; ctx.fill(KLOGO); ctx.restore(); rect(59, 32, 14, 2, C.red);
    rect(112, 12, 11, 11, '#2A2A2E'); rect(113, 13, 9, 9, '#FBF8F2'); const d = new Date(), hh = d.getHours() % 12, mm = d.getMinutes();
    ctx.strokeStyle = '#2A2A2E'; ctx.lineWidth = 1; ctx.beginPath(); const cx = 117.5, cy = 17.5; ctx.moveTo(cx, cy); ctx.lineTo(cx + 2.5 * Math.sin(hh / 6 * Math.PI), cy - 2.5 * Math.cos(hh / 6 * Math.PI)); ctx.moveTo(cx, cy); ctx.lineTo(cx + 3.5 * Math.sin(mm / 30 * Math.PI), cy - 3.5 * Math.cos(mm / 30 * Math.PI)); ctx.stroke();
    // cork board
    rect(232, 8, 40, 30, '#7A5236'); rect(234, 10, 36, 26, '#C79E6C'); for (let i = 0; i < 20; i++) rect(235 + (i * 17) % 34, 11 + (i * 7) % 24, 1, 1, '#B58C5C');
    const nc = ['#F6E27A', '#FFFFFF', '#F3B6A4', '#A8D8C8', '#F6E27A', '#C9D3FF', '#FFFFFF'];
    for (let i = 0; i < notes; i++) { const nx = 236 + (i % 4) * 8, ny = 12 + Math.floor(i / 4) * 12; rect(nx + 1, ny + 1, 7, 8, 'rgba(0,0,0,.15)'); rect(nx, ny, 7, 8, nc[i]); rect(nx + 3, ny, 1, 1, [C.red, C.ink, C.honey][i % 3]); rect(nx + 1, ny + 3, 5, 1, 'rgba(0,0,0,.18)'); rect(nx + 1, ny + 5, 3, 1, 'rgba(0,0,0,.18)'); }
    // wall shelf above bookshelf: nothing; top-wall shadow
    rect(0, 48, W, 3, 'rgba(60,40,20,.18)');
  }
  let lightsBulbs = [];

  function drawFloor() {
    for (let y = 48, r = 0; y < H; y += 8, r++) {
      for (let x = -((r * 20) % 40); x < W; x += 40) { const v = ((x * 7 + r * 13) % 5); rect(x, y, 40, 8, ['#C99B69', '#C4956A', '#BE8F5E', '#C99B69', '#C29262'][v]); rect(x, y, 1, 8, '#9E7449'); hl(x, y, 40, 'rgba(255,255,255,.07)'); rect(x + 6 + v * 5, y + 3, 4, 1, 'rgba(120,80,40,.18)'); }
      rect(0, y + 7, W, 1, '#A77C50');
    }
    rect(0, 48, 7, H - 48, '#CDBEA6'); rect(6, 48, 1, H - 48, '#A99A82');
    // rug
    rect(97, 97, 96, 56, 'rgba(0,0,0,.12)'); rect(96, 96, 96, 56, '#263C9E'); rect(99, 99, 90, 50, '#2F4BB8'); rect(102, 102, 84, 44, '#263C9E');
    for (let x = 106; x < 184; x += 8) { rect(x, 106, 4, 4, C.honey); rect(x + 2, 138, 4, 4, C.honey); } rect(110, 120, 68, 8, '#F8F6F0'); rect(112, 122, 64, 4, C.red);
    for (let x = 96; x < 192; x += 3) { rect(x, 152, 1, 2, '#E9DDC8'); rect(x, 94, 1, 2, '#E9DDC8'); }
  }

  let codeScroll = 0;
  const shade = (x, y, w, h) => { ctx.fillStyle = 'rgba(40,24,12,.22)'; ctx.fillRect(x, y, w, h); };
  const drawables = [
    { y: 6.9, d: (t) => { // bed + cat
      shade(18, 104, 64, 6);
      rect(14, 46, 68, 10, '#6B4329'); rect(16, 48, 64, 6, '#8A5A3B'); hl(16, 48, 64, '#A8744F'); // headboard
      rect(16, 54, 64, 50, '#7A4E32'); rect(18, 54, 60, 48, '#F3ECE2');
      box(21, 56, 24, 12, '#FFFFFF', '#DCD3C4'); rect(23, 64, 20, 2, '#ECE5D8'); box(48, 57, 22, 10, '#F6F0E6', '#DCD3C4');
      rect(18, 70, 60, 32, '#5A78C8'); rect(18, 70, 60, 3, '#7592DB'); for (let x = 22; x < 76; x += 10) { rect(x, 74, 5, 27, '#4A66B3'); } rect(18, 100, 60, 2, '#3E589E');
      rect(14, 102, 68, 8, '#6B4329'); hl(14, 102, 68, '#8A5A3B');
      const cx = 50, cy = 80, tail = reduce ? 0 : Math.round(Math.sin(t * 2.6) * 1.2), br = reduce ? 0 : (Math.floor(t * 1.2) % 2);
      rect(cx - 1, cy + 7, 18, 1, 'rgba(0,0,0,.12)');
      rect(cx, cy - br, 15, 8 + br, '#E8A84A'); rect(cx, cy + 5, 15, 3, '#C98A2F'); rect(cx + 3, cy - br, 2, 6, '#C98A2F'); rect(cx + 7, cy - br, 2, 6, '#C98A2F');
      rect(cx + 12, cy - 4, 8, 8, '#E8A84A'); rect(cx + 12, cy - 6, 3, 2, '#E8A84A'); rect(cx + 17, cy - 6, 3, 2, '#E8A84A'); rect(cx + 13, cy - 5, 1, 1, '#F3B6A4'); rect(cx + 18, cy - 5, 1, 1, '#F3B6A4');
      rect(cx + 14, cy - 1, 2, 1, '#3A2A1E'); rect(cx + 18, cy - 1, 2, 1, '#3A2A1E'); rect(cx + 16, cy + 1, 1, 1, '#D98080'); rect(cx + 14, cy + 2, 6, 2, '#F6E2C2');
      rect(cx - 5, cy + 3 + tail, 6, 2, '#E8A84A'); rect(cx - 6, cy + 2 + tail, 2, 2, '#C98A2F');
      if (!reduce) { const z = (t * 0.5) % 1; ctx.fillStyle = 'rgba(34,52,140,' + (1 - z).toFixed(2) + ')'; ctx.font = '7px "Pixelify Sans", monospace'; ctx.fillText('z', cx + 21 + z * 4, cy - 7 - z * 10); }
    } },
    { y: 4.2, d: () => { // floor lamp
      shade(117, 70, 14, 2); rect(122, 38, 3, 31, '#4A4F60'); rect(118, 68, 11, 3, '#4A4F60'); hl(118, 68, 11, '#6C7284');
      rect(115, 28, 17, 10, '#F0B84D'); rect(117, 26, 13, 2, '#F6D37A'); rect(115, 36, 17, 2, '#D9962F'); if (S.night) rect(118, 38, 11, 1, '#FFE9A8');
    } },
    { y: 4.95, d: (t) => { // desk, monitors, pc
      shade(128, 80, 66, 4);
      rect(126, 50, 68, 20, '#A8744F'); hl(126, 50, 68, '#C48E63'); rect(126, 66, 68, 6, '#8A5A3B'); hl(126, 66, 68, '#9C6A45');
      rect(128, 72, 3, 10, '#6B4329'); rect(189, 72, 3, 10, '#6B4329'); box(160, 72, 22, 10, '#8A5A3B', '#6B4329'); rect(169, 76, 4, 1, C.honey);
      // pc tower with leds
      box(184, 54, 10, 14, '#2A2A2E', '#141418'); const hue = reduce ? 0 : Math.floor(t * 3) % 3; rect(185, 56, 1, 10, ['#9EF2E4', '#C9A6FF', '#FF9A8A'][hue]); rect(188, 57, 4, 1, '#3A3A40'); rect(188, 59, 4, 1, '#3A3A40');
      for (const mx of [133, 158]) {
        rect(mx + 10, 52, 4, 3, '#3A3F4F'); rect(mx + 6, 54, 12, 2, '#4A4F60');
        box(mx, 34, 24, 18, '#0F1320', '#2A2E3C'); rect(mx + 1, 34, 22, 1, '#4A5066');
        const busy = task === 'code' && !maker.moving;
        for (let i = 0; i < 6; i++) { const ln = (i + Math.floor(codeScroll)) % 9, w = [11, 7, 15, 5, 13, 9, 17, 6, 12][ln]; rect(mx + 3 + (ln % 3) * 2, 37 + i * 2.2, busy ? w : Math.min(w, 6), 1, ['#9EF2E4', '#C9D3FF', '#F0B84D', '#F3B6A4', '#9EF2E4', '#FFFFFF', '#C9A6FF', '#9EF2E4', '#C9D3FF'][ln]); }
        if (busy && Math.floor(t * 2) % 2) rect(mx + 3, 50, 2, 1, '#FFFFFF');
      }
      box(140, 58, 26, 6, '#3A3F4F', '#22252E'); for (let i = 0; i < 6; i++) rect(142 + i * 4, 60, 3, 1, '#6C7284'); box(169, 59, 5, 4, '#3A3F4F', '#22252E');
      box(176, 55, 6, 7, '#F8F6F0', '#BDB3A4'); rect(177, 56, 4, 1, '#6B4329'); rect(182, 57, 1, 3, '#BDB3A4'); // mug
      rect(130, 46, 2, 6, '#4A4F60'); rect(128, 44, 7, 3, '#F0B84D'); // desk lamp
    } },
    { y: 3.9, d: (t) => { // plant
      shade(206, 62, 16, 2); rect(208, 50, 12, 12, '#C2643E'); rect(207, 48, 14, 3, '#A9522F'); hl(208, 51, 12, '#D8794F'); rect(217, 51, 2, 10, '#A9522F');
      const sway = reduce ? 0 : Math.round(Math.sin(t * 1.3) * 0.6);
      rect(212 + sway, 30, 4, 19, '#3E8E5A'); rect(213 + sway, 30, 1, 18, '#5FB57A'); rect(206, 37, 6, 6, '#3E8E5A'); rect(207, 37, 2, 2, '#5FB57A'); rect(216 + sway, 36, 7, 8, '#2C6B43'); rect(217 + sway, 36, 2, 2, '#3E8E5A'); rect(209, 43, 4, 5, '#2C6B43'); rect(210 + sway, 27, 7, 4, '#3E8E5A');
    } },
    { y: 4.95, d: () => { // bookshelf
      shade(274, 80, 46, 3); rect(272, 10, 48, 70, '#5E3B24'); rect(274, 12, 44, 66, '#7A4E32');
      const bc = [C.ink, C.red, C.honey, '#006A60', '#5A78C8', '#F8F6F0', '#7A4E8C', '#E8A84A'];
      for (let s = 0; s < 4; s++) { const sy = 14 + s * 16; rect(274, sy + 13, 44, 3, '#5E3B24'); hl(274, sy + 13, 44, '#8A5A3B'); let x = 276, i = s * 3 + 1;
        while (x < 314) { const w = 3 + (i % 3), hh = 9 + (i % 3); if (i % 7 === 3) { rect(x, sy + 13 - 6, 8, 3, bc[(i + 2) % 8]); rect(x, sy + 13 - 9, 7, 3, bc[(i + 4) % 8]); x += 10; i++; continue; }
          rect(x, sy + 13 - hh, w, hh, bc[i % 8]); rect(x, sy + 13 - hh, 1, hh, 'rgba(255,255,255,.18)'); rect(x, sy + 15 - hh, w, 1, 'rgba(0,0,0,.18)'); x += w + 1; i++; } }
      rect(300, 4, 14, 8, '#F8F6F0'); rect(301, 5, 12, 6, '#9EF2E4'); rect(304, 7, 6, 2, '#006A60'); // small frame on top
    } },
    { y: 8.95, d: () => { // coffee counter
      shade(288, 144, 32, 3); rect(286, 102, 34, 6, '#C48E63'); hl(286, 102, 34, '#D9A677'); rect(288, 108, 32, 36, '#8A5A3B'); box(290, 110, 14, 30, '#9C6A45', '#6B4329'); box(305, 110, 14, 30, '#9C6A45', '#6B4329'); rect(301, 124, 2, 3, C.honey); rect(306, 124, 2, 3, C.honey);
      box(292, 92, 12, 11, '#C9CED9', '#7C8296'); rect(294, 90, 8, 2, '#4A4F60'); rect(304, 95, 3, 4, '#7C8296'); hl(293, 93, 10, '#E9EDF3'); // kettle
      box(309, 96, 6, 7, '#F8F6F0', '#BDB3A4'); rect(310, 97, 4, 1, C.red); box(314, 98, 5, 5, '#F6E27A', '#C9A84A');
    } },
    { y: 8.4, d: () => { // beanbag
      shade(244, 132, 30, 3); rect(244, 116, 30, 18, '#D64545'); rect(246, 112, 26, 6, '#E06060'); rect(248, 114, 12, 3, '#EE8080'); rect(244, 130, 30, 4, '#B53838'); rect(250, 120, 18, 1, '#B53838');
    } },
    { y: 9.95, d: (t) => { // sakuin pedestal + phone
      shade(80, 160, 34, 3); box(80, 146, 32, 16, '#FBF8F2', '#CFC3AE'); hl(81, 147, 30, '#FFFFFF'); rect(80, 158, 32, 4, '#E9DDC8'); rect(86, 152, 20, 3, '#22348C'); rect(88, 153, 16, 1, '#F8F6F0');
      const bob = reduce ? 0 : Math.round(Math.sin(t * 2) * 1.2);
      if (!reduce) { ctx.fillStyle = 'rgba(158,242,228,' + (0.18 + 0.08 * Math.sin(t * 2)).toFixed(2) + ')'; ctx.fillRect(86, 118 + bob, 20, 30); }
      box(89, 121 + bob, 15, 25, '#F4FBF8', '#1C1C20'); rect(94, 122 + bob, 5, 1, '#1C1C20');
      rect(91, 125 + bob, 11, 7, '#9EF2E4'); rect(92, 126 + bob, 4, 1, '#006A60'); rect(92, 128 + bob, 7, 2, '#006A60');
      for (let i = 0; i < 3; i++) { rect(91, 134 + i * 3 + bob, 2, 2, ['#E50914', '#1DB954', '#FF3D3D'][i]); rect(94, 134 + i * 3 + bob, 7, 1, '#B9C7C2'); }
      if (!reduce) { const s = Math.floor(t * 2) % 4; if (s < 2) { rect(85, 123 + bob, 1, 1, '#FFFFFF'); rect(84, 124 + bob, 3, 1, 'rgba(255,255,255,.6)'); } else { rect(107, 131 + bob, 1, 1, '#FFFFFF'); rect(106, 132 + bob, 3, 1, 'rgba(255,255,255,.6)'); } }
    } },
    { y: 10.95, d: () => { // wip shelf + covered object + tools
      shade(206, 172, 38, 3); rect(204, 158, 40, 4, '#C48E63'); hl(204, 158, 40, '#D9A677'); rect(206, 162, 36, 10, '#8A5A3B'); rect(208, 164, 32, 6, '#6B4329');
      rect(211, 143, 26, 15, '#E3DBCB'); rect(211, 143, 26, 2, '#F1EBDF'); rect(215, 149, 8, 1, '#C9BFAE'); rect(226, 152, 8, 1, '#C9BFAE'); rect(210, 156, 28, 2, '#D2C8B6');
      rect(227, 137, 11, 7, C.honey); rect(228, 139, 9, 1, '#5E3B24'); rect(228, 141, 6, 1, '#5E3B24'); rect(232, 135, 1, 2, '#5E3B24');
      rect(238, 148, 2, 10, '#7C8296'); rect(237, 146, 4, 3, '#4A4F60'); // screwdriver
    } },
    { y: 5.6, d: () => { // chair
      shade(150, 86, 20, 2); rect(150, 74, 18, 4, '#2A2A2E'); rect(157, 78, 4, 6, '#4A4F60'); rect(151, 84, 16, 2, '#4A4F60'); rect(151, 86, 2, 1, '#1C1C20'); rect(165, 86, 2, 1, '#1C1C20');
      if (!(task === 'code' && !maker.moving)) { box(150, 60, 18, 15, '#3A3F55', '#22252E'); rect(152, 62, 14, 2, '#4A5070'); }
    } },
    { y: 6.9, d: () => { // backpack by the bed
      shade(82, 108, 12, 2); box(82, 96, 12, 13, '#006A60', '#004A43'); rect(84, 98, 8, 3, '#00857A'); rect(84, 103, 8, 4, '#005A52'); rect(87, 104, 2, 1, C.honey);
    } }
  ];

  // ---------- light ----------
  const lc = document.createElement('canvas'); lc.width = W; lc.height = H; const lx = lc.getContext('2d');
  function sunbeam(t) {
    if (!S.sun) return;
    const a = S.k === 'dusk' ? 0.16 : 0.13;
    ctx.fillStyle = S.sun + a + ')'; ctx.beginPath(); ctx.moveTo(128, 37); ctx.lineTo(224, 37); ctx.lineTo(262, 150); ctx.lineTo(150, 150); ctx.closePath(); ctx.fill();
    ctx.fillStyle = S.sun + (a * 0.7) + ')'; ctx.fillRect(150, 118, 112, 32);
    if (!reduce) for (const m of motes) { const y = m.y + Math.sin(t * 0.6 + m.p) * 6, x = m.x + Math.cos(t * 0.4 + m.p) * 4 + (y - 40) * 0.35; rect(x, y, 1, 1, 'rgba(255,250,230,.7)'); }
  }
  function nightLight(t) {
    if (!S.night) return;
    lx.globalCompositeOperation = 'source-over'; lx.fillStyle = '#3A4178'; lx.fillRect(0, 0, W, H);
    lx.fillStyle = '#FFFFFF'; lx.fillRect(128, 6, 96, 30);
    lx.globalCompositeOperation = 'lighter';
    const add = (x, y, r, c) => { const g = lx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); lx.fillStyle = g; lx.fillRect(x - r, y - r, r * 2, r * 2); };
    const fl = reduce ? 1 : 0.97 + 0.03 * Math.sin(t * 7);
    add(124, 40, 92, 'rgba(255,205,140,' + (0.85 * fl).toFixed(3) + ')'); add(158, 46, 62, 'rgba(150,200,255,.55)'); add(176, 20, 70, 'rgba(120,140,220,.35)');
    add(96, 136, 30, 'rgba(160,255,235,.6)'); add(131, 46, 20, 'rgba(255,210,150,.5)'); add(186, 60, 12, 'rgba(200,170,255,.5)');
    for (const [bx, by, on] of lightsBulbs) if (on) add(bx, by, 14, 'rgba(255,200,150,.45)');
    ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(lc, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    const glow = (x, y, r, c) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
    glow(124, 36, 30, 'rgba(255,180,80,.18)'); glow(158, 44, 30, 'rgba(110,190,255,.10)'); glow(96, 132, 18, 'rgba(120,240,220,.14)');
    for (const [bx, by, on] of lightsBulbs) if (on) glow(bx, by, 5, 'rgba(255,200,140,.35)');
    ctx.globalCompositeOperation = 'source-over';
  }
  // ---------- input ----------
  const keys = new Set();
  let dlgOpen = false, lastInputTouch = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  window.addEventListener('keydown', (e) => {
    if (dlgOpen) { if (e.key === 'Escape') closePanel(); return; }
    if (document.body.classList.contains('simple')) return;
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) { keys.add(k); player.route = []; e.preventDefault(); lastInputTouch = false; hideHint(); }
    if ((k === 'e' || k === 'enter' || k === ' ') && document.activeElement === cv) { const n = nearest(); if (n) { e.preventDefault(); open(n); } }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

  function toLogical(ev) { const b = cv.getBoundingClientRect(); return [(ev.clientX - b.left) / b.width * VW + camX, (ev.clientY - b.top) / b.height * H]; }
  function hit(px, py) {
    const mx = maker.x * T, my = maker.y * T; if (Math.abs(px - mx) < 8 && py > my - 22 && py < my + 2) return 'maker';
    for (const k in things) { const [x, y, w, h] = things[k].r; if (px >= x && px < x + w && py >= y && py < y + h) return k; } return null;
  }
  cv.addEventListener('pointerdown', (ev) => {
    if (dlgOpen) return; lastInputTouch = ev.pointerType !== 'mouse'; hideHint();
    const [px, py] = toLogical(ev), k = hit(px, py);
    if (k) goTo(k, true); else { player.route = path([player.x, player.y], [px / T, py / T]); player.onArrive = null; }
  });
  cv.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'mouse') { const [px, py] = toLogical(ev); cv.style.cursor = hit(px, py) ? 'pointer' : 'default'; } });

  function goTo(k, andOpen) {
    const target = k === 'maker' ? [maker.x + (maker.y > 6 ? 0 : 0.2), maker.y + 0.9] : things[k].s;
    player.route = path([player.x, player.y], target);
    player.onArrive = () => { player.f = k === 'maker' ? 'up' : things[k].f; if (andOpen) open(k); };
    if (!player.route.length) player.onArrive();
  }
  function nearest() {
    let best = null, bd = 1.7;
    const md = Math.hypot(player.x - maker.x, player.y - maker.y); if (md < bd) { bd = md; best = 'maker'; }
    for (const k in things) { const [sx, sy] = things[k].s, d = Math.hypot(player.x - sx, player.y - sy); if (d < bd) { bd = d; best = k; } }
    return best;
  }

  function movePlayerKeys(dt) {
    let dx = 0, dy = 0;
    if (keys.has('arrowleft') || keys.has('a')) dx -= 1; if (keys.has('arrowright') || keys.has('d')) dx += 1;
    if (keys.has('arrowup') || keys.has('w')) dy -= 1; if (keys.has('arrowdown') || keys.has('s')) dy += 1;
    if (!dx && !dy) return false;
    const n = Math.hypot(dx, dy), st = player.speed * dt;
    const can = (x, y) => [[-0.3, -0.15], [0.3, -0.15], [-0.3, 0.15], [0.3, 0.15]].every(([ox, oy]) => free(Math.floor(x + ox), Math.floor(y + oy)));
    const nx = player.x + dx / n * st, ny = player.y + dy / n * st;
    if (can(nx, player.y)) player.x = nx; if (can(player.x, ny)) player.y = ny;
    player.f = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    player.moving = true; player.t += dt; return true;
  }

  // ---------- UI bridge ----------
  const prompt = document.getElementById('prompt'), hintEl = document.getElementById('hint');
  let hintShown = true;
  function hideHint() { if (hintShown) { hintShown = false; hintEl.classList.add('gone'); } }
  function open(k) { window.KC_openPanel(k); dlgOpen = true; keys.clear(); if (k === 'maker') say(); }
  function closePanel() { window.KC_closePanel(); }
  window.KC_panelClosed = () => { dlgOpen = false; cv.focus({ preventScroll: true }); };
  window.KC_setLang = (l) => { lang = l; };
  window.KC_goTo = (k) => goTo(k, true);
  function say() { bubble = { text: pick(L().says), t: 3.2 }; }

  function updatePrompt() {
    const n = dlgOpen ? null : nearest();
    if (!n || lastInputTouch) { prompt.hidden = true; return; }
    const b = cv.getBoundingClientRect(), sx = b.width / VW;
    const p = n === 'maker' ? [maker.x * T, maker.y * T - 26] : [things[n].r[0] + things[n].r[2] / 2, things[n].r[1] - 2];
    prompt.hidden = false; prompt.textContent = L().press + ' · ' + L().names[n];
    const below = p[1] < 22; prompt.classList.toggle('below', below);
    if (below) p[1] = n === 'maker' ? maker.y * T + 4 : things[n].r[1] + things[n].r[3] + 3;
    prompt.style.left = Math.max(40, Math.min(b.width - 40, (p[0] - camX) * sx)) + 'px'; prompt.style.top = (p[1] * (b.height / H)) + 'px';
  }

  // ---------- loop ----------
  let last = performance.now(), time = 0, idleSay = 9, dtLast = 0.016;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt; dtLast = dt;
    if (!document.body.classList.contains('simple')) {
      if (!movePlayerKeys(dt)) stepChar(player, dt);
      updateMaker(dt);
      codeScroll += task === 'code' ? dt * 3 : 0;
      if (!reduce) { idleSay -= dt; if (idleSay <= 0) { if (!bubble && Math.hypot(player.x - maker.x, player.y - maker.y) < 4) say(); idleSay = 10 + Math.random() * 8; } }
      if (bubble) { bubble.t -= dt; if (bubble.t <= 0) bubble = null; }
      draw(time);
      updatePrompt();
    }
    requestAnimationFrame(frame);
  }

  function draw(t) {
    const want = Math.max(0, Math.min(W - VW, player.x * T - VW / 2)); camX += (want - camX) * (reduce ? 1 : 0.12); if (Math.abs(want - camX) < 0.3) camX = want;
    ctx.setTransform(1, 0, 0, 1, -Math.round(camX), 0);
    ctx.clearRect(0, 0, W, H);
    drawWall(t, dtLast); drawFloor(); sunbeam(t);
    const list = drawables.map((o) => ({ y: o.y, fn: () => o.d(t) }));
    list.push({ y: player.y, fn: () => drawChar(player) });
    const sitting = task === 'code' && !maker.moving;
    list.push({ y: sitting ? 5.0 : maker.y, fn: () => drawChar(maker, { sit: sitting, typing: sitting }) });
    list.sort((a, b) => a.y - b.y).forEach((o) => o.fn());
    // particles
    steam = steam.filter((p) => (p.y -= 0.35, p.a -= 0.015, p.a > 0)); for (const p of steam) rect(p.x, p.y, 2, 2, 'rgba(255,255,255,' + p.a.toFixed(2) + ')');
    drops = drops.filter((p) => (p.y += 0.6, p.y < 50)); for (const p of drops) rect(p.x, p.y, 1, 2, '#8EC9F0');
    nightLight(t);
    // bubble
    const lab = bubble ? bubble.text : (Math.hypot(player.x - maker.x, player.y - maker.y) < 2.2 && task !== 'walk' ? '· ' + L().doing[task] + ' ·' : null);
    if (lab) {
      ctx.font = '8px "Pixelify Sans", monospace'; const tw = Math.ceil(ctx.measureText(lab).width) + 8;
      let bx = Math.round(maker.x * T - tw / 2), by = Math.round(maker.y * T - 44); bx = Math.max(camX + 2, Math.min(camX + VW - tw - 2, bx)); by = Math.max(2, by);
      rect(bx - 1, by - 1, tw + 2, 14, '#1C1824'); rect(bx, by, tw, 12, C.white); rect(Math.round(maker.x * T) - 2, by + 12, 5, 2, '#1C1824'); rect(Math.round(maker.x * T) - 1, by + 12, 3, 2, C.white); rect(Math.round(maker.x * T), by + 14, 1, 1, '#1C1824');
      ctx.fillStyle = C.ink; ctx.textBaseline = 'middle'; ctx.fillText(lab, bx + 4, by + 6.5);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  // KanaCraft mark (the brand path, scaled in the poster)
  const KLOGO = new Path2D(document.getElementById('kc-logo-path').getAttribute('d'));
  requestAnimationFrame(frame);
})();
