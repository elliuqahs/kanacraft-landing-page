import { Pix, rng, bayer } from '../pix';
import { R } from '../palette';
import { iso } from '../iso';
import { ROOM_OX, ROOM_OY, ROOM_W, ROOM_H, RX, RY, WH, U, type TimeKey } from './room';

/** The city around the room: sky, two skyline layers, and the kos building below our floor. */
const hash = (x: number, y: number) => { let h = x * 374761393 + y * 668265263; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967296; };
const litShare = (t: TimeKey) => (t === 'night' ? 0.5 : t === 'dusk' ? 0.32 : t === 'dawn' ? 0.12 : 0.04);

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
/** repeating skyline strip; layer 0 far, 1 near. Bottom rows solid so it can sit on a ground fill. */
export function bakeSkyline(layer: 0 | 1, t: TimeKey, W = 480, H = 260): Pix {
  const p = new Pix(W, H), rand = rng(layer ? 77 : 31), lit = litShare(t);
  const body = layer ? (t === 'night' ? R.city[0] : t === 'dusk' ? R.dusk[0] : R.city[2]) : (t === 'night' ? R.city[1] : t === 'dusk' ? R.dusk[1] : R.city[3]);
  const edge = layer ? (t === 'night' ? R.city[1] : R.city[3]) : (t === 'night' ? R.city[2] : R.city[4]);
  let x = 0;
  while (x < W) {
    const bw = layer ? 18 + Math.floor(rand() * 26) : 12 + Math.floor(rand() * 20), bh = (layer ? 30 + Math.floor(rand() * 70) : 60 + Math.floor(rand() * 85)) + H - 150, gap = layer ? Math.floor(rand() * 6) : 0;
    const w = Math.min(bw, W - x), top = H - bh, seed = Math.floor(rand() * 1e6);
    for (let i = 0; i < w; i++) for (let y = top; y < H; y++) {
      let c = i === 0 || y === top ? edge : body;
      const wx = (i - 2) % (layer ? 5 : 4), wy = (y - top - 3) % (layer ? 6 : 5);
      if (i > 1 && i < w - 2 && y > top + 2 && wx >= 0 && wx < 2 && wy >= 0 && wy < (layer ? 3 : 2)) { const k = hash(seed + Math.floor((i - 2) / (layer ? 5 : 4)), Math.floor((y - top - 3) / (layer ? 6 : 5))); if (k < lit) c = k < lit * 0.5 ? R.glow[0] : R.honey[3]; else if (t !== 'night') c = layer ? R.city[1] : R.city[2]; }
      p.set(x + i, y, c);
    }
    if (!layer && bh > 120 + H - 150 && w > 6) { p.set(x + (w >> 1), top - 1, edge); p.set(x + (w >> 1), top - 2, edge); p.set(x + (w >> 1), top - 3, R.red[3]); }
    x += w + gap;
  }
  return p;
}
export const FACADE_D = WH * 3 + 30;
/** the kos building under our floor: two outer walls going down, one row of rooms per floor */
export function bakeFacade(t: TimeKey): Pix {
  const p = new Pix(ROOM_W, ROOM_H + FACADE_D), X = RX * U, Y = RY * U, lit = litShare(t) + 0.15;
  const faceColor = (u: number, z: number, side: 0 | 1, len: number) => {
    const d = -z - 4; // depth below the slab
    const fl = Math.floor(d / WH), fz = d % WH;
    const shade = side ? R.plaster[1] : R.plaster[2], dark = side ? R.plaster[0] : R.plaster[1];
    if (fz < 3) return side ? R.oak[0] : R.oak[1]; // ledge between floors
    const fog = d / FACADE_D + (bayer(u, d) - 0.5) * 0.3;
    // windows: one per 40 units, centred on the face
    const n = Math.max(1, Math.floor(len / 40)), cell = len / n, k = Math.floor(u / cell), wu = u - k * cell - (cell - 26) / 2;
    if (wu >= 0 && wu < 26 && fz >= 18 && fz < 52) {
      const a = wu, b = fz - 18, on = hash(k + side * 17, fl) < lit;
      if (a < 2 || a >= 24 || b < 2 || b >= 32) return R.oak[0];
      if ((a - 2) % 6 === 5) return R.metal[1]; // teralis bars
      if (on) return b > 24 ? R.honey[2] : (a + b) % 7 === 0 ? R.glow[1] : R.glow[0];
      return hash(k, fl + 9) < 0.5 ? R.city[1] : R.ink[1];
    }
    // AC unit under some windows
    if (hash(k + side * 5, fl + 3) < 0.45 && wu >= 4 && wu < 20 && fz >= 56 && fz < 66) return wu < 5 || wu >= 19 || fz === 56 ? R.metal[2] : (wu % 3 === 0 ? R.metal[3] : R.paper[2]);
    return fog > 0.75 ? dark : shade;
  };
  const ox = ROOM_OX, oy = ROOM_OY;
  for (let z = -5; z >= -FACADE_D; z--) {
    for (let u = 0; u <= X; u++) { const [a, b] = iso(u, Y, z); p.set(ox + a, oy + Math.floor(b), faceColor(u, z, 0, X)); }
    for (let v = 0; v <= Y; v++) { const [a, b] = iso(X, v, z); p.set(ox + a, oy + Math.floor(b), faceColor(Y - v, z, 1, Y)); }
  }
  return p;
}
