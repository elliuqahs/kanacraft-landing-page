import { Application, Container, RenderTexture, Sprite, Texture, TextureSource } from 'pixi.js';
import { buildAtlas, type SpriteDef } from './atlas';
import { gradeFilter, paletteTexture } from './filter';
import { GRADE } from './grade';
import { tileToScreen } from './iso';
import type { Pix } from './pix';
import { bakeRoom, bakeView, bulbs, ROOM_OX, ROOM_OY, ROOM_W, ROOM_H, RX, RY, type TimeKey } from './sprites/room';
import { character, LOOKS } from './sprites/objects';
import { DEFAULT_WORLD, type WorldState } from './world';
import { useKC, resolveTime } from './store';

TextureSource.defaultOptions.scaleMode = 'nearest';

/** light-map halo: smooth on purpose, the grade filter dithers the result back to the palette */
function halo(r: number, rgb: string, a = 1) {
  const cv = document.createElement('canvas'); cv.width = cv.height = r * 2; const g = cv.getContext('2d')!;
  const gr = g.createRadialGradient(r, r, 0, r, r, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(0.55, `rgba(${rgb},${a * 0.35})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2); const t = Texture.from(cv); t.source.scaleMode = 'nearest'; return t;
}
const texOf = (p: Pix) => { const t = Texture.from(p.toCanvas()); t.source.scaleMode = 'nearest'; return t; };

export type Engine = { destroy: () => void };

export async function createEngine(host: HTMLElement, state: WorldState = DEFAULT_WORLD): Promise<Engine> {
  let alive = true;
  const app = new Application();
  const handle: Engine = { destroy() { alive = false; } };
  await app.init({ resizeTo: host, antialias: false, roundPixels: true, preference: 'webgl', background: '#1B1A2C', resolution: 1, autoDensity: false });
  if (!alive) { app.destroy(true, { children: true, texture: true }); return handle; }
  host.appendChild(app.canvas);
  app.canvas.style.imageRendering = 'pixelated';
  app.canvas.style.display = 'block';

  const maker = character(LOOKS.maker);
  const atlas = buildAtlas({ maker });
  const sheet: Record<string, Texture[]> = Object.fromEntries(Object.entries(maker.sheet).map(([k, v]) => [k, v.map(texOf)]));

  // ---------- world, in art pixels ----------
  const world = new Container(); world.sortableChildren = true;
  let time: TimeKey = resolveTime(useKC.getState().time);
  const viewCanvas = document.createElement('canvas'); viewCanvas.width = ROOM_W; viewCanvas.height = ROOM_H;
  const viewTex = Texture.from(viewCanvas); viewTex.source.scaleMode = 'nearest';
  const drawView = (t: number) => { const g = viewCanvas.getContext('2d')!; g.clearRect(0, 0, ROOM_W, ROOM_H); g.drawImage(bakeView(time, t).toCanvas(), 0, 0); viewTex.source.update(); };
  drawView(0);
  const view = new Sprite(viewTex); view.zIndex = -3; world.addChild(view);
  const shell = new Sprite(texOf(bakeRoom(state.rugs))); shell.zIndex = -2; world.addChild(shell);

  const blocked = new Set<string>();
  type Live = { s: Sprite; def: SpriteDef; fps: number; phase: number };
  const anim: Live[] = [];
  const at = (tx: number, ty: number) => { const [sx, sy] = tileToScreen(tx, ty); return [ROOM_OX + sx, ROOM_OY + sy] as const; };
  const place = (key: string, tx: number, ty: number, zOff = 0) => {
    const def = atlas.get(key)!; const s = new Sprite(def.frames[0]); const [x, y] = at(tx, ty);
    s.x = x - def.ax; s.y = y - def.ay - zOff; s.zIndex = (tx + def.fw) + (ty + def.fd);
    world.addChild(s); for (let i = 0; i < def.fw; i++) for (let j = 0; j < def.fd; j++) blocked.add(tx + i + ',' + (ty + j));
    return { s, def };
  };
  let lampSprite: Sprite | null = null;
  for (const it of state.items) {
    const { s, def } = place(it.key, it.tx, it.ty);
    if (it.key === 'plant') anim.push({ s, def, fps: 1.5, phase: it.tx });
    if (it.key === 'pedestal') anim.push({ s, def, fps: 2, phase: 0 });
    if (it.key === 'lamp') lampSprite = s;
    if (it.key === 'desk') { const sc = atlas.get('screens')!; const ss = new Sprite(sc.frames[0]); ss.x = s.x + def.ax - sc.ax; ss.y = s.y + def.ay - sc.ay; ss.zIndex = s.zIndex + 0.01; world.addChild(ss); anim.push({ s: ss, def: sc, fps: 3, phase: 0 }); }
    if (it.key === 'bed') { const cd = atlas.get('cat')!; const cs = new Sprite(cd.frames[0]); const [x, y] = at(it.tx + 1, it.ty + 1.6); cs.x = x - cd.ax; cs.y = y - cd.ay - 13; cs.zIndex = s.zIndex + 0.02; world.addChild(cs); anim.push({ s: cs, def: cd, fps: 1.2, phase: 0 }); }
  }

  // ---------- maker: walks a routine, sits to type ----------
  const mk = { x: 5.5, y: 1.5, f: 'ne', route: [] as [number, number][], t: 0, task: 'code', left: 6 };
  const makerSprite = new Sprite(sheet.ne_type[0]); world.addChild(makerSprite);
  const spots: Record<string, { p: [number, number]; f: string; d: [number, number] }> = {
    code: { p: [5.5, 1.5], f: 'ne', d: [8, 13] }, shelf: { p: [1.5, 1.5], f: 'ne', d: [3, 4] }, plant: { p: [8.6, 1.2], f: 'ne', d: [2.5, 3.5] },
    window: { p: [7.5, 1.4], f: 'ne', d: [3, 4] }, board: { p: [2.2, 5.5], f: 'nw', d: [3, 4] },
  };
  const free = (x: number, y: number) => x >= 0 && y >= 0 && x < RX && y < RY && !blocked.has(x + ',' + y);
  function path(from: [number, number], to: [number, number]) {
    const sx = Math.floor(from[0]), sy = Math.floor(from[1]), tx = Math.floor(to[0]), ty = Math.floor(to[1]);
    const prev = new Map<string, [number, number] | null>([[sx + ',' + sy, null]]), q: [number, number][] = [[sx, sy]];
    while (q.length) { const [x, y] = q.shift()!; if (x === tx && y === ty) break; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n: [number, number] = [x + dx, y + dy]; const k = n[0] + ',' + n[1]; if (!prev.has(k) && (free(n[0], n[1]) || (n[0] === tx && n[1] === ty))) { prev.set(k, [x, y]); q.push(n); } } }
    const out: [number, number][] = []; let c: [number, number] | null | undefined = [tx, ty];
    if (!prev.has(tx + ',' + ty)) return out;
    while (c && !(c[0] === sx && c[1] === sy)) { out.unshift([c[0] + 0.5, c[1] + 0.5]); c = prev.get(c[0] + ',' + c[1]); }
    if (out.length) out[out.length - 1] = to; return out;
  }
  const next = () => { const k = mk.task === 'code' ? ['shelf', 'plant', 'window', 'board'][Math.floor(Math.random() * 4)] : 'code'; const sp = spots[k]; mk.route = path([mk.x, mk.y], sp.p); mk.task = 'walk:' + k; };
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (reduce) mk.left = 1e9;

  // ---------- lights (drawn into a light map) ----------
  const lights = new Container();
  const warm = halo(64, '255,190,110', 0.9), cool = halo(40, '120,170,255', 0.55), mint = halo(26, '110,230,210', 0.6), tiny = halo(10, '255,200,140', 0.45);
  const addLight = (t: Texture, x: number, y: number) => { const s = new Sprite(t); s.anchor.set(0.5); s.blendMode = 'add'; s.x = Math.round(x); s.y = Math.round(y); lights.addChild(s); return s; };
  const lampXY = at(3.5, 0.5); const lampLight = addLight(warm, lampXY[0], lampXY[1] - 38);
  const deskXY = at(5, 0.3); addLight(cool, deskXY[0], deskXY[1] - 28);
  const pedXY = at(8.5, 5.5); addLight(mint, pedXY[0], pedXY[1] - 24);
  const bulbSprites = bulbs().map(([x, y]) => addLight(tiny, x, y));
  // sunbeam (day): soft patch on the floor under the window
  const beamCv = document.createElement('canvas'); beamCv.width = ROOM_W; beamCv.height = ROOM_H; const bg = beamCv.getContext('2d')!;
  const F = (fx: number, fy: number): [number, number] => [ROOM_OX + fx - fy, ROOM_OY + (fx + fy) / 2];
  bg.fillStyle = 'rgba(255,225,170,0.32)'; bg.beginPath(); [F(64, 14), F(124, 14), F(150, 70), F(90, 70)].forEach(([x, y], i) => (i ? bg.lineTo(x, y) : bg.moveTo(x, y))); bg.closePath(); bg.fill();
  const beamTex = Texture.from(beamCv); beamTex.source.scaleMode = 'nearest';
  const beamSprite = new Sprite(beamTex); beamSprite.blendMode = 'add'; lights.addChild(beamSprite);

  // ---------- render targets ----------
  const pal = paletteTexture();
  let zoom = useKC.getState().zoom, rtW = 0, rtH = 0;
  let rtWorld = RenderTexture.create({ width: 8, height: 8 }), rtLight = RenderTexture.create({ width: 8, height: 8 }), rtPost = RenderTexture.create({ width: 8, height: 8 });
  const filter = gradeFilter(rtLight, pal);
  const post = new Sprite(rtWorld); post.filters = [filter];
  const postWrap = new Container(); postWrap.addChild(post);
  const display = new Sprite(rtPost); app.stage.addChild(display);
  const lightsWrap = new Container(); lightsWrap.addChild(lights);
  const cam = { x: ROOM_W / 2, y: ROOM_H / 2 + 6 };
  function resize() {
    const w = Math.ceil(app.screen.width / zoom) + 2, h = Math.ceil(app.screen.height / zoom) + 2;
    if (w === rtW && h === rtH) return; rtW = w; rtH = h;
    const old = [rtWorld, rtLight, rtPost];
    rtWorld = RenderTexture.create({ width: w, height: h, scaleMode: 'nearest' }); rtLight = RenderTexture.create({ width: w, height: h, scaleMode: 'nearest' }); rtPost = RenderTexture.create({ width: w, height: h, scaleMode: 'nearest' });
    post.texture = rtWorld; display.texture = rtPost; filter.resources.uLight = rtLight.source;
    for (const rt of old) rt.destroy(true);
    filter.resources.gradeUniforms.uniforms.uSize[0] = w; filter.resources.gradeUniforms.uniforms.uSize[1] = h;
  }
  const applyGrade = () => { const g = GRADE[time], u = filter.resources.gradeUniforms.uniforms; u.uTint.set(g.tint); u.uLift.set([...g.lift, g.light]); };
  applyGrade();

  // ---------- input: drag to pan ----------
  let drag: { x: number; y: number; cx: number; cy: number } | null = null;
  const down = (e: PointerEvent) => { drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y }; app.canvas.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent) => { if (!drag) return; cam.x = drag.cx - (e.clientX - drag.x) / zoom; cam.y = drag.cy - (e.clientY - drag.y) / zoom; cam.x = Math.max(0, Math.min(ROOM_W, cam.x)); cam.y = Math.max(0, Math.min(ROOM_H, cam.y)); };
  const up = () => { drag = null; };
  app.canvas.addEventListener('pointerdown', down); app.canvas.addEventListener('pointermove', move); app.canvas.addEventListener('pointerup', up); app.canvas.addEventListener('pointercancel', up);
  const unsub = useKC.subscribe((s, p) => {
    if (s.zoom !== p.zoom) { zoom = s.zoom; }
    if (s.time !== p.time) { time = resolveTime(s.time); applyGrade(); drawView(clock); }
  });

  // ---------- loop ----------
  let clock = 0, viewT = 0;
  const tick = () => {
    const dt = Math.min(0.05, app.ticker.deltaMS / 1000); clock += dt;
    resize();
    for (const a of anim) a.s.texture = a.def.frames[Math.floor(clock * a.fps + a.phase) % a.def.frames.length];
    if (!reduce && (viewT += dt) > 0.25) { viewT = 0; drawView(clock); }
    // maker
    if (mk.route.length) {
      const [tx, ty] = mk.route[0], dx = tx - mk.x, dy = ty - mk.y, d = Math.hypot(dx, dy), st = 2.2 * dt;
      mk.f = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'se' : 'nw') : (dy > 0 ? 'sw' : 'ne');
      if (d <= st) { mk.x = tx; mk.y = ty; mk.route.shift(); if (!mk.route.length) { const k = mk.task.slice(5); const sp = spots[k]; mk.task = k; mk.f = sp.f; mk.left = sp.d[0] + Math.random() * (sp.d[1] - sp.d[0]); } }
      else { mk.x += dx / d * st; mk.y += dy / d * st; }
      mk.t += dt; makerSprite.texture = sheet[mk.f + '_walk'][Math.floor(mk.t * 8) % 4];
    } else {
      mk.t += dt; if ((mk.left -= dt) <= 0) next();
      makerSprite.texture = mk.task === 'code' ? sheet.ne_type[Math.floor(mk.t * 9) % 2] : sheet[mk.f + '_stand'][0];
    }
    const [mx, my] = at(mk.x, mk.y); makerSprite.x = Math.round(mx - 9); makerSprite.y = Math.round(my - 26 - (mk.task === 'code' && !mk.route.length ? 4 : 0)); makerSprite.zIndex = mk.x + mk.y + 0.5;
    // lights by time
    const night = time === 'night', dusk = time === 'dusk';
    lampLight.visible = night || dusk; bulbSprites.forEach((b, i) => { b.visible = night || dusk; b.alpha = 1; if (!reduce && night && Math.sin(clock * 1.4 + i) < -0.85) b.visible = false; });
    beamSprite.visible = time === 'noon' || time === 'dawn';
    if (lampSprite) lampSprite.texture = atlas.get('lamp')!.frames[night || dusk ? 1 : 0];
    // camera: whole art pixels in the low-res pass, sub-pixel remainder in the final blit
    const ox = Math.floor(rtW / 2 - cam.x), oy = Math.floor(rtH / 2 - cam.y);
    const fx = (rtW / 2 - cam.x) - ox, fy = (rtH / 2 - cam.y) - oy;
    world.x = ox; world.y = oy; lights.x = ox; lights.y = oy;
    app.renderer.render({ container: world, target: rtWorld, clear: true, clearColor: [0, 0, 0, 0] });
    app.renderer.render({ container: lightsWrap, target: rtLight, clear: true, clearColor: [0, 0, 0, 1] });
    app.renderer.render({ container: postWrap, target: rtPost, clear: true, clearColor: [0, 0, 0, 0] });
    display.scale.set(zoom); display.x = Math.round((fx - 1) * zoom); display.y = Math.round((fy - 1) * zoom);
  };
  app.ticker.add(tick);

  handle.destroy = () => {
    alive = false; unsub(); app.ticker.remove(tick);
    app.canvas.removeEventListener('pointerdown', down); app.canvas.removeEventListener('pointermove', move); app.canvas.removeEventListener('pointerup', up); app.canvas.removeEventListener('pointercancel', up);
    for (const rt of [rtWorld, rtLight, rtPost]) rt.destroy(true);
    app.destroy(true, { children: true, texture: true });
  };
  return handle;
}
