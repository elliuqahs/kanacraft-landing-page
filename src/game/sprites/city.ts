import { Pix, rng, bayer } from '../pix';
import { R } from '../palette';
import { iso } from '../iso';
import { clump } from './draw';
import { ROOM_OX, ROOM_OY, ROOM_W, ROOM_H, RX, RY, U, type TimeKey } from './room';

/** Around the room: sky, the city skyline, and our rooftop. */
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
export const ROOF_M = 24, ROOF_D = 26, ROOF_PAD = 60;
/** Our rooftop: a concrete deck a little bigger than the room, a low parapet, a short cut-away block under it,
 *  and rooftop things (water tank, AC units, plants, a dish, a lamp). In room screen space, widened by ROOF_PAD. */
export function bakeRooftop(): { back: Pix; front: Pix; lamps: [number, number][] } {
  const X = RX * U, Y = RY * U, M = ROOF_M, W = ROOM_W + ROOF_PAD * 2, H = ROOM_H + ROOF_D + M + 40;
  const back = new Pix(W, H), front = new Pix(W, H), ox = ROOM_OX + ROOF_PAD, oy = ROOM_OY;
  const S = (u: number, v: number, z: number): [number, number] => { const [a, b] = iso(u, v, z); return [ox + a, oy + b]; };
  back.poly([S(-M, -M, -4), S(X + M, -M, -4), S(X + M, Y + M, -4), S(-M, Y + M, -4)], (sx, sy) => {
    const a = sx - ox, b = sy - oy - 4, u = b + a / 2, v = b - a / 2;
    if (u > X + M - 4 || v > Y + M - 4 || u < -M + 3 || v < -M + 3) return R.plaster[3];
    return (Math.floor(u) % 16 === 0 || Math.floor(v) % 16 === 0) ? R.plaster[1] : hash(Math.floor(u), Math.floor(v)) < 0.06 ? R.plaster[1] : R.plaster[2];
  });
  const side = (pts: [number, number][], lite: boolean) => back.poly(pts, (sx, sy) => { const d = (sy - pts[1][1]) / (ROOF_D + 30); return d < 0.08 ? R.plaster[lite ? 4 : 3] : bayer(sx, sy) < d * 1.1 ? R.metal[lite ? 3 : 2] : lite ? R.plaster[1] : R.plaster[0]; });
  side([S(-M, Y + M, -4), S(X + M, Y + M, -4), S(X + M, Y + M, -4 - ROOF_D), S(-M, Y + M, -4 - ROOF_D)], true);
  side([S(X + M, -M, -4), S(X + M, Y + M, -4), S(X + M, Y + M, -4 - ROOF_D), S(X + M, -M, -4 - ROOF_D)], false);
  for (let u = -M; u <= X + M; u++) for (let z = -4; z < 2; z++) { const [a, b] = S(u, Y + M, z); front.set(Math.round(a), Math.floor(b), z === 1 ? R.plaster[4] : R.plaster[3]); }
  for (let v = -M; v <= Y + M; v++) for (let z = -4; z < 2; z++) { const [a, b] = S(X + M, v, z); front.set(Math.round(a), Math.floor(b), z === 1 ? R.plaster[4] : R.plaster[2]); }
  const box = (p: Pix, u: number, v: number, w: number, d: number, h: number, top: number, l: number, r: number) => {
    p.poly([S(u, v, h - 4), S(u + w, v, h - 4), S(u + w, v + d, h - 4), S(u, v + d, h - 4)], top);
    p.poly([S(u, v + d, h - 4), S(u + w, v + d, h - 4), S(u + w, v + d, -4), S(u, v + d, -4)], l);
    p.poly([S(u + w, v, h - 4), S(u + w, v + d, h - 4), S(u + w, v + d, -4), S(u + w, v, -4)], r);
  };
  box(back, X + 2, -M + 2, 18, 18, 8, R.metal[3], R.metal[2], R.metal[1]);
  { const [cx, cy] = S(X + 11, -M + 11, 8); for (let y = -20; y <= 0; y++) for (let x = -9; x <= 9; x++) { const e = (x * x) / 81 + (y + 20) ** 2 / 9 <= 1; if (y > -20 || e) back.set(Math.round(cx + x), Math.round(cy + y), e && y < -17 ? R.ink[4] : x < -4 ? R.ink[4] : x < 4 ? R.ink[3] : R.ink[2]); } for (let x = -9; x <= 9; x++) back.set(Math.round(cx + x), Math.round(cy - 10), R.ink[1]); }
  for (const v of [20, 52]) { box(front, X + 6, v, 12, 18, 11, R.paper[3], R.paper[1], R.paper[2]); const [fx, fy] = S(X + 18, v + 9, 3); for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; front.set(Math.round(fx + Math.cos(a) * 3), Math.round(fy + Math.sin(a) * 3), R.metal[3]); } front.set(Math.round(fx), Math.round(fy), R.metal[2]); }
  const rand = rng(8);
  for (const u of [14, 40, 70]) { const [px, py] = S(u, Y + 12, -4).map(Math.round); front.rect(px - 4, py - 7, 9, 7, R.red[2]); front.rect(px - 4, py - 7, 9, 1, R.red[4]); clump(front, px, py - 12, 6, 5, [...R.leaf], rand); }
  { const [dx, dy] = S(-M + 8, Y - 20, -4).map(Math.round); for (let j = 0; j < 8; j++) back.set(dx, dy - j, R.metal[3]); for (let y = -6; y <= 6; y++) for (let x = -2; x <= 5; x++) if ((x - 1) ** 2 / 12 + y * y / 36 <= 1) back.set(dx + x, dy - 14 + y, x < 1 ? R.paper[3] : R.paper[2]); }
  const [lx, ly] = S(X + M - 6, Y + M - 6, -4).map(Math.round); for (let j = 0; j < 30; j++) front.set(lx, ly - j, R.metal[2]); front.rect(lx - 2, ly - 33, 5, 3, R.metal[3]); front.rect(lx - 1, ly - 31, 3, 1, R.glow[0]);
  back.selout(); front.selout();
  return { back, front, lamps: [[lx - ROOF_PAD, ly - 31]] };
}
/** soft pixel cloud */
export function bakeCloud(w: number, seed: number): Pix {
  const h = Math.round(w * 0.36), p = new Pix(w, h), rand = rng(seed), blobs: [number, number, number][] = [];
  for (let i = 0; i < 5; i++) blobs.push([w * (0.18 + 0.16 * i), h * (0.55 - rand() * 0.2), h * (0.35 + rand() * 0.22)]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let inside = false, top = 1; for (const [cx, cy, r] of blobs) { const d = Math.hypot(x - cx, (y - cy) * 1.2) / r; if (d < 1) { inside = true; top = Math.min(top, (y - (cy - r)) / (r * 2)); } } if (inside && y < h - 1) p.set(x, y, top < 0.35 ? R.paper[4] : bayer(x, y) < 0.5 && top > 0.55 ? R.sky[4] : R.paper[3]); }
  for (let x = 0; x < w; x++) for (let y = h - 1; y >= 0; y--) if (p.get(x, y)) { p.set(x, y, R.sky[4]); break; }
  return p;
}
