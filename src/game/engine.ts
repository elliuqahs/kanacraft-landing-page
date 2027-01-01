import { Application, Container, RenderTexture, Sprite, Texture, TextureSource } from 'pixi.js';
import { buildAtlas, spriteKey, type SpriteDef } from './atlas';
import { gradeFilter, paletteTexture } from './filter';
import { GRADE } from './grade';
import { tileToScreen, screenToTile } from './iso';
import { Pix, bayer } from './pix';
import { R } from './palette';
import { bakeRoom, bakeView, bulbs, ROOM_OX, ROOM_OY, ROOM_W, ROOM_H, RX, RY, WIN, type TimeKey } from './sprites/room';
import { character, LOOKS } from './sprites/objects';
import { ITEM } from './items';
import { loadWorld, saveWorld, parseWorld, DEFAULT_WORLD, type WorldState, type Placed } from './world';
import { useKC, resolveTime, bus } from './store';
import { COPY } from './i18n';
import { Sfx } from './audio';

TextureSource.defaultOptions.scaleMode = 'nearest';

/** light-map halo: smooth on purpose, the grade filter dithers the result back to the palette */
function halo(r: number, rgb: string, a = 1) {
  const cv = document.createElement('canvas'); cv.width = cv.height = r * 2; const g = cv.getContext('2d')!;
  const gr = g.createRadialGradient(r, r, 0, r, r, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(0.55, `rgba(${rgb},${a * 0.35})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2); const t = Texture.from(cv); t.source.scaleMode = 'nearest'; return t;
}
const texOf = (p: Pix) => { const t = Texture.from(p.toCanvas()); t.source.scaleMode = 'nearest'; return t; };
/** iso footprint outline, in one palette colour */
function footprint(fw: number, fd: number, c: number) {
  const X = fw * 16, Y = fd * 16, p = new Pix(X + Y + 2, (X + Y) / 2 + 2), ox = Y + 1, oy = 1;
  const edge = (x0: number, y0: number, x1: number, y1: number) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; p.set(Math.round(ox + x - y), Math.round(oy + (x + y) / 2), c); } };
  edge(0, 0, X, 0); edge(X, 0, X, Y); edge(X, Y, 0, Y); edge(0, Y, 0, 0);
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (!p.get(x, y) && bayer(x, y) < 0.18) { const fx = (y - oy) + (x - ox) / 2, fy = (y - oy) - (x - ox) / 2; if (fx > 0 && fx < X && fy > 0 && fy < Y) p.set(x, y, c); }
  return { tex: texOf(p), ox, oy };
}
/** dust puff: 4 pre-baked frames */
function puffFrames() { return [0, 1, 2, 3].map((f) => { const p = new Pix(28, 14); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, r = 4 + f * 3; const x = 14 + Math.cos(a) * r, y = 8 + Math.sin(a) * r * 0.5 - f; if (f < 3 || i % 2) p.rect(Math.round(x), Math.round(y), f < 2 ? 2 : 1, f < 2 ? 2 : 1, f < 2 ? R.paper[3] : R.paper[2]); } return texOf(p); }); }

export type Engine = { destroy: () => void };
type Live = { it: Placed; def: SpriteDef; s: Sprite; pop: number; light?: Sprite };
type Cmd = { before: string; after: string };

export async function createEngine(host: HTMLElement): Promise<Engine> {
  const app = new Application();
  await app.init({ resizeTo: host, antialias: false, roundPixels: true, preference: 'webgl', background: '#1B1A2C', resolution: 1, autoDensity: false, preserveDrawingBuffer: false });
  host.appendChild(app.canvas);
  Object.assign(app.canvas.style, { imageRendering: 'pixelated', display: 'block', touchAction: 'none' });
  const st = () => useKC.getState();
  const sfx = new Sfx();

  const maker = character(LOOKS.maker);
  const atlas = buildAtlas();
  const sheet: Record<string, Texture[]> = Object.fromEntries(Object.entries(maker.sheet).map(([k, v]) => [k, v.map(texOf)]));
  const puff = puffFrames();

  // ---------- world ----------
  let state: WorldState = loadWorld();
  const world = new Container(); world.sortableChildren = true;
  let time: TimeKey = resolveTime(st().time);
  const viewCanvas = document.createElement('canvas'); viewCanvas.width = ROOM_W; viewCanvas.height = ROOM_H;
  const viewTex = Texture.from(viewCanvas); viewTex.source.scaleMode = 'nearest';
  const drawView = (t: number) => { const g = viewCanvas.getContext('2d')!; g.clearRect(0, 0, ROOM_W, ROOM_H); g.drawImage(bakeView(time, t).toCanvas(), 0, 0); viewTex.source.update(); };
  drawView(0);
  const view = new Sprite(viewTex); view.zIndex = -3; world.addChild(view);
  const shell = new Sprite(texOf(bakeRoom(state.rugs))); shell.zIndex = -2; world.addChild(shell);

  // ---------- lights ----------
  const lights = new Container(); const lightsWrap = new Container(); lightsWrap.addChild(lights);
  const LT = { warm: halo(64, '255,190,110', 0.9), cool: halo(40, '120,170,255', 0.55), mint: halo(26, '110,230,210', 0.6), tiny: halo(10, '255,200,140', 0.45) };
  const addLight = (t: Texture, x: number, y: number) => { const s = new Sprite(t); s.anchor.set(0.5); s.blendMode = 'add'; s.x = Math.round(x); s.y = Math.round(y); lights.addChild(s); return s; };
  const bulbSprites = bulbs().map(([x, y]) => addLight(LT.tiny, x, y));
  const beamCv = document.createElement('canvas'); beamCv.width = ROOM_W; beamCv.height = ROOM_H; const bg = beamCv.getContext('2d')!;
  const F = (fx: number, fy: number): [number, number] => [ROOM_OX + fx - fy, ROOM_OY + (fx + fy) / 2];
  bg.fillStyle = 'rgba(255,225,170,0.32)'; bg.beginPath(); [F(64, 14), F(124, 14), F(150, 70), F(90, 70)].forEach(([x, y], i) => (i ? bg.lineTo(x, y) : bg.moveTo(x, y))); bg.closePath(); bg.fill();
  const beamTex = Texture.from(beamCv); beamTex.source.scaleMode = 'nearest';
  const beam = new Sprite(beamTex); beam.blendMode = 'add'; lights.addChild(beam);

  // ---------- items ----------
  const live = new Map<string, Live>();
  const at = (tx: number, ty: number) => { const [sx, sy] = tileToScreen(tx, ty); return [ROOM_OX + sx, ROOM_OY + sy] as const; };
  const defOf = (p: Pick<Placed, 'key' | 'v' | 'f'>) => atlas.get(spriteKey(p.key, p.v, p.f))!;
  const occupied = (ignore?: string) => { const o = new Set<string>(); for (const it of state.items) { if (it.id === ignore) continue; const d = defOf(it); for (let i = 0; i < d.fw; i++) for (let j = 0; j < d.fd; j++) o.add(it.tx + i + ',' + (it.ty + j)); } return o; };
  const fits = (p: Pick<Placed, 'key' | 'v' | 'f' | 'tx' | 'ty'>, ignore?: string) => { const d = defOf(p), o = occupied(ignore); if (p.tx < 0 || p.ty < 0 || p.tx + d.fw > RX || p.ty + d.fd > RY) return false; for (let i = 0; i < d.fw; i++) for (let j = 0; j < d.fd; j++) { const k = p.tx + i + ',' + (p.ty + j); if (o.has(k)) return false; if (Math.floor(mk.x) === p.tx + i && Math.floor(mk.y) === p.ty + j) return false; } return true; };
  function layout(l: Live) {
    const [x, y] = at(l.it.tx, l.it.ty); l.s.x = x - l.def.ax; l.s.y = y - l.def.ay; l.s.zIndex = (l.it.tx + l.def.fw) + (l.it.ty + l.def.fd);
    const item = ITEM[l.it.key]; if (item.light) { const lx = l.it.f ? -item.light.x : item.light.x; const [cx, cy] = at(l.it.tx + l.def.fw / 2, l.it.ty + l.def.fd / 2); if (!l.light) l.light = addLight(LT[item.light.kind], 0, 0); l.light.x = Math.round(cx + lx); l.light.y = Math.round(cy + item.light.y); }
  }
  function sync() {
    const ids = new Set(state.items.map((i) => i.id));
    for (const [id, l] of live) if (!ids.has(id)) { l.s.destroy(); l.light?.destroy(); live.delete(id); }
    for (const it of state.items) {
      const def = defOf(it); let l = live.get(it.id);
      if (!l) { const s = new Sprite(def.frames[0]); world.addChild(s); l = { it, def, s, pop: 0 }; live.set(it.id, l); }
      l.it = it; l.def = def; layout(l);
    }
  }
  sync();

  // ---------- history + save ----------
  const undo: Cmd[] = [], redo: Cmd[] = [];
  let saveT: ReturnType<typeof setTimeout> | null = null;
  const persist = () => { if (saveT) clearTimeout(saveT); saveT = setTimeout(() => saveWorld(state), 400); st().set({ canUndo: undo.length > 0, canRedo: redo.length > 0 }); };
  const apply = (json: string) => { state = JSON.parse(json); sync(); persist(); };
  function commit(mut: (w: WorldState) => void) { const before = JSON.stringify(state); const w: WorldState = JSON.parse(before); mut(w); const after = JSON.stringify(w); if (after === before) return; undo.push({ before, after }); redo.length = 0; apply(after); }
  persist();

  // ---------- maker routine ----------
  const mk = { x: 5.5, y: 1.5, f: 'ne', route: [] as [number, number][], t: 0, task: 'code', left: 6 };
  const makerSprite = new Sprite(sheet.ne_type[0]); world.addChild(makerSprite);
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  if (reduce) mk.left = 1e9;
  const freeTile = (x: number, y: number, o: Set<string>) => x >= 0 && y >= 0 && x < RX && y < RY && !o.has(x + ',' + y);
  function path(from: [number, number], to: [number, number]) {
    const o = occupied(); const sx = Math.floor(from[0]), sy = Math.floor(from[1]), tx = Math.floor(to[0]), ty = Math.floor(to[1]);
    const prev = new Map<string, [number, number] | null>([[sx + ',' + sy, null]]), q: [number, number][] = [[sx, sy]];
    while (q.length) { const [x, y] = q.shift()!; if (x === tx && y === ty) break; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n: [number, number] = [x + dx, y + dy], k = n[0] + ',' + n[1]; if (!prev.has(k) && freeTile(n[0], n[1], o)) { prev.set(k, [x, y]); q.push(n); } } }
    if (!prev.has(tx + ',' + ty)) return null;
    const out: [number, number][] = []; let c: [number, number] | null | undefined = [tx, ty];
    while (c && !(c[0] === sx && c[1] === sy)) { out.unshift([c[0] + 0.5, c[1] + 0.5]); c = prev.get(c[0] + ',' + c[1]); }
    if (out.length) out[out.length - 1] = to; return out;
  }
  function spots() {
    const out: { p: [number, number]; f: string; task: string }[] = [];
    for (const it of state.items) { const u = ITEM[it.key].use; if (!u) continue; const p: [number, number] = it.f ? [it.tx + u.y, it.ty + u.x] : [it.tx + u.x, it.ty + u.y]; out.push({ p, f: it.f ? (u.f === 'ne' ? 'nw' : u.f) : u.f, task: u.task }); }
    out.push({ p: [(WIN.x0 + WIN.x1) / 32, 1.4], f: 'ne', task: 'window' });
    return out;
  }
  function next() {
    const all = spots(), code = all.filter((s) => s.task === 'code'), rest = all.filter((s) => s.task !== 'code');
    const pool = mk.task === 'code' || !code.length ? rest : code;
    for (let tries = 0; tries < 4; tries++) { const sp = pool[Math.floor(Math.random() * pool.length)]; if (!sp) break; const r = path([mk.x, mk.y], sp.p); if (r) { mk.route = r; mk.task = 'walk:' + sp.task + ':' + sp.f; return; } }
    mk.left = 3;
  }

  // ---------- render targets ----------
  const pal = paletteTexture();
  let zoom = st().zoom, rtW = 0, rtH = 0;
  let rtWorld = RenderTexture.create({ width: 8, height: 8 }), rtLight = RenderTexture.create({ width: 8, height: 8 }), rtPost = RenderTexture.create({ width: 8, height: 8 });
  const filter = gradeFilter(rtLight, pal);
  const post = new Sprite(rtWorld); post.filters = [filter]; const postWrap = new Container(); postWrap.addChild(post);
  const display = new Sprite(rtPost); app.stage.addChild(display);
  const cam = { x: ROOM_W / 2, y: ROOM_H / 2 + 6 };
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

  // ---------- ghost / selection ----------
  const fpCache = new Map<string, ReturnType<typeof footprint>>();
  const fp = (fw: number, fd: number, ok: boolean) => { const k = fw + 'x' + fd + ok; if (!fpCache.has(k)) fpCache.set(k, footprint(fw, fd, ok ? R.mint[3] : R.red[3])); return fpCache.get(k)!; };
  const ghost = new Sprite(Texture.EMPTY); ghost.alpha = 0.85; ghost.visible = false; world.addChild(ghost);
  const ring = new Sprite(Texture.EMPTY); ring.visible = false; ring.zIndex = -1; world.addChild(ring);
  const g = { key: '', v: 0, f: 0 as 0 | 1, tx: 0, ty: 0, ok: false };
  let selected: string | null = null, moving: { id: string; dx: number; dy: number; orig: Placed } | null = null;
  const puffs: { s: Sprite; t: number }[] = [];
  function showRing(fw: number, fd: number, tx: number, ty: number, ok: boolean) { const f = fp(fw, fd, ok); const [x, y] = at(tx, ty); ring.texture = f.tex; ring.x = x - f.ox; ring.y = y - f.oy; ring.visible = true; }
  function dust(tx: number, ty: number, fw: number, fd: number) { const [x, y] = at(tx + fw / 2, ty + fd / 2); const s = new Sprite(puff[0]); s.x = Math.round(x - 14); s.y = Math.round(y - 8); s.zIndex = 999; world.addChild(s); puffs.push({ s, t: 0 }); }
  const hint = () => { const u = COPY[st().lang].ui, m = st().mode; st().set({ hint: m === 'look' ? u.hintLook : m === 'erase' ? u.hintErase : st().pick ? u.hintBuild : selected ? u.hintSelect : u.hintPick }); };
  hint();

  // ---------- pointer → art pixels ----------
  let ptr = { x: 0, y: 0, inside: false };
  const toArt = (e: PointerEvent) => { const b = app.canvas.getBoundingClientRect(); return [(e.clientX - b.left - display.x) / zoom - world.x, (e.clientY - b.top - display.y) / zoom - world.y] as const; };
  const tileAt = (ax: number, ay: number) => { const [x, y] = screenToTile(ax - ROOM_OX, ay - ROOM_OY); return [Math.floor(x), Math.floor(y)] as const; };
  function hitItem(ax: number, ay: number): Live | null {
    const list = [...live.values()].sort((a, b) => b.s.zIndex - a.s.zIndex);
    for (const l of list) { const fr = l.def.pix[0]; const x = Math.floor(ax - l.s.x), y = Math.floor(ay - l.s.y); if (x >= 0 && y >= 0 && x < fr.w && y < fr.h && fr.get(x, y)) return l; }
    return null;
  }
  function hitWall(ax: number, ay: number): string | null {
    const sx = ax - ROOM_OX, sy = ay - ROOM_OY;
    { const x = sx, z = x / 2 - sy; if (x >= WIN.x0 - 3 && x < WIN.x1 + 3 && z >= WIN.z0 - 3 && z < WIN.z1 + 3) return 'window'; }
    { const y = -sx, z = y / 2 - sy; if (y >= 18 && y < 46 && z >= 0 && z < 46) return 'door'; if (y >= 84 && y < 124 && z >= 34 && z < 60) return 'board'; if (y >= 54 && y < 74 && z >= 30 && z < 58) return 'desk'; }
    return null;
  }
  const hitMaker = (ax: number, ay: number) => { const x = Math.floor(ax - makerSprite.x), y = Math.floor(ay - makerSprite.y); return x >= 2 && y >= 0 && x < 16 && y < 27; };

  let drag: { x: number; y: number; cx: number; cy: number; moved: boolean } | null = null;
  const onDown = (e: PointerEvent) => {
    sfx.unlock(); ptr.inside = true; app.canvas.setPointerCapture(e.pointerId);
    const [ax, ay] = toArt(e), m = st().mode;
    if (m === 'build' && !st().pick) {
      const l = hitItem(ax, ay);
      if (l) { selected = l.it.id; const [tx, ty] = tileAt(ax, ay); moving = { id: l.it.id, dx: tx - l.it.tx, dy: ty - l.it.ty, orig: { ...l.it } }; hint(); return; }
      selected = null; hint();
    }
    drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, moved: false };
  };
  const onMove = (e: PointerEvent) => {
    const [ax, ay] = toArt(e); ptr = { x: ax, y: ay, inside: true };
    if (moving) { const l = live.get(moving.id)!; const [tx, ty] = tileAt(ax, ay); const n = { ...l.it, tx: tx - moving.dx, ty: ty - moving.dy }; if (n.tx !== l.it.tx || n.ty !== l.it.ty) { l.it = n; layout(l); } return; }
    if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true; cam.x = Math.max(0, Math.min(ROOM_W, drag.cx - dx / zoom)); cam.y = Math.max(0, Math.min(ROOM_H, drag.cy - dy / zoom)); return; }
    if (e.pointerType === 'mouse') { const m = st().mode; app.canvas.style.cursor = st().pick ? 'crosshair' : (m === 'look' ? (hitItem(ax, ay) && ITEM[hitItem(ax, ay)!.it.key].panel) || hitWall(ax, ay) || hitMaker(ax, ay) : hitItem(ax, ay)) ? 'pointer' : 'grab'; }
  };
  const onUp = (e: PointerEvent) => {
    const [ax, ay] = toArt(e);
    if (moving) {
      const l = live.get(moving.id)!, n = l.it, o = moving.orig; moving = null;
      if (n.tx !== o.tx || n.ty !== o.ty) { if (fits(n, n.id)) { l.it = o; commit((w) => { const t = w.items.find((i) => i.id === n.id)!; t.tx = n.tx; t.ty = n.ty; }); sfx.place(); dust(n.tx, n.ty, l.def.fw, l.def.fd); } else { l.it = o; layout(l); toast(COPY[st().lang].ui.blocked); sfx.no(); } }
      return;
    }
    const d = drag; drag = null; if (d && d.moved) return;
    const m = st().mode;
    if (st().pick) { if (g.ok) { const id = g.key + '-' + Date.now().toString(36); const add = { id, key: g.key, tx: g.tx, ty: g.ty, v: g.v, f: g.f }; commit((w) => { w.items.push(add); }); sfx.place(); dust(g.tx, g.ty, defOf(g).fw, defOf(g).fd); const l = live.get(id); if (l) l.pop = 1; if (ITEM[g.key].unique) st().set({ pick: null }); } else { sfx.no(); toast(COPY[st().lang].ui.blocked); } return; }
    if (m === 'erase') { const l = hitItem(ax, ay); if (!l) return; if (ITEM[l.it.key].fixed) { toast(COPY[st().lang].ui.fixed); sfx.no(); return; } const id = l.it.id; dust(l.it.tx, l.it.ty, l.def.fw, l.def.fd); commit((w) => { w.items = w.items.filter((i) => i.id !== id); }); sfx.erase(); return; }
    if (m === 'look') {
      const l = hitItem(ax, ay); const k = (l && ITEM[l.it.key].panel) || (hitMaker(ax, ay) ? 'maker' : null) || (!l ? hitWall(ax, ay) : null);
      if (k) { sfx.ui(); st().set({ panel: k }); }
    }
  };
  const onLeave = () => { ptr.inside = false; };
  app.canvas.addEventListener('pointerdown', onDown); app.canvas.addEventListener('pointermove', onMove); app.canvas.addEventListener('pointerup', onUp); app.canvas.addEventListener('pointercancel', onUp); app.canvas.addEventListener('pointerleave', onLeave);
  const onWheel = (e: WheelEvent) => { e.preventDefault(); const z = Math.max(2, Math.min(5, st().zoom + (e.deltaY < 0 ? 1 : -1))); if (z !== st().zoom) st().set({ zoom: z }); };
  app.canvas.addEventListener('wheel', onWheel, { passive: false });

  let toastT: ReturnType<typeof setTimeout> | null = null;
  function toast(msg: string) { st().set({ toast: msg }); if (toastT) clearTimeout(toastT); toastT = setTimeout(() => st().set({ toast: null }), 1600); }
  function modify(id: string, fn: (p: Placed) => void) { const cur = state.items.find((i) => i.id === id); if (!cur) return; const n = { ...cur }; fn(n); if (!fits(n, id)) { toast(COPY[st().lang].ui.blocked); sfx.no(); return; } commit((w) => { Object.assign(w.items.find((i) => i.id === id)!, n); }); sfx.place(); }
  const onKey = (e: KeyboardEvent) => {
    const tgt = e.target as HTMLElement; if (tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA')) return;
    const k = e.key.toLowerCase(), mod = e.metaKey || e.ctrlKey;
    if (mod && k === 'z') { e.preventDefault(); bus.send({ type: e.shiftKey ? 'redo' : 'undo' }); return; }
    if (mod && k === 'y') { e.preventDefault(); bus.send({ type: 'redo' }); return; }
    if (st().panel) return;
    const pick = st().pick;
    if (k === 'escape') { if (pick) st().set({ pick: null }); else if (selected) { selected = null; hint(); } else if (st().mode !== 'look') st().set({ mode: 'look' }); return; }
    if (k === 'r') { if (pick) g.f = (g.f ? 0 : 1); else if (selected) modify(selected, (p) => { p.f = p.f ? 0 : 1; }); }
    if (k === 'v') { if (pick) { g.v = (g.v + 1) % ITEM[g.key].variants; st().set({ pick: { key: g.key, v: g.v } }); } else if (selected) modify(selected, (p) => { p.v = (p.v + 1) % ITEM[p.key].variants; }); }
    if ((k === 'delete' || k === 'backspace') && selected && st().mode === 'build') { const id = selected; const it = state.items.find((i) => i.id === id); if (it && ITEM[it.key].fixed) { toast(COPY[st().lang].ui.fixed); return; } selected = null; commit((w) => { w.items = w.items.filter((i) => i.id !== id); }); sfx.erase(); hint(); }
  };
  window.addEventListener('keydown', onKey);

  // ---------- store + bus ----------
  const unsub = useKC.subscribe((s, p) => {
    if (s.zoom !== p.zoom) zoom = s.zoom;
    if (s.time !== p.time) { time = resolveTime(s.time); applyGrade(); drawView(clock); }
    if (s.mode !== p.mode || s.pick !== p.pick || s.lang !== p.lang) { if (s.mode !== 'build') selected = null; if (s.pick && (!p.pick || s.pick.key !== p.pick.key)) { g.key = s.pick.key; g.v = s.pick.v; g.f = 0; } else if (s.pick) g.v = s.pick.v; hint(); }
    if (s.muted !== p.muted) sfx.setMuted(s.muted);
  });
  const offBus = bus.on((c) => {
    if (c.type === 'undo') { const x = undo.pop(); if (x) { redo.push(x); apply(x.before); sfx.ui(); } }
    if (c.type === 'redo') { const x = redo.pop(); if (x) { undo.push(x); apply(x.after); sfx.ui(); } }
    if (c.type === 'reset') commit((w) => { Object.assign(w, structuredClone(DEFAULT_WORLD)); });
    if (c.type === 'import') { const w = parseWorld(c.json); if (w && w.items.every((i) => ITEM[i.key])) commit((cur) => { cur.items = w.items; cur.rugs = w.rugs; }); else toast('✕'); }
    if (c.type === 'export') download('kanacraft-room.json', new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
    if (c.type === 'shot') { const src = app.renderer.extract.canvas({ target: rtPost }) as HTMLCanvasElement; const s = Math.max(2, zoom); const cv = document.createElement('canvas'); cv.width = src.width * s; cv.height = src.height * s; const gx = cv.getContext('2d')!; gx.imageSmoothingEnabled = false; gx.drawImage(src, 0, 0, cv.width, cv.height); cv.toBlob((b) => b && download('kanacraft-room.png', b)); sfx.ui(); }
  });
  function download(name: string, blob: Blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }

  // ---------- loop ----------
  let clock = 0, viewT = 0;
  const tick = () => {
    const dt = Math.min(0.05, app.ticker.deltaMS / 1000); clock += dt;
    if (trash.length) { for (const t of trash) t.destroy(true); trash = []; }
    resize();
    for (const l of live.values()) {
      const item = ITEM[l.it.key], n = l.def.frames.length;
      const night = time === 'night' || time === 'dusk';
      const fr = item.litFrames ? (night ? 1 : 0) : n > 1 ? Math.floor(clock * (item.fps ?? 2) + l.it.tx) % n : 0;
      l.s.texture = l.def.frames[fr];
      const sel = l.it.id === selected; l.s.tint = sel ? 0xdff8f2 : 0xffffff;
      if (l.pop > 0) { l.pop -= dt * 6; layout(l); l.s.y -= l.pop > 0.5 ? 2 : l.pop > 0 ? 1 : 0; }
      if (l.light) l.light.visible = !item.light?.night || night;
    }
    for (const p of puffs) { p.t += dt; const f = Math.floor(p.t * 12); if (f > 3) p.s.visible = false; else p.s.texture = puff[f]; }
    while (puffs.length && !puffs[0].s.visible) puffs.shift()!.s.destroy();
    if (!reduce && (viewT += dt) > 0.25) { viewT = 0; drawView(clock); }
    // maker
    if (mk.route.length) {
      const [tx, ty] = mk.route[0], dx = tx - mk.x, dy = ty - mk.y, d = Math.hypot(dx, dy), step = 2.2 * dt;
      mk.f = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'se' : 'nw') : (dy > 0 ? 'sw' : 'ne');
      if (d <= step) { mk.x = tx; mk.y = ty; mk.route.shift(); if (!mk.route.length) { const [, task, f] = mk.task.split(':'); mk.task = task; mk.f = f; mk.left = task === 'code' ? 8 + Math.random() * 5 : 2.5 + Math.random() * 1.5; } }
      else { mk.x += dx / d * step; mk.y += dy / d * step; }
      mk.t += dt; makerSprite.texture = sheet[mk.f + '_walk'][Math.floor(mk.t * 8) % 4];
    } else {
      mk.t += dt; if ((mk.left -= dt) <= 0) next();
      makerSprite.texture = mk.task === 'code' ? sheet[mk.f + '_type'][Math.floor(mk.t * 9) % 2] : sheet[mk.f + '_stand'][0];
    }
    const [mx, my] = at(mk.x, mk.y); makerSprite.x = Math.round(mx - 9); makerSprite.y = Math.round(my - 26 - (mk.task === 'code' && !mk.route.length ? 4 : 0)); makerSprite.zIndex = mk.x + mk.y + 0.5;
    // ghost + rings
    ghost.visible = false; ring.visible = false;
    const pick = st().pick;
    if (pick && ptr.inside) {
      const def = defOf(g); const [tx, ty] = tileAt(ptr.x, ptr.y); g.tx = tx - Math.floor((def.fw - 1) / 2); g.ty = ty - Math.floor((def.fd - 1) / 2); g.ok = fits(g);
      const [x, y] = at(g.tx, g.ty); ghost.texture = def.frames[0]; ghost.x = x - def.ax; ghost.y = y - def.ay; ghost.zIndex = (g.tx + def.fw) + (g.ty + def.fd) + 0.01; ghost.tint = g.ok ? 0xb6f5ea : 0xf7a0a0; ghost.visible = true;
      showRing(def.fw, def.fd, g.tx, g.ty, g.ok);
    } else if (selected && live.get(selected)) { const l = live.get(selected)!; showRing(l.def.fw, l.def.fd, l.it.tx, l.it.ty, moving ? fits(l.it, l.it.id) : true); }
    // time lights
    const night = time === 'night', dusk = time === 'dusk';
    bulbSprites.forEach((b, i) => { b.visible = (night || dusk) && (reduce || !night || Math.sin(clock * 1.4 + i) > -0.85); });
    beam.visible = time === 'noon' || time === 'dawn';
    // camera: whole art pixels in the low-res pass, sub-pixel remainder only in the final blit
    const ox = Math.floor(rtW / 2 - cam.x), oy = Math.floor(rtH / 2 - cam.y), fx = (rtW / 2 - cam.x) - ox, fy = (rtH / 2 - cam.y) - oy;
    world.x = ox; world.y = oy; lights.x = ox; lights.y = oy;
    app.renderer.render({ container: world, target: rtWorld, clear: true, clearColor: [0, 0, 0, 0] });
    app.renderer.render({ container: lightsWrap, target: rtLight, clear: true, clearColor: [0, 0, 0, 1] });
    app.renderer.render({ container: postWrap, target: rtPost, clear: true, clearColor: [0, 0, 0, 0] });
    display.scale.set(zoom); display.x = Math.round((fx - 1) * zoom); display.y = Math.round((fy - 1) * zoom);
  };
  app.ticker.add(tick);

  return {
    destroy() {
      unsub(); offBus(); app.ticker.remove(tick); window.removeEventListener('keydown', onKey);
      for (const [ev, fn] of [['pointerdown', onDown], ['pointermove', onMove], ['pointerup', onUp], ['pointercancel', onUp], ['pointerleave', onLeave]] as const) app.canvas.removeEventListener(ev, fn as EventListener);
      app.canvas.removeEventListener('wheel', onWheel);
      if (saveT) { clearTimeout(saveT); saveWorld(state); }
      if (toastT) clearTimeout(toastT);
      sfx.dispose();
      for (const rt of [rtWorld, rtLight, rtPost, ...trash]) rt.destroy(true);
      app.destroy(true, { children: true, texture: true });
    },
  };
}
