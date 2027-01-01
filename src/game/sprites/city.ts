import { Pix, rng, bayer } from '../pix';
import { R } from '../palette';
import { iso } from '../iso';
import { ROOM_OX, ROOM_OY, ROOM_W, ROOM_H, RX, RY, WH, U, type TimeKey } from './room';

/** The village around the room: sky, far mountains, near hills with rice terraces, and the kos house below our floor. */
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
const TAU = Math.PI * 2;
/** ground colour under the near hills, per time (engine tints the fill below the strip with it) */
export const groundHex = (t: TimeKey) => (t === 'night' ? '#17303A' : t === 'dusk' ? '#1F4F48' : '#2F7A52');
/** repeating village strip; layer 0 far mountains, 1 near hills with rice terraces, palms and houses. Bottom rows solid. */
export function bakeSkyline(layer: 0 | 1, t: TimeKey, W = 480, H = 260): Pix {
  const p = new Pix(W, H), rand = rng(layer ? 77 : 31), lit = litShare(t) + 0.2, night = t === 'night', dusk = t === 'dusk';
  if (layer === 0) {
    const body = night ? R.city[1] : dusk ? R.dusk[1] : R.city[3], lite = night ? R.city[2] : dusk ? R.dusk[2] : R.city[4], dark = night ? R.city[0] : dusk ? R.dusk[0] : R.city[2];
    for (let x = 0; x < W; x++) {
      const ridge = 52 + 12 * Math.sin(TAU * x / W * 3) + 7 * Math.sin(TAU * x / W * 7 + 1), vol = Math.min(150, 168 - Math.abs(x - 150) * 0.95);
      const h = Math.max(ridge, vol), top = Math.round(H - 110 - h);
      for (let y = Math.max(0, top); y < H; y++) { const slope = x < 150 && vol >= ridge; p.set(x, y, y === top ? lite : slope && (y - top) < 60 && bayer(x, y) < 0.5 ? lite : (y - top) > 70 && bayer(x, y) < 0.5 ? dark : body); }
    }
    return p;
  }
  const g = night ? [R.leaf[0], R.city[0], R.leaf[1]] : dusk ? [R.leaf[1], R.dusk[0], R.leaf[2]] : [R.leaf[3], R.leaf[4], R.leaf[2]];
  const ground = night ? R.leaf[0] : dusk ? R.leaf[1] : R.leaf[2];
  const hill = (x: number) => Math.round(118 + 16 * Math.sin(TAU * x / W * 2) + 7 * Math.sin(TAU * x / W * 5 + 1));
  for (let x = 0; x < W; x++) {
    const top = H - hill(x);
    for (let y = top; y < H; y++) { const d = y - top; let c = d > 96 ? ground : (d % 8 === 0 ? g[2] : (Math.floor(d / 8) % 2 ? g[0] : g[1])); if (d > 0 && d % 8 !== 0 && bayer(x, y) < 0.18) c = g[2]; p.set(x, y, c); }
  }
  // houses: white walls, red tile roofs, a window that may be lit
  for (let i = 0; i < 5; i++) {
    const hx = Math.floor(rand() * (W - 20)), hy = H - hill(hx + 8) + 6, wall = night ? R.city[1] : dusk ? R.plaster[1] : R.paper[2], roof = night ? R.red[0] : R.red[2];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) p.set(hx + x, hy - y, wall);
    for (let y = 0; y < 5; y++) for (let x = -1 - (4 - y); x < 17 + (4 - y) - 8; x++) p.set(hx + x + 4, hy - 8 - y, roof);
    const on = rand() < lit; p.rect(hx + 4, hy - 5, 3, 3, on && t !== 'noon' ? R.glow[0] : R.ink[1]); p.rect(hx + 10, hy - 6, 3, 6, night ? R.oak[0] : R.oak[1]);
  }
  // coconut palms
  let x = 6 + Math.floor(rand() * 20);
  while (x < W - 8) {
    const base = H - hill(x) + 4, h = 24 + Math.floor(rand() * 14), lean = rand() < 0.5 ? -1 : 1, trunk = night ? R.city[0] : R.oak[1], frond = night ? R.leaf[0] : dusk ? R.leaf[1] : R.leaf[2], lite = night ? R.leaf[1] : R.leaf[3];
    let tx = x;
    for (let y = 0; y < h; y++) { if (y % 9 === 8) tx += lean; p.set(tx, base - y, trunk); }
    const top = base - h;
    for (const [dx, dy] of [[-1, 0], [1, 0], [-1, -1], [1, -1], [0, 1]]) for (let k = 1; k < 8; k++) { const fx = tx + dx * k, fy = top + dy * Math.floor(k / 3) + Math.floor(k * k / 14); p.set(fx, fy, k < 3 ? lite : frond); if (k > 4) p.set(fx, fy + 1, frond); }
    p.set(tx, top, lite); p.set(tx - 1, top + 2, R.oak[0]); p.set(tx + 1, top + 2, R.oak[0]);
    x += 22 + Math.floor(rand() * 48);
  }
  return p;
}
export const FACADE_D = WH + 22;
/** the kos house under our floor: one storey of plaster with wooden windows, a stone plinth, grass at the foot */
export function bakeFacade(t: TimeKey): Pix {
  const p = new Pix(ROOM_W, ROOM_H + FACADE_D), X = RX * U, Y = RY * U, lit = litShare(t) + 0.15;
  const faceColor = (u: number, z: number, side: 0 | 1, len: number) => {
    const d = -z - 4; // depth below the slab
    const shade = side ? R.plaster[2] : R.plaster[3], dark = side ? R.plaster[1] : R.plaster[2];
    if (d < 3) return side ? R.oak[0] : R.oak[1];
    if (d >= WH + 8) return (hash(u, d) < 0.5 || d > WH + 14) ? (t === 'night' ? R.leaf[0] : R.leaf[2]) : R.leaf[3]; // grass
    if (d >= WH) return ((u + (Math.floor(d / 4) % 2) * 5) % 10 === 0 || d % 4 === 0) ? R.metal[2] : R.metal[3]; // stone plinth
    const n = Math.max(1, Math.floor(len / 44)), cell = len / n, k = Math.floor(u / cell), wu = u - k * cell - (cell - 24) / 2;
    if (wu >= 0 && wu < 24 && d >= 16 && d < 50) {
      const a = wu, b = d - 16, on = hash(k + side * 17, 1) < lit;
      if (a < 2 || a >= 22 || b < 2 || b >= 32) return R.wood[2];
      if (a === 11 || a === 12 || b === 16) return R.wood[1];
      if (on) return b > 24 ? R.honey[2] : R.glow[0];
      return R.ink[1];
    }
    return (bayer(u, d) < 0.25 && d > WH - 18) ? dark : shade;
  };
  const ox = ROOM_OX, oy = ROOM_OY;
  for (let z = -5; z >= -FACADE_D; z--) {
    for (let u = 0; u <= X; u++) { const [a, b] = iso(u, Y, z); p.set(ox + a, oy + Math.floor(b), faceColor(u, z, 0, X)); }
    for (let v = 0; v <= Y; v++) { const [a, b] = iso(X, v, z); p.set(ox + a, oy + Math.floor(b), faceColor(Y - v, z, 1, Y)); }
  }
  return p;
}
