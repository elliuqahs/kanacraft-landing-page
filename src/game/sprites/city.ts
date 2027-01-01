import { Pix, rng, bayer } from '../pix';
import { R } from '../palette';
import { iso } from '../iso';
import { ROOM_OX, ROOM_OY, ROOM_W, ROOM_H, RX, RY, WH, U, type TimeKey } from './room';

/** Around the room: sky, the city skyline, and the apartment block under our room. */
const hash = (x: number, y: number) => { let h = x * 374761393 + y * 668265263; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967296; };

export function skyRamp(t: TimeKey) {
  return t === 'night' ? [R.sky[0], R.sky[1], R.sky[2]] : t === 'dusk' ? [R.dusk[0], R.dusk[1], R.dusk[3]] : t === 'dawn' ? [R.dusk[2], R.dusk[4], R.sky[5]] : [R.sky[3], R.sky[4], R.sky[5]];
}
/** full-screen sky, dithered bands; stars at night, sun/moon */
export function bakeSky(w: number, h: number, t: TimeKey): Pix {
  const p = new Pix(w, h), s = skyRamp(t);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const g = y / h + (bayer(x, y) - 0.5) * 0.14;
    let c = g < 0.38 ? s[0] : g < 0.72 ? s[1] : s[2];
    if (t === 'night' && y < h * 0.6 && hash(x, y) > 0.994) c = hash(y, x) > 0.5 ? R.paper[3] : R.sky[4];
    p.set(x, y, c);
  }
  const [cx, cy] = [Math.round(w * 0.82), Math.round(h * 0.16)];
  if (t === 'night') { for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const d = Math.hypot(x, y); if (d <= 6) p.set(cx + x, cy + y, Math.hypot(x + 3, y - 2) < 5 ? s[0] : d > 5 ? R.paper[2] : R.paper[3]); } }
  else if (t === 'dusk' || t === 'dawn') { for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) if (Math.hypot(x, y) <= 8) p.set(cx + x, cy + 30 + y, Math.hypot(x, y) > 6.5 ? R.dusk[3] : R.dusk[4]); }
  return p;
}
/** ground colour around the house, per time */
/** City skyline strip (repeats horizontally). layer 0: hazy far towers; layer 1: mid-rise blocks with window grids and
 *  rooftop kit (water tanks, antennas, AC boxes). */
