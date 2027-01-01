import { Application, Container, RenderTexture, Sprite, Texture, TextureSource, TilingSprite } from 'pixi.js';
import { bakeSky, bakeFacade, bakeCloud, bakeTown, bakeCar, CITY_PX, CITY_PY, LOT, GROUND } from './sprites/city';
import { buildAtlas, spriteKey, type SpriteDef } from './atlas';
import { gradeFilter, paletteTexture } from './filter';
import { GRADE } from './grade';
import { tileToScreen, screenToTile } from './iso';
import { Pix } from './pix';
import { R } from './palette';
import { bakeRoom, bakeView, bulbs, ROOM_OX, ROOM_OY, ROOM_W, ROOM_H, RX, RY, WIN, type TimeKey } from './sprites/room';
import { character, LOOKS } from './sprites/objects';
import { ITEM } from './items';
import { DEFAULT_WORLD, type Placed } from './world';
import { useKC, resolveTime, bus } from './store';
import { Sfx } from './audio';

TextureSource.defaultOptions.scaleMode = 'nearest';

/** light-map halo: smooth on purpose, the grade filter dithers the result back to the palette */
function halo(r: number, rgb: string, a = 1) {
  const cv = document.createElement('canvas'); cv.width = cv.height = r * 2; const g = cv.getContext('2d')!;
  const gr = g.createRadialGradient(r, r, 0, r, r, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(0.55, `rgba(${rgb},${a * 0.35})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2); const t = Texture.from(cv); t.source.scaleMode = 'nearest'; return t;
}
const texOf = (p: Pix) => { const t = Texture.from(p.toCanvas()); t.source.scaleMode = 'nearest'; return t; };
function puffFrames() { return [0, 1, 2, 3].map((f) => { const p = new Pix(28, 14); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, r = 4 + f * 3; const x = 14 + Math.cos(a) * r, y = 8 + Math.sin(a) * r * 0.5 - f; if (f < 3 || i % 2) p.rect(Math.round(x), Math.round(y), f < 2 ? 2 : 1, f < 2 ? 2 : 1, f < 2 ? R.paper[3] : R.paper[2]); } return texOf(p); }); }

/** rim around the union of all frames' pixels: 1px ring per colour, inner first */
function rim(frames: Pix[], cs: number[]) {
  const n = cs.length, w = frames[0].w, h = frames[0].h, o = new Pix(w + n * 2, h + n * 2);
  const src = new Pix(w + n * 2, h + n * 2); for (const f of frames) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (f.get(x, y)) src.set(x + n, y + n, 1);
  for (const c of cs) {
    const add: [number, number][] = [];
    for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) if (!src.get(x, y) && (src.get(x - 1, y) || src.get(x + 1, y) || src.get(x, y - 1) || src.get(x, y + 1))) add.push([x, y]);
    for (const [x, y] of add) { src.set(x, y, 1); o.set(x, y, c); }
  }
  return o;
}
const FONT: Record<string, string[]> = { S: ['111', '100', '111', '001', '111'], A: ['010', '101', '111', '101', '101'], K: ['101', '101', '110', '101', '101'], U: ['101', '101', '101', '101', '111'], I: ['111', '010', '010', '010', '111'], N: ['1001', '1101', '1011', '1001', '1001'] };
/** tiny pixel name plate */
function plate(text: string) {
  const gl = [...text].map((ch) => FONT[ch]), w = gl.reduce((a, g) => a + g[0].length + 1, -1) + 6, p = new Pix(w, 11);
  p.rect(1, 0, w - 2, 11, R.ink[0]); p.rect(0, 1, w, 9, R.ink[0]); p.rect(1, 1, w - 2, 9, R.ink[2]); p.rect(2, 8, w - 4, 1, R.mint[2]);
  let x = 3; for (const g of gl) { g.forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') p.set(x + i, 2 + j, R.paper[3]); })); x += g[0].length + 1; }
  return p;
}
/** sparkle marker: something new here */
function sparkle() {
  const p = new Pix(7, 7); for (let i = 0; i < 7; i++) { p.set(3, i, R.glow[0]); p.set(i, 3, R.glow[0]); } p.set(3, 3, R.glow[1]); p.set(3, 2, R.glow[1]); p.set(2, 3, R.glow[1]);
  const o = rim([p], [R.ink[0]]); o.blit(p, 1, 1); return o;
}

export type Engine = { destroy: () => void };
type Live = { it: Placed; def: SpriteDef; s: Sprite; light?: Sprite; rim?: Sprite };
type Actor = { x: number; y: number; f: string; route: [number, number][]; t: number; wait?: number; arrive?: () => void; sheet: Record<string, Texture[]>; s: Sprite };
type P = [number, number];
/** something a visitor can look at, with where to stand and which way to face */
type Spot = { key: string; panel: string; stand: P; look: P };

export async function createEngine(host: HTMLElement): Promise<Engine> {
  const app = new Application();
  await app.init({ resizeTo: host, antialias: false, roundPixels: true, preference: 'webgl', background: '#1B1A2C', resolution: 1, autoDensity: false });
  host.appendChild(app.canvas);
  Object.assign(app.canvas.style, { imageRendering: 'pixelated', display: 'block', touchAction: 'pan-y' });
  const st = () => useKC.getState();
  const sfx = new Sfx(); sfx.setMuted(st().muted);
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  st().set({ touch: window.matchMedia?.('(pointer: coarse)').matches ?? false });

  const atlas = buildAtlas();
  const sheetOf = (look: Parameters<typeof character>[0]) => Object.fromEntries(Object.entries(character(look).sheet).map(([k, v]) => [k, v.map(texOf)])) as Record<string, Texture[]>;
  const puff = puffFrames();

  // ---------- room ----------
  const state = DEFAULT_WORLD;
  const world = new Container(); world.sortableChildren = true;
  let time: TimeKey = resolveTime(st().time);
  const viewCanvas = document.createElement('canvas'); viewCanvas.width = ROOM_W; viewCanvas.height = ROOM_H;
  const viewTex = Texture.from(viewCanvas); viewTex.source.scaleMode = 'nearest';
  const drawView = (t: number) => { const g = viewCanvas.getContext('2d')!; g.clearRect(0, 0, ROOM_W, ROOM_H); g.drawImage(bakeView(time, t).toCanvas(), 0, 0); viewTex.source.update(); };
  drawView(0);
  const view = new Sprite(viewTex); view.zIndex = -3; world.addChild(view);
  const shell = new Sprite(texOf(bakeRoom(state.rugs))); shell.zIndex = -2; world.addChild(shell);
  // around the room: sky and clouds (screen space), two parallax skyline strips, and the apartment block under our room
  const city = new Sprite(), cityGlow = new Sprite(); city.x = cityGlow.x = -CITY_PX; city.y = cityGlow.y = -CITY_PY; city.zIndex = -6; cityGlow.blendMode = 'add'; cityGlow.alpha = 0.55; world.addChild(city);
  const facade = new Sprite(), facadeGlow = new Sprite(); facade.zIndex = -4; world.addChild(facade); facadeGlow.blendMode = 'add'; facadeGlow.alpha = 0.55;
  const back = new Container(), sky = new Sprite();
  let townLamps: [number, number][] = [];
  
  const clouds = [[70, 0.1, 4], [46, 0.2, 2.6], [58, 0.3, 3.3]].map(([w, fy, sp], i) => ({ s: new Sprite(texOf(bakeCloud(w, 11 + i))), x: i * 150 + 20, fy, sp }));
  back.addChild(sky, ...clouds.map((c) => c.s));
  // sky life: birds by day, a blinking plane at night
  const fxLayer = new Container();
  const birdTex = [0, 1].map((f) => { const p = new Pix(5, 3); if (f) { p.set(0, 0, R.ink[0]); p.set(1, 1, R.ink[0]); p.set(2, 2, R.ink[0]); p.set(3, 1, R.ink[0]); p.set(4, 0, R.ink[0]); } else { p.set(0, 2, R.ink[0]); p.set(1, 1, R.ink[0]); p.set(2, 2, R.ink[0]); p.set(3, 1, R.ink[0]); p.set(4, 2, R.ink[0]); } return texOf(p); });
  const birds = reduce ? [] : [0, 1, 2].map((i) => { const s = new Sprite(birdTex[0]); fxLayer.addChild(s); return { s, dx: -i * 7, dy: (i % 2) * 4 + i * 2, ph: i }; });
  let flock = { x: -40, y: 40, wait: 4 };
  const planeTex = [R.red[3], R.paper[4]].map((c) => { const p = new Pix(1, 1); p.set(0, 0, c); return texOf(p); });
  const plane = new Sprite(planeTex[0]); fxLayer.addChild(plane); let planeX = -20;
  const swap = (sp: Sprite | TilingSprite, t: Texture) => { const old = sp.texture; sp.texture = t; if (old && old !== Texture.EMPTY && old !== Texture.WHITE) old.destroy(true); };
  let skyW = 0, skyH = 0;
  const bakeCity = () => {
    const c = bakeTown(time);
    swap(city, texOf(c.body)); swap(cityGlow, texOf(c.glow)); townLamps = c.lamps; { const fc = bakeFacade(time); swap(facade, texOf(fc.body)); swap(facadeGlow, texOf(fc.glow)); } skyW = 0;
  };
  bakeCity();

  // ---------- lights ----------
  const lights = new Container(); const lightsWrap = new Container(); lightsWrap.addChild(lights);
  const LT = { warm: halo(64, '255,190,110', 0.9), cool: halo(40, '120,170,255', 0.55), mint: halo(26, '110,230,210', 0.6), tiny: halo(10, '255,200,140', 0.45) };
  const addLight = (t: Texture, x: number, y: number) => { const s = new Sprite(t); s.anchor.set(0.5); s.blendMode = 'add'; s.x = Math.round(x); s.y = Math.round(y); lights.addChild(s); return s; };
  lights.addChild(cityGlow, facadeGlow);
  const lampLights = townLamps.map(([x, y]) => { const l = addLight(LT.tiny, x, y); l.scale.set(1.6); return l; });
  // cars on the two roads in front of our block
  const carCols = [R.red, R.ink, R.honey, R.mint];
  const cars = [[0, LOT + 16, 1], [0, LOT + 32, -1], [1, LOT + 16, 1], [1, LOT + 32, -1]].map(([axis, lane, dir], i) => {
    const b = bakeCar(axis as 0 | 1, [...carCols[i]]), s = new Sprite(texOf(b.pix)); s.zIndex = -3.5; world.addChild(s);
    return { s, b, axis, lane, dir, pos: -600 + i * 380, v: 38 + i * 7, l: addLight(LT.tiny, 0, 0) };
  });
  const bulbSprites = bulbs().map(([x, y]) => addLight(LT.tiny, x, y));
  const beamCv = document.createElement('canvas'); beamCv.width = ROOM_W; beamCv.height = ROOM_H; const bg = beamCv.getContext('2d')!;
  const F = (fx: number, fy: number): P => [ROOM_OX + fx - fy, ROOM_OY + (fx + fy) / 2];
  bg.fillStyle = 'rgba(255,225,170,0.32)'; bg.beginPath(); [F(64, 14), F(124, 14), F(150, 70), F(90, 70)].forEach(([x, y], i) => (i ? bg.lineTo(x, y) : bg.moveTo(x, y))); bg.closePath(); bg.fill();
  const beamTex = Texture.from(beamCv); beamTex.source.scaleMode = 'nearest';
  const beam = new Sprite(beamTex); beam.blendMode = 'add'; lights.addChild(beam);

  // ---------- furniture (fixed layout) ----------
  const at = (tx: number, ty: number) => { const [sx, sy] = tileToScreen(tx, ty); return [ROOM_OX + sx, ROOM_OY + sy] as const; };
  const live: Live[] = [];
  const occ = new Set<string>();
  for (const it of state.items) {
    const def = atlas.get(spriteKey(it.key, it.v, it.f))!, s = new Sprite(def.frames[0]); world.addChild(s);
    const [x, y] = at(it.tx, it.ty); s.x = x - def.ax; s.y = y - def.ay; s.zIndex = (it.tx + def.fw) + (it.ty + def.fd);
    const l: Live = { it, def, s }; const item = ITEM[it.key];
    if (item.light) { const [cx, cy] = at(it.tx + def.fw / 2, it.ty + def.fd / 2); l.light = addLight(LT[item.light.kind], cx + (it.f ? -item.light.x : item.light.x), cy + item.light.y); }
    if (item.panel) { l.rim = new Sprite(texOf(rim(def.pix, [R.mint[3], R.mint[1]]))); l.rim.x = s.x - 2; l.rim.y = s.y - 2; l.rim.zIndex = s.zIndex + 0.01; l.rim.visible = false; world.addChild(l.rim); }
    for (let i = 0; i < def.fw; i++) for (let j = 0; j < def.fd; j++) occ.add(it.tx + i + ',' + (it.ty + j));
    live.push(l);
  }
  // Sakuin shelf: name plate always, sparkle until the visitor has looked once
  const SEEN = 'kanacraft-seen-sakuin';
  let seen = false; try { seen = localStorage.getItem(SEEN) === '1'; } catch { /* storage blocked */ }
  const shelf = live.find((l) => l.it.key === 'pedestal');
  const tag = new Sprite(texOf(plate('SAKUIN'))), spark = new Sprite(texOf(sparkle()));
  let tagY = 0;
  if (shelf) {
    const f0 = shelf.def.pix[0]; let top = 0; while (top < f0.h && ![...Array(f0.w).keys()].some((x) => f0.get(x, top))) top++;
    tag.x = Math.round(shelf.s.x + f0.w / 2 - tag.texture.width / 2); tagY = shelf.s.y + top - 15; tag.y = tagY;
    spark.x = Math.round(shelf.s.x + f0.w / 2 - 4); tag.zIndex = spark.zIndex = 998; world.addChild(tag, spark);
  }
  spark.visible = !seen && !!shelf; tag.visible = !!shelf;
  let hover = '';
  // depth: B draws after A when B is in front (B starts past A's end on either axis); people slot in between
  const bx = (l: Live) => [l.it.tx, l.it.ty, l.it.tx + l.def.fw, l.it.ty + l.def.fd];
  {
    const left = [...live], order: Live[] = [];
    while (left.length) { const i = left.findIndex((a) => !left.some((b) => b !== a && (() => { const A = bx(a), B = bx(b); return A[0] >= B[2] || A[1] >= B[3]; })())); order.push(...left.splice(i < 0 ? 0 : i, 1)); }
    order.forEach((l, i) => { l.s.zIndex = 10 + i * 10; if (l.rim) l.rim.zIndex = l.s.zIndex + 1; });
  }
  const depthAt = (x: number, y: number, r = 0.3) => { let lo = 0; for (const l of live) { const B = bx(l); if (x - r >= B[2] || y - r >= B[3]) lo = Math.max(lo, l.s.zIndex); } return lo + 3 + (x + y) * 0.01; };
  const free = (x: number, y: number) => x >= 0 && y >= 0 && x < RX && y < RY && !occ.has(x + ',' + y);
  /** BFS on tiles; the goal tile may be a seat (e.g. the chair) */
  function path(from: P, to: P, avoid?: Actor) {
    const ak = avoid ? Math.floor(avoid.x) + ',' + Math.floor(avoid.y) : '';
    const sx = Math.floor(from[0]), sy = Math.floor(from[1]), tx = Math.floor(to[0]), ty = Math.floor(to[1]);
    const prev = new Map<string, P | null>([[sx + ',' + sy, null]]), q: P[] = [[sx, sy]];
    while (q.length) { const [x, y] = q.shift()!; if (x === tx && y === ty) break; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n: P = [x + dx, y + dy], k = n[0] + ',' + n[1]; if (!prev.has(k) && k !== ak && (free(n[0], n[1]) || (n[0] === tx && n[1] === ty))) { prev.set(k, [x, y]); q.push(n); } } }
    if (!prev.has(tx + ',' + ty)) return null;
    const out: P[] = []; let c: P | null | undefined = [tx, ty];
    while (c && !(c[0] === sx && c[1] === sy)) { out.unshift([c[0] + 0.5, c[1] + 0.5]); c = prev.get(c[0] + ',' + c[1]); }
    if (out.length) out[out.length - 1] = to; else out.push(to); return out;
  }
  /** free tile closest to p, tie-broken by distance to `from` */
  function freeNear(p: P, from: P): P {
    let best: P = [p[0], p[1]], bd = 1e9;
    for (let x = 0; x < RX; x++) for (let y = 0; y < RY; y++) { if (!free(x, y)) continue; const d = Math.hypot(x + 0.5 - p[0], y + 0.5 - p[1]) * 10 + Math.hypot(x + 0.5 - from[0], y + 0.5 - from[1]) * 0.1; if (d < bd) { bd = d; best = [x + 0.5, y + 0.5]; } }
    return best;
  }

  // ---------- things to look at ----------
  const WALL: { key: string; panel: string; p: P; look: P }[] = [
    { key: 'door', panel: 'door', p: [0.5, 2], look: [-1, 2] },
    { key: 'poster', panel: 'desk', p: [0.5, 4], look: [-1, 4] },
    { key: 'board', panel: 'board', p: [0.5, 6.5], look: [-1, 6.5] },
    { key: 'window', panel: 'window', p: [(WIN.x0 + WIN.x1) / 32, 0.5], look: [(WIN.x0 + WIN.x1) / 32, -1] },
  ];
  const spots = (from: P): Spot[] => {
    const out: Spot[] = [];
    for (const l of live) { const p = ITEM[l.it.key].panel; if (!p) continue; const c: P = [l.it.tx + l.def.fw / 2, l.it.ty + l.def.fd / 2]; out.push({ key: l.it.id, panel: p, stand: freeNear(c, from), look: c }); }
    for (const w of WALL) out.push({ key: w.key, panel: w.panel, stand: freeNear(w.p, from), look: w.look });
    return out;
  };
  const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

  // ---------- actors ----------
  const mkActor = (look: Parameters<typeof character>[0], x: number, y: number, f: string): Actor => { const sheet = sheetOf(look); const s = new Sprite(sheet[f + '_stand'][0]); world.addChild(s); return { x, y, f, route: [], t: 0, sheet, s }; };
  const maker = mkActor(LOOKS.maker, 5.5, 1.5, 'ne');
  const door = freeNear([0.5, 2], [0.5, 2]);
  const me = mkActor({ shirt: R.red, pants: R.ink, hair: R.hair, cap: R.honey, shoe: R.paper[3] }, door[0], door[1], 'se');
  let summon = reduce ? 0 : 0.9; me.s.visible = reduce;
  const facing = (dx: number, dy: number) => Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'se' : 'nw') : (dy > 0 ? 'sw' : 'ne');
  const PR = 0.62; // people do not walk through each other
  const blockedBy = (a: Actor, o: Actor, nx: number, ny: number) => o.s.visible && a.s.visible && Math.hypot(nx - o.x, ny - o.y) < PR && Math.hypot(nx - o.x, ny - o.y) < Math.hypot(a.x - o.x, a.y - o.y);
  function walk(a: Actor, dt: number, speed: number, o?: Actor) {
    if (!a.route.length) return false;
    const [tx, ty] = a.route[0], dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy), step = speed * dt;
    if (d > 0.001) a.f = facing(dx, dy);
    if (o && d > 0.001 && blockedBy(a, o, a.x + dx / d * Math.min(step, d), a.y + dy / d * Math.min(step, d))) { a.wait = (a.wait ?? 0) + dt; return false; }
    a.wait = 0;
    if (d <= step) { a.x = tx; a.y = ty; a.route.shift(); if (!a.route.length) { const cb = a.arrive; a.arrive = undefined; cb?.(); } } else { a.x += dx / d * step; a.y += dy / d * step; }
    a.t += dt; return true;
  }
  const place = (a: Actor, lift = 0) => { const [x, y] = at(a.x, a.y); a.s.x = Math.round(x - 9); a.s.y = Math.round(y - 26 - lift); a.s.zIndex = depthAt(a.x, a.y); };

  // maker: codes, wanders to the shelf / plant / window / board, codes again
  const mk = { task: 'code', left: Infinity }; // the maker stays at the desk, coding
  function makerNext() {
    const uses: { p: P; f: string; task: string }[] = [];
    for (const l of live) { const u = ITEM[l.it.key].use; if (u) uses.push({ p: [l.it.tx + u.x, l.it.ty + u.y], f: u.f, task: u.task }); }
    uses.push({ p: freeNear(WALL[3].p, [maker.x, maker.y]), f: 'ne', task: 'window' }, { p: freeNear(WALL[2].p, [maker.x, maker.y]), f: 'nw', task: 'board' });
    const pool = mk.task === 'code' ? uses.filter((u) => u.task !== 'code' && Math.hypot(u.p[0] - me.x, u.p[1] - me.y) > 1) : uses.filter((u) => u.task === 'code');
    const sp = pick(pool); const r = sp && path([maker.x, maker.y], sp.p, me);
    if (!sp || !r) { mk.left = 3; return; }
    maker.route = r; mk.task = 'walk'; maker.arrive = () => { mk.task = sp.task; maker.f = sp.f; mk.left = sp.task === 'code' ? 8 + Math.random() * 5 : 2.5 + Math.random() * 1.5; };
  }

  // ---------- render targets ----------
  const pal = paletteTexture();
  let zoom = 3, rtW = 0, rtH = 0;
  // a short stage (phones) shows a close-up instead of the whole room
  const fitZoom = () => app.screen.height < 320 ? 2 : Math.max(1, Math.min(5, Math.floor(Math.min(app.screen.width / (ROOM_W + 16), app.screen.height / (ROOM_H + 40)))));
  let rtWorld = RenderTexture.create({ width: 8, height: 8 }), rtLight = RenderTexture.create({ width: 8, height: 8 }), rtPost = RenderTexture.create({ width: 8, height: 8 });
  const filter = gradeFilter(rtLight, pal);
  const post = new Sprite(rtWorld); post.filters = [filter]; const postWrap = new Container(); postWrap.addChild(post);
  const display = new Sprite(rtPost); app.stage.addChild(display);
  const cam = { x: ROOM_W / 2, y: ROOM_H / 2 + 6 }; let userPan = 0;
  let trash: RenderTexture[] = [];
  function resize() {
    const w = Math.ceil(app.screen.width / zoom) + 2, h = Math.ceil(app.screen.height / zoom) + 2;
    if (w === rtW && h === rtH) return; rtW = w; rtH = h;
    trash.push(rtWorld, rtLight, rtPost);
    rtWorld = RenderTexture.create({ width: w, height: h, scaleMode: 'nearest' }); rtLight = RenderTexture.create({ width: w, height: h, scaleMode: 'nearest' }); rtPost = RenderTexture.create({ width: w, height: h, scaleMode: 'nearest' });
    post.texture = rtWorld; display.texture = rtPost; filter.resources.uLight = rtLight.source;
    const u = filter.resources.gradeUniforms.uniforms; u.uSize[0] = w; u.uSize[1] = h;
  }
  const applyGrade = () => { const g = GRADE[time], u = filter.resources.gradeUniforms.uniforms; u.uTint.set(g.tint); u.uLift.set([...g.lift, g.light]); };
  applyGrade();
  const puffs: { s: Sprite; t: number }[] = [];
  const dust = (x: number, y: number) => { const [sx, sy] = at(x, y); const s = new Sprite(puff[0]); s.x = Math.round(sx - 14); s.y = Math.round(sy - 10); s.zIndex = 999; world.addChild(s); puffs.push({ s, t: 0 }); };

  // ---------- visitor input ----------
  const toArt = (cx: number, cy: number) => { const b = app.canvas.getBoundingClientRect(); return [(cx - b.left - display.x) / zoom - world.x, (cy - b.top - display.y) / zoom - world.y] as const; };
  const makerSpot = (): Spot => ({ key: 'maker', panel: 'maker', stand: freeNear([maker.x + 1, maker.y + 1], [me.x, me.y]), look: [maker.x, maker.y] });
  function hitSpot(ax: number, ay: number): Spot | null {
    const all = spots([me.x, me.y]), by = (k: string) => all.find((s) => s.key === k) ?? null;
    { const x = Math.floor(ax - maker.s.x), y = Math.floor(ay - maker.s.y); if (x >= 2 && y >= 0 && x < 16 && y < 27) return makerSpot(); }
    for (const l of [...live].sort((a, b) => b.s.zIndex - a.s.zIndex)) { const fr = l.def.pix[0], x = Math.floor(ax - l.s.x), y = Math.floor(ay - l.s.y); if (x >= 0 && y >= 0 && x < fr.w && y < fr.h && fr.get(x, y)) return by(l.it.id); }
    const sx = ax - ROOM_OX, sy = ay - ROOM_OY;
    { const z = sx / 2 - sy; if (sx >= WIN.x0 - 3 && sx < WIN.x1 + 3 && z >= WIN.z0 - 3 && z < WIN.z1 + 3) return by('window'); }
    { const y = -sx, z = y / 2 - sy; if (y >= 18 && y < 46 && z >= 0 && z < 46) return by('door'); if (y >= 84 && y < 124 && z >= 34 && z < 60) return by('board'); if (y >= 54 && y < 74 && z >= 30 && z < 58) return by('poster'); }
    return null;
  }
  function goLook(sp: Spot) {
    keys.clear();
    const done = () => { me.f = facing(sp.look[0] - me.x, sp.look[1] - me.y); sfx.ui(); st().set({ panel: sp.panel }); };
    const r = Math.hypot(sp.stand[0] - me.x, sp.stand[1] - me.y) < 0.3 ? null : path([me.x, me.y], sp.stand, maker);
    if (!r) { done(); return; }
    me.route = r; me.arrive = done;
  }
  let drag: { x: number; y: number; cx: number; cy: number; moved: boolean; mouse: boolean } | null = null;
  const used = () => { if (!st().used) st().set({ used: true }); sfx.unlock(); };
  const onDown = (e: PointerEvent) => { used(); app.canvas.focus({ preventScroll: true }); drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, moved: false, mouse: e.pointerType === 'mouse' }; if (drag.mouse) app.canvas.setPointerCapture(e.pointerId); };
  const onMove = (e: PointerEvent) => {
    if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true; if (drag.moved && drag.mouse) { cam.x = Math.max(0, Math.min(ROOM_W, drag.cx - dx / zoom)); cam.y = Math.max(0, Math.min(ROOM_H, drag.cy - dy / zoom)); userPan = 4; } return; }
    if (e.pointerType === 'mouse') { const [ax, ay] = toArt(e.clientX, e.clientY); const h = hitSpot(ax, ay); hover = h?.key ?? ''; app.canvas.style.cursor = h ? 'pointer' : 'default'; }
  };
  const onUp = (e: PointerEvent) => {
    const d = drag; drag = null; if (!d || d.moved || st().panel || summon > 0) return;
    const [ax, ay] = toArt(e.clientX, e.clientY), sp = hitSpot(ax, ay);
    if (sp) { goLook(sp); return; }
    const [tx, ty] = screenToTile(ax - ROOM_OX, ay - ROOM_OY);
    if (free(Math.floor(tx), Math.floor(ty))) { const r = path([me.x, me.y], [tx, ty], maker); if (r) { me.route = r; me.arrive = undefined; if (!st().follow) st().set({ follow: true }); } }
  };
  const onLeave = () => { hover = ''; };
  const onCancel = () => { drag = null; };
  app.canvas.addEventListener('pointerleave', onLeave);
  app.canvas.addEventListener('pointerdown', onDown); app.canvas.addEventListener('pointermove', onMove); app.canvas.addEventListener('pointerup', onUp); app.canvas.addEventListener('pointercancel', onCancel);
  app.canvas.tabIndex = 0; app.canvas.style.outline = 'none';
  // keyboard: screen-aligned moves on the iso grid (up = toward the back wall)
  const keys = new Set<string>();
  const MOVE: Record<string, P> = { w: [-1, -1], arrowup: [-1, -1], s: [1, 1], arrowdown: [1, 1], a: [-1, 1], arrowleft: [-1, 1], d: [1, -1], arrowright: [1, -1] };
  let near: Spot | null = null;
  const onKey = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase(), tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || st().panel || e.metaKey || e.ctrlKey || e.altKey) return;
    if (MOVE[k] && (k.length === 1 || document.activeElement === app.canvas)) { keys.add(k); me.route = []; me.arrive = undefined; e.preventDefault(); used(); if (!st().follow) st().set({ follow: true }); return; }
    if ((k === 'e' || ((k === 'enter' || k === ' ') && tag !== 'BUTTON' && tag !== 'A')) && near) { e.preventDefault(); goLook(near); }
  };
  const onKeyUp = (e: KeyboardEvent) => { keys.delete(e.key.toLowerCase()); };
  const onBlur = () => keys.clear();
  window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKeyUp); window.addEventListener('blur', onBlur);
  function keyMove(dt: number) {
    if (summon > 0) return false;
    let dx = 0, dy = 0; for (const k of keys) { const m = MOVE[k]; if (m) { dx += m[0]; dy += m[1]; } }
    if (!dx && !dy) return false;
    const n = Math.hypot(dx, dy), step = 3 * dt, can = (x: number, y: number) => !blockedBy(me, maker, x, y) && [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]].every(([ox, oy]) => free(Math.floor(x + ox), Math.floor(y + oy)));
    const nx = me.x + dx / n * step, ny = me.y + dy / n * step;
    if (can(nx, me.y)) me.x = nx;
    if (can(me.x, ny)) me.y = ny;
    me.f = facing(dx, dy); me.t += dt; return true;
  }

  // ---------- store + bus ----------
  const unsub = useKC.subscribe((s, p) => {
    if (s.time !== p.time) { time = resolveTime(s.time); applyGrade(); drawView(clock); bakeCity(); }
    if (s.muted !== p.muted) sfx.setMuted(s.muted);
    if (s.panel === 'sakuin' && !seen) { seen = true; spark.visible = false; try { localStorage.setItem(SEEN, '1'); } catch { /* storage blocked */ } }
    if (s.goto && s.goto !== p.goto) { const sp = s.goto === 'maker' ? makerSpot() : spots([me.x, me.y]).find((x) => x.panel === s.goto); st().set({ goto: null }); if (sp) goLook(sp); }
  });
  const offBus = bus.on((c) => {
    if (c.type !== 'shot') return;
    const src = app.renderer.extract.canvas({ target: rtPost }) as HTMLCanvasElement; const k = Math.max(2, zoom);
    const cv = document.createElement('canvas'); cv.width = src.width * k; cv.height = src.height * k; const gx = cv.getContext('2d')!; gx.imageSmoothingEnabled = false; gx.drawImage(src, 0, 0, cv.width, cv.height);
    cv.toBlob((b) => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'kanacraft-room.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); });
    sfx.ui();
  });

  // ---------- loop ----------
  let clock = 0, viewT = 0, lastNear = '';
  const tick = () => {
    const dt = Math.min(0.05, app.ticker.deltaMS / 1000); clock += dt;
    if (trash.length) { for (const t of trash) t.destroy(true); trash = []; }
    resize();
    const night = time === 'night' || time === 'dusk';
    for (const l of live) { const item = ITEM[l.it.key], n = l.def.frames.length; l.s.texture = l.def.frames[item.litFrames ? (night ? 1 : 0) : n > 1 ? Math.floor(clock * (item.fps ?? 2) + l.it.tx) % n : 0]; if (l.light) l.light.visible = !item.light?.night || night; }
    for (const p of puffs) { p.t += dt; const f = Math.floor(p.t * 12); if (f > 3) p.s.visible = false; else p.s.texture = puff[f]; }
    while (puffs.length && !puffs[0].s.visible) puffs.shift()!.s.destroy();
    if (!reduce && (viewT += dt) > 0.25) { viewT = 0; drawView(clock); }
    // visitor: drops in by the door, then walks
    if (summon > 0) { summon -= dt; if (summon <= 0.45 && !me.s.visible) { me.s.visible = true; dust(me.x, me.y); sfx.place(); } }
    const lift = summon > 0 && me.s.visible ? Math.round(summon / 0.45 * 10) : 0;
    const moving = keyMove(dt) || walk(me, dt, 3, maker);
    if ((me.wait ?? 0) > 0.8 && me.route.length) { const goal = me.route[me.route.length - 1], r = path([me.x, me.y], goal, maker); me.wait = 0; if (r) me.route = r; }
    me.s.texture = moving ? me.sheet[me.f + '_walk'][Math.floor(me.t * 8) % 4] : me.sheet[me.f + '_stand'][0];
    place(me, lift);
    // maker
    if ((maker.wait ?? 0) > 2.5 && maker.route.length) { const goal = maker.route[maker.route.length - 1], r = path([maker.x, maker.y], goal, me); maker.wait = 0; if (r) maker.route = r; }
    if (walk(maker, dt, 2.2, me)) maker.s.texture = maker.sheet[maker.f + '_walk'][Math.floor(maker.t * 8) % 4];
    else { maker.t += dt; if (mk.task !== 'walk' && (mk.left -= dt) <= 0) makerNext(); maker.s.texture = mk.task === 'code' ? maker.sheet[maker.f + '_type'][Math.floor(maker.t * 3) % 2] : maker.sheet[maker.f + '_stand'][0]; }
    // coding: sit on the seat (7 px up) and draw over the chair so he is clearly on it
    if (mk.task === 'code' && !maker.route.length) { place(maker, 7); const ch = live.find((l) => l.it.key === 'chair'); if (ch && Math.floor(maker.x) === ch.it.tx && Math.floor(maker.y) === ch.it.ty) maker.s.zIndex = ch.s.zIndex + 2; }
    else place(maker);
    // nearest thing → hint in the UI
    near = null;
    if (me.s.visible && !me.route.length) {
      let bd = 1.2; for (const sp of spots([me.x, me.y])) { const d = Math.hypot(sp.stand[0] - me.x, sp.stand[1] - me.y); if (d < bd) { bd = d; near = sp; } }
      if (Math.hypot(maker.x - me.x, maker.y - me.y) < 1.4) near = makerSpot();
    }
    const nk = near ? near.panel : ''; if (nk !== lastNear) { lastNear = nk; st().set({ near: nk || null }); }
    // highlight what the pointer is over or what the visitor stands next to; bob the sparkle
    for (const l of live) if (l.rim) l.rim.visible = !st().panel && (hover === l.it.id || near?.key === l.it.id);
    if (spark.visible) { const b = reduce ? 0 : Math.round(Math.sin(clock * 3) * 1.5); spark.y = tagY - 10 + b; }
    // lights by time
    bulbSprites.forEach((b, i) => { b.visible = night && (reduce || time !== 'night' || Math.sin(clock * 1.4 + i) > -0.85); });
    beam.visible = time === 'noon' || time === 'dawn';
    // camera: focus target from the story, else the whole room, else follow the visitor; whole art px in the low-res pass, sub-pixel only in the final blit
    const follow = st().follow && me.s.visible, focus = follow ? null : st().focus, fz = fitZoom(), wantZ = follow ? Math.max(2, Math.min(5, fz + 1)) : fz;
    if (wantZ !== zoom) { zoom = wantZ; resize(); }
    if (userPan > 0) userPan -= dt;
    else {
      const fs = focus && (focus === 'maker' ? makerSpot() : spots([me.x, me.y]).find((x) => x.panel === focus));
      const [px, py] = fs ? at(fs.look[0], fs.look[1]) : at(me.x, me.y), fitW = rtW >= ROOM_W, fitH = rtH >= ROOM_H, k = reduce ? 1 : Math.min(1, dt * 3);
      const tx = fs || follow ? px : fitW ? ROOM_W / 2 : Math.max(rtW / 2 - 20, Math.min(ROOM_W - rtW / 2 + 20, px));
      const ty = fs || follow ? py - 18 : fitH ? ROOM_H / 2 + 6 : Math.max(rtH / 2 - 20, Math.min(ROOM_H - rtH / 2 + 30, py - 20));
      cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
    }
    const ox = Math.floor(rtW / 2 - cam.x), oy = Math.floor(rtH / 2 - cam.y), fx = (rtW / 2 - cam.x) - ox, fy = (rtH / 2 - cam.y) - oy;
    world.x = ox; world.y = oy; lights.x = ox; lights.y = oy;
    if (skyW !== rtW || skyH !== rtH) { skyW = rtW; skyH = rtH; swap(sky, texOf(bakeSky(rtW, rtH, time))); }
    const oy0 = Math.floor(rtH / 2 - (ROOM_H / 2 + 6)), day = time !== 'night';
    for (const c of cars) {
      if (!reduce) c.pos += c.v * c.dir * dt; if (c.pos > 900) c.pos = -760; if (c.pos < -760) c.pos = 900;
      const x = c.axis ? c.lane : c.pos, y = c.axis ? c.pos : c.lane, sx = ROOM_OX + x - y, sy = ROOM_OY + (x + y) / 2 - GROUND;
      c.s.x = Math.round(sx - c.b.cx); c.s.y = Math.round(sy - c.b.cy);
      const fx2 = c.axis ? -c.dir * 10 : c.dir * 10, fy2 = c.dir * 5; c.l.x = Math.round(sx + fx2); c.l.y = Math.round(sy + fy2 - 5); c.l.visible = night;
    }
    lampLights.forEach((l) => { l.visible = night; });
    for (const c of clouds) { c.s.visible = time !== 'night'; c.x += c.sp * dt * (reduce ? 0 : 1); if (c.x > rtW + 10) c.x = -c.s.width - 10; c.s.x = Math.round(c.x); c.s.y = Math.round(rtH * c.fy + (oy - oy0) * 0.1); }
    if (birds.length) { if (flock.wait > 0) flock.wait -= dt; else { flock.x += 14 * dt; if (flock.x > rtW + 30) flock = { x: -30, y: 20 + Math.random() * rtH * 0.25, wait: 8 + Math.random() * 10 }; }
      for (const b of birds) { b.s.visible = day && flock.wait <= 0; b.s.texture = birdTex[Math.floor(clock * 5 + b.ph) % 2]; b.s.x = Math.round(flock.x + b.dx); b.s.y = Math.round(flock.y + b.dy + Math.sin(clock * 2 + b.ph) * 1.5); } }
    plane.visible = !day && !reduce; if (plane.visible) { planeX += 9 * dt; if (planeX > rtW + 20) planeX = -20; plane.x = Math.round(planeX); plane.y = Math.round(rtH * 0.14 + planeX * 0.04); plane.texture = planeTex[Math.floor(clock * 2) % 2]; plane.alpha = (clock * 2) % 1 < 0.3 ? 1 : 0.35; }
    app.renderer.render({ container: back, target: rtWorld, clear: true, clearColor: [0, 0, 0, 1] });
    app.renderer.render({ container: world, target: rtWorld, clear: false });
    app.renderer.render({ container: fxLayer, target: rtWorld, clear: false });
    app.renderer.render({ container: lightsWrap, target: rtLight, clear: true, clearColor: [0, 0, 0, 1] });
    app.renderer.render({ container: postWrap, target: rtPost, clear: true, clearColor: [0, 0, 0, 0] });
    display.scale.set(zoom); display.x = Math.round((fx - 1) * zoom); display.y = Math.round((fy - 1) * zoom);
  };
  app.ticker.add(tick);

  return {
    destroy() {
      unsub(); offBus(); app.ticker.remove(tick);
      window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKeyUp); window.removeEventListener('blur', onBlur);
      app.canvas.removeEventListener('pointerdown', onDown); app.canvas.removeEventListener('pointermove', onMove); app.canvas.removeEventListener('pointerup', onUp); app.canvas.removeEventListener('pointercancel', onCancel); app.canvas.removeEventListener('pointerleave', onLeave);
      sfx.dispose();
      for (const rt of [rtWorld, rtLight, rtPost, ...trash]) rt.destroy(true);
      app.destroy(true, { children: true, texture: true });
    },
  };
}
