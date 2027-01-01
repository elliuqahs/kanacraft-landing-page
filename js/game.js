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
  function mk(x, y, shirt, pants, hair) { return { x, y, f: 'down', moving: false, t: 0, route: [], shirt, pants, hair, speed: 3.2, onArrive: null }; }
  const player = mk(5.5, 4.2, C.red, '#3A3F55', '#5B3A24');
  const maker = mk(9.9, 5.2, C.ink, '#2A2A2E', C.hair);
  maker.speed = 2.2;

  function stepChar(ch, dt) {
    if (!ch.route.length) { ch.moving = false; return; }
    const [tx, ty] = ch.route[0], dx = tx - ch.x, dy = ty - ch.y, d = Math.hypot(dx, dy), st = ch.speed * dt;
    ch.moving = true; ch.t += dt;
    if (Math.abs(dx) > Math.abs(dy)) ch.f = dx > 0 ? 'right' : 'left'; else ch.f = dy > 0 ? 'down' : 'up';
    if (d <= st) { ch.x = tx; ch.y = ty; ch.route.shift(); if (!ch.route.length) { ch.moving = false; const cb = ch.onArrive; ch.onArrive = null; if (cb) cb(); } }
    else { ch.x += dx / d * st; ch.y += dy / d * st; }
  }

  function drawChar(ch, opt) {
    const px = Math.round(ch.x * T) - 6, py = Math.round(ch.y * T) - 20;
    const walk = ch.moving ? Math.floor(ch.t * 8) % 2 : 0;
    const sit = opt && opt.sit, typing = opt && opt.typing;
    rect(px + 2, py + 19, 8, 2, 'rgba(0,0,0,.18)'); // shadow
    // legs
    if (!sit) {
      rect(px + 3, py + 14, 2, 5 - (walk ? 1 : 0), ch.pants); rect(px + 7, py + 14, 2, 5 - (walk ? 0 : 1), ch.pants);
      rect(px + 3, py + 18 - (walk ? 1 : 0), 2, 1, C.dark); rect(px + 7, py + 18 - (walk ? 0 : 1), 2, 1, C.dark);
    } else { rect(px + 3, py + 14, 6, 3, ch.pants); }
    // body
    rect(px + 2, py + 8, 8, 7, ch.shirt);
    const arm = typing ? (Math.floor(ch.t * 10) % 2) : 0;
    rect(px + 1, py + 9 + arm, 2, 5, ch.shirt); rect(px + 9, py + 9 + (typing ? 1 - arm : 0), 2, 5, ch.shirt);
    rect(px + 1, py + 13 + arm, 2, 1, C.skin); rect(px + 9, py + 13 + (typing ? 1 - arm : 0), 2, 1, C.skin);
    // head
    rect(px + 3, py + 2, 6, 6, C.skin);
    rect(px + 3, py + 1, 6, 2, ch.hair);
    if (ch.f === 'up') { rect(px + 3, py + 2, 6, 5, ch.hair); }
    else if (ch.f === 'left') { rect(px + 7, py + 2, 2, 3, ch.hair); rect(px + 4, py + 4, 1, 1, C.dark); }
    else if (ch.f === 'right') { rect(px + 3, py + 2, 2, 3, ch.hair); rect(px + 7, py + 4, 1, 1, C.dark); }
    else { rect(px + 4, py + 4, 1, 1, C.dark); rect(px + 7, py + 4, 1, 1, C.dark); rect(px + 5, py + 6, 2, 1, C.skinD); }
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
    if (task === 'coffee' && Math.random() < dt * 6) steam.push({ x: 298 + Math.random() * 4, y: 112, a: 1 });
    if (task === 'plant' && Math.random() < dt * 8) drops.push({ x: 212 + Math.random() * 6, y: 40, v: 20 });
    if (taskLeft <= 0) nextTask();
  }

  // ---------- scene ----------
  function sky() {
    const h = new Date().getHours();
    if (h >= 6 && h < 16) return { top: '#8EC9F0', bot: '#CFE8F7', night: false, lit: 0.15 };
    if (h >= 16 && h < 19) return { top: '#F08A5D', bot: '#F6C89A', night: false, lit: 0.45 };
    return { top: '#1A1D2E', bot: '#2E3350', night: true, lit: 0.8 };
  }
  const S = sky();
  const city = []; // skyline rects seeded
  (function () { let s = 7; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280; let x = 130; while (x < 224) { const w = 8 + Math.floor(r() * 12), h = 10 + Math.floor(r() * 18); city.push({ x, w, h, win: [] }); for (let wy = 0; wy < h - 4; wy += 4) for (let wx = 2; wx < w - 2; wx += 3) city[city.length - 1].win.push([wx, wy, r() < S.lit]); x += w + 1; } })();
  let clouds = [{ x: 140, y: 12 }, { x: 190, y: 18 }];

  function drawWindow(t) {
    const x = 128, y = 6, w = 96, h = 30;
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, S.top); g.addColorStop(1, S.bot);
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    if (S.night) for (let i = 0; i < 14; i++) rect(x + (i * 37 % w), y + (i * 11 % 14), 1, 1, i % 3 ? '#C9D3FF' : C.white);
    else if (!reduce) for (const c of clouds) { c.x += 0.05; if (c.x > x + w) c.x = x - 20; rect(c.x, y + c.y - 6, 14, 3, 'rgba(255,255,255,.85)'); rect(c.x + 3, y + c.y - 8, 7, 2, 'rgba(255,255,255,.85)'); }
    for (const b of city) {
      const by = y + h - b.h; rect(b.x, by, b.w, b.h, S.night ? '#2A2F48' : '#7C8AA3');
      for (const [wx, wy, on] of b.win) rect(b.x + wx, by + 2 + wy, 1, 2, on ? (S.night ? '#F6D37A' : '#E9EEF5') : (S.night ? '#1F2338' : '#6A7690'));
    }
    if (!reduce && S.night && Math.floor(t * 1.5) % 4 === 0) rect(x + 60, y + h - 3, 3, 1, C.red);
    // frame
    rect(x - 3, y - 3, w + 6, 3, C.trim); rect(x - 3, y + h, w + 6, 4, C.trim); rect(x - 3, y, 3, h, C.trim); rect(x + w, y, 3, h, C.trim); rect(x + w / 2 - 1, y, 2, h, C.trim);
    rect(x - 5, y + h + 3, w + 10, 2, C.wallDark);
  }

  function drawWall(t) {
    rect(0, 0, W, 48, C.wall);
    for (let x = 0; x < W; x += 8) rect(x, 0, 1, 48, 'rgba(0,0,0,.025)');
    rect(0, 44, W, 4, C.trim);
    drawWindow(t);
    // door
    rect(82, 8, 28, 40, C.woodD); rect(84, 10, 24, 38, C.wood); rect(86, 12, 20, 14, C.woodL); rect(86, 29, 20, 16, C.woodL); rect(104, 30, 2, 2, C.honey);
    // poster (KanaCraft)
    rect(30, 10, 22, 28, C.paper); rect(31, 11, 20, 26, C.ink);
    ctx.save(); ctx.translate(34, 15); ctx.scale(14 / 64, 14 / 64); ctx.fillStyle = C.paper; ctx.fill(KLOGO); ctx.restore();
    rect(33, 32, 16, 2, C.red);
    // note board + notes
    rect(232, 8, 40, 30, C.woodD); rect(234, 10, 36, 26, '#C9A978');
    const nc = ['#F6E27A', '#F8F6F0', '#F3B6A4', '#A8D8C8', '#F6E27A', '#C9D3FF', '#F8F6F0'];
    for (let i = 0; i < notes; i++) { const nx = 237 + (i % 4) * 8, ny = 12 + Math.floor(i / 4) * 11; rect(nx, ny, 7, 8, nc[i]); rect(nx + 3, ny, 1, 1, C.red); rect(nx + 1, ny + 3, 5, 1, 'rgba(0,0,0,.2)'); }
    // wall clock
    rect(60, 12, 12, 12, C.dark); rect(61, 13, 10, 10, C.paper); const hh = new Date().getHours() % 12, mm = new Date().getMinutes();
    const cx = 66, cy = 18; ctx.strokeStyle = C.dark; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx + .5, cy + .5); ctx.lineTo(cx + .5 + 3 * Math.sin(hh / 6 * Math.PI), cy + .5 - 3 * Math.cos(hh / 6 * Math.PI)); ctx.moveTo(cx + .5, cy + .5); ctx.lineTo(cx + .5 + 4 * Math.sin(mm / 30 * Math.PI), cy + .5 - 4 * Math.cos(mm / 30 * Math.PI)); ctx.stroke();
  }

  function drawFloor() {
    for (let y = 48; y < H; y += 8) { rect(0, y, W, 8, (y / 8) % 2 ? C.floor : C.floor2); rect(0, y + 7, W, 1, C.floorLine); }
    for (let y = 48, i = 0; y < H; y += 8, i++) for (let x = (i % 2) * 24; x < W; x += 48) rect(x, y, 1, 7, C.floorLine);
    // rug
    rect(96, 96, 96, 56, C.ink); rect(100, 100, 88, 48, '#2E45A8'); for (let x = 104; x < 184; x += 8) rect(x, 122, 4, 4, C.honey);
    // left wall edge
    rect(0, 48, 6, H - 48, C.wallDark);
  }

  let codeScroll = 0;
  const drawables = [
    { y: 6.9, d: (t) => { // bed
      rect(16, 50, 64, 56, C.woodD); rect(18, 52, 60, 52, C.sheet); rect(22, 54, 22, 12, C.white); rect(18, 70, 60, 34, C.blanket);
      for (let x = 20; x < 76; x += 8) rect(x, 72, 4, 30, C.blanketD); rect(16, 104, 64, 6, C.woodD);
      // cat
      const cx = 50, cy = 80, tail = reduce ? 0 : Math.round(Math.sin(t * 3));
      rect(cx, cy, 14, 7, C.honey); rect(cx + 2, cy + 1, 2, 5, '#C98A22'); rect(cx + 6, cy + 1, 2, 5, '#C98A22');
      rect(cx + 12, cy - 3, 7, 7, C.honey); rect(cx + 12, cy - 5, 2, 2, C.honey); rect(cx + 17, cy - 5, 2, 2, C.honey); rect(cx + 14, cy, 1, 1, C.dark); rect(cx + 17, cy, 1, 1, C.dark);
      rect(cx - 4, cy + 4 + tail, 5, 2, C.honey);
      if (!reduce) { const z = (t * 0.6) % 1; ctx.fillStyle = 'rgba(34,52,140,' + (1 - z).toFixed(2) + ')'; ctx.font = '7px "Pixelify Sans", monospace'; ctx.fillText('z', cx + 20 + z * 4, cy - 6 - z * 10); }
    } },
    { y: 4.2, d: () => { // floor lamp
      rect(117, 30, 14, 8, C.honey); rect(119, 29, 10, 2, '#F6D37A'); rect(123, 38, 2, 30, C.metal); rect(119, 68, 10, 3, C.metal);
      if (S.night) { const g = ctx.createRadialGradient(124, 40, 2, 124, 40, 40); g.addColorStop(0, 'rgba(246,211,122,.35)'); g.addColorStop(1, 'rgba(246,211,122,0)'); ctx.fillStyle = g; ctx.fillRect(84, 0, 80, 90); }
    } },
    { y: 4.95, d: (t) => { // desk + monitors + chair back handled separately
      rect(128, 50, 64, 22, C.woodL); rect(128, 66, 64, 6, C.wood); rect(130, 72, 3, 10, C.woodD); rect(187, 72, 3, 10, C.woodD);
      for (const mx of [134, 160]) {
        rect(mx, 36, 24, 16, C.dark); rect(mx + 1, 37, 22, 13, '#10141F'); rect(mx + 11, 52, 2, 3, C.metal); rect(mx + 7, 54, 10, 2, C.metal);
        const busy = task === 'code';
        for (let i = 0; i < 5; i++) { const ln = (i + Math.floor(codeScroll)) % 7, w = [12, 8, 16, 6, 14, 10, 18][ln]; rect(mx + 3 + (ln % 3) * 2, 38 + i * 2.4, busy ? w : Math.min(w, 8), 1, [C.mint, '#C9D3FF', C.honey, '#F3B6A4', C.mint, C.white, '#C9D3FF'][ln]); }
      }
      rect(140, 60, 26, 4, C.dark); rect(170, 60, 6, 4, '#3A3F55'); // keyboard, mouse
      rect(178, 54, 6, 6, C.paper); rect(179, 55, 4, 1, C.honey); // mug
    } },
    { y: 3.9, d: () => { // plant
      rect(208, 50, 12, 12, C.pot); rect(207, 48, 14, 3, '#A9522F');
      rect(210, 36, 3, 13, C.leafD); rect(213, 32, 4, 17, C.leaf); rect(206, 38, 5, 6, C.leaf); rect(216, 38, 6, 7, C.leafD); rect(211, 30, 5, 4, C.leaf);
    } },
    { y: 4.95, d: () => { // bookshelf
      rect(274, 12, 46, 68, C.woodD); rect(276, 14, 42, 64, C.wood);
      const bc = [C.ink, C.red, C.honey, C.teal, '#5A78C8', C.paper, '#7A4E8C'];
      for (let s = 0; s < 4; s++) { const sy = 16 + s * 16; rect(276, sy + 13, 42, 2, C.woodD); let x = 278; let i = s * 3; while (x < 314) { const w = 3 + (i % 3); rect(x, sy + 2 + (i % 2), w, 11 - (i % 2), bc[i % bc.length]); x += w + 1; i++; } }
    } },
    { y: 8.95, d: () => { // coffee counter
      rect(288, 106, 32, 38, C.woodD); rect(288, 104, 32, 6, C.woodL); rect(290, 110, 28, 30, C.wood); rect(302, 122, 4, 2, C.honey);
      rect(294, 96, 10, 9, C.metal); rect(296, 94, 6, 2, C.dark); rect(304, 99, 3, 3, C.metal); // kettle
      rect(309, 98, 6, 7, C.paper); rect(310, 99, 4, 1, C.red); // mug
    } },
    { y: 9.95, d: (t) => { // sakuin pedestal + phone
      rect(80, 146, 32, 14, C.paper); rect(80, 158, 32, 4, C.trim); rect(84, 144, 24, 3, C.wallDark);
      const bob = reduce ? 0 : Math.round(Math.sin(t * 2) * 1.2);
      rect(89, 122 + bob, 14, 24, C.dark); rect(90, 123 + bob, 12, 22, '#F4FBF8');
      rect(91, 126 + bob, 10, 6, C.mint); rect(92, 134 + bob, 8, 2, C.teal); rect(92, 138 + bob, 6, 2, '#B9C7C2'); rect(92, 141 + bob, 7, 2, '#B9C7C2');
      if (!reduce && Math.floor(t * 2) % 3 === 0) { rect(86, 124 + bob, 1, 1, C.white); rect(106, 130 + bob, 1, 1, C.white); }
    } },
    { y: 10.95, d: () => { // wip shelf + covered object
      rect(206, 160, 36, 12, C.woodD); rect(208, 158, 32, 3, C.woodL);
      rect(212, 144, 24, 14, '#D9D2C4'); rect(212, 144, 24, 2, '#EDE7DB'); rect(218, 150, 12, 1, '#BFB6A6');
      rect(226, 138, 10, 7, C.honey); rect(227, 140, 8, 1, C.dark); // WIP tag
    } },
    { y: 5.6, d: () => { // chair
      rect(150, 74, 18, 4, C.dark); rect(157, 78, 4, 6, C.metal); rect(152, 84, 14, 2, C.metal);
      if (!(task === 'code' && !maker.moving)) rect(150, 64, 18, 10, '#2A2A2E');
    } }
  ];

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
  let last = performance.now(), time = 0, idleSay = 9;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt;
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
    drawWall(t); drawFloor();
    const list = drawables.map((o) => ({ y: o.y, fn: () => o.d(t) }));
    list.push({ y: player.y, fn: () => drawChar(player) });
    const sitting = task === 'code' && !maker.moving;
    list.push({ y: sitting ? 5.0 : maker.y, fn: () => drawChar(maker, { sit: sitting, typing: sitting }) });
    list.sort((a, b) => a.y - b.y).forEach((o) => o.fn());
    // particles
    steam = steam.filter((p) => (p.y -= 0.35, p.a -= 0.015, p.a > 0)); for (const p of steam) rect(p.x, p.y, 2, 2, 'rgba(255,255,255,' + p.a.toFixed(2) + ')');
    drops = drops.filter((p) => (p.y += 0.6, p.y < 50)); for (const p of drops) rect(p.x, p.y, 1, 2, '#8EC9F0');
    // night light
    if (S.night) { ctx.fillStyle = 'rgba(20,24,52,.28)'; ctx.fillRect(0, 0, W, H); const g = ctx.createRadialGradient(160, 50, 4, 160, 50, 90); g.addColorStop(0, 'rgba(158,242,228,.22)'); g.addColorStop(1, 'rgba(158,242,228,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    // bubble
    const lab = bubble ? bubble.text : (Math.hypot(player.x - maker.x, player.y - maker.y) < 2.2 && task !== 'walk' ? '· ' + L().doing[task] + ' ·' : null);
    if (lab) {
      ctx.font = '8px "Pixelify Sans", monospace'; const tw = Math.ceil(ctx.measureText(lab).width) + 8;
      let bx = Math.round(maker.x * T - tw / 2), by = Math.round(maker.y * T - 38); bx = Math.max(camX + 2, Math.min(camX + VW - tw - 2, bx)); by = Math.max(2, by);
      rect(bx, by, tw, 12, C.white); rect(bx, by + 12, tw, 1, 'rgba(0,0,0,.15)'); rect(Math.round(maker.x * T) - 1, by + 12, 3, 2, C.white);
      ctx.fillStyle = C.ink; ctx.textBaseline = 'middle'; ctx.fillText(lab, bx + 4, by + 6.5);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  // KanaCraft mark (the brand path, scaled in the poster)
  const KLOGO = new Path2D(document.getElementById('kc-logo-path').getAttribute('d'));
  requestAnimationFrame(frame);
})();