export function bakeSkyline(layer: 0 | 1, t: TimeKey, W = 512, H = 380): { body: Pix } {
  const p = new Pix(W, H), rand = rng(layer ? 77 : 31), night = t === 'night', dusk = t === 'dusk';
  const lit = night ? 0.42 : dusk ? 0.22 : 0.03;
  const C = layer === 0
    ? { body: night ? R.city[1] : dusk ? R.dusk[1] : R.city[3], edge: night ? R.city[2] : dusk ? R.dusk[2] : R.city[4], win: night ? R.city[0] : dusk ? R.dusk[0] : R.city[2] }
    : { body: night ? R.city[0] : dusk ? R.dusk[0] : R.city[2], edge: night ? R.city[1] : dusk ? R.dusk[1] : R.city[3], win: night ? R.metal[1] : dusk ? R.city[0] : R.city[1] };
  let x = 0;
  while (x < W) {
    const bw = Math.min(W - x, layer ? 22 + Math.floor(rand() * 30) : 14 + Math.floor(rand() * 22));
    const bh = (layer ? 40 + Math.floor(rand() * 80) : 80 + Math.floor(rand() * 90)) + H - 170, top = H - bh, seed = Math.floor(rand() * 1e6);
    const gx = layer ? 5 : 4, gy = layer ? 7 : 5, ww = layer ? 3 : 2, wh = layer ? 4 : 2;
    for (let i = 0; i < bw; i++) for (let y = top; y < H; y++) {
      let c = i < 2 ? C.edge : y === top ? C.edge : C.body;
      const cx = i - 3, cy = y - top - 5;
      if (i > 2 && i < bw - 3 && cy >= 0 && cx % gx < ww && cy % gy < wh) {
        const k = hash(seed + Math.floor(cx / gx), Math.floor(cy / gy));
        if (k < lit) { c = k < lit * 0.55 ? R.glow[0] : R.honey[3]; }
        else c = !night && !dusk && layer && k > 0.86 ? R.sky[4] : C.win;
      }
      p.set(x + i, y, c);
    }
    const r = rand(), mid = x + (bw >> 1);
    if (layer && r < 0.35 && bw > 14) { for (let j = 0; j < 7; j++) for (let i = -4; i <= 4; i++) p.set(mid + i, top - 4 - j, i < -1 ? C.edge : C.body); for (let j = 0; j < 4; j++) { p.set(mid - 3, top - j, C.body); p.set(mid + 3, top - j, C.body); } }
    else if (r < 0.6 && bw > 8) { const h = layer ? 10 : 16; for (let j = 1; j <= h; j++) p.set(mid, top - j, C.edge); p.set(mid, top - h - 1, R.red[3]); }
    else if (layer && r < 0.8 && bw > 12) { p.rect(x + 4, top - 4, 7, 4, C.edge); p.rect(x + 5, top - 3, 5, 2, C.body); }
    x += bw + (layer ? Math.floor(rand() * 3) : 0);
  }
  return { body: p };
}
export const FACADE_D = WH * 3 + 30;
const litShare = (t: TimeKey) => (t === 'night' ? 0.5 : t === 'dusk' ? 0.32 : t === 'dawn' ? 0.12 : 0.04);
/** the apartment block under our room: white floor slabs, concrete columns, full-height glazing with glass balconies */
export function bakeFacade(t: TimeKey): { body: Pix; glow: Pix } {
  const p = new Pix(ROOM_W, ROOM_H + FACADE_D), X = RX * U, Y = RY * U, lit = litShare(t) * 0.85, day = t === 'noon' || t === 'dawn';
  const faceColor = (u: number, z: number, side: 0 | 1, len: number) => {
    const d = -z - 4, fl = Math.floor(d / WH), fz = d % WH, fog = d / FACADE_D + (bayer(u, d) - 0.5) * 0.25;
    const wall = side ? R.plaster[2] : R.plaster[3], slab = side ? R.plaster[3] : R.plaster[4];
    if (fz < 5) return fz === 4 ? R.plaster[1] : slab; // floor slab edge + its shadow
    const bay = 32, n = Math.max(1, Math.round(len / bay)), cell = len / n, k = Math.floor(u / cell), bu = u - k * cell;
    if (bu < 3 || bu > cell - 2) return bu === 0 ? R.plaster[1] : wall; // columns
    const on = hash(k + side * 17, fl) < lit, glass = day ? (side ? R.city[1] : R.city[2]) : (side ? R.ink[0] : R.city[0]);
    // glass balcony rail across the lower third
    if (fz >= 48 && fz < 62) {
      if (fz === 48) return R.metal[3];
      if ((bu - 3) % 5 === 0) return R.metal[2];
      if (hash(k + 3, fl + side * 7) < 0.3 && fz < 54 && bu > 6 && bu < 14) return bayer(u, d) < 0.5 ? R.leaf[3] : R.leaf[2]; // a plant
      return bayer(u, d) < 0.5 ? (on && !day ? R.honey[2] : day ? R.city[3] : R.metal[1]) : (day ? (side ? R.city[2] : R.city[3]) : glass);
    }
    if (fz >= 62) return fog > 0.7 ? R.plaster[1] : wall; // spandrel
    // full-height glazing
    if (Math.abs(bu - cell / 2) < 1) return R.metal[2]; // mullion
    if (fz === 5 || fz === 47) return R.metal[3];
    if (on && !day) return fz > 36 ? R.honey[3] : (bu + fz) % 9 === 0 ? R.glow[1] : R.glow[0];
    if (day && (bu + fz) % 26 < 3) return R.sky[4]; // reflection streak
    return day && fz < 20 && hash(k, fl + 11) < 0.5 ? R.paper[2] : glass; // some curtains drawn
  };
  const ox = ROOM_OX, oy = ROOM_OY;
  for (let z = -5; z >= -FACADE_D; z--) {
    for (let u = 0; u <= X; u++) { const [a, b] = iso(u, Y, z); p.set(ox + a, oy + Math.floor(b), faceColor(u, z, 0, X)); }
    for (let v = 0; v <= Y; v++) { const [a, b] = iso(X, v, z); p.set(ox + a, oy + Math.floor(b), faceColor(Y - v, z, 1, Y)); }
  }
  // lit windows also go into the light map, so they glow through the night grade
  const g = new Pix(p.w, p.h), warm = new Set([R.glow[0], R.glow[1], R.honey[2], R.honey[3]]);
  if (t !== 'noon') for (let i = 0; i < p.d.length; i++) if (warm.has(p.d[i])) g.d[i] = R.glow[0];
  return { body: p, glow: g };
}
/** soft pixel cloud */
export function bakeCloud(w: number, seed: number): Pix {
  const h = Math.round(w * 0.36), p = new Pix(w, h), rand = rng(seed), blobs: [number, number, number][] = [];
  for (let i = 0; i < 5; i++) blobs.push([w * (0.18 + 0.16 * i), h * (0.55 - rand() * 0.2), h * (0.35 + rand() * 0.22)]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let inside = false, top = 1; for (const [cx, cy, r] of blobs) { const d = Math.hypot(x - cx, (y - cy) * 1.2) / r; if (d < 1) { inside = true; top = Math.min(top, (y - (cy - r)) / (r * 2)); } } if (inside && y < h - 1) p.set(x, y, top < 0.35 ? R.paper[4] : bayer(x, y) < 0.5 && top > 0.55 ? R.sky[4] : R.paper[3]); }
  for (let x = 0; x < w; x++) for (let y = h - 1; y >= 0; y--) if (p.get(x, y)) { p.set(x, y, R.sky[4]); break; }
  return p;
}
