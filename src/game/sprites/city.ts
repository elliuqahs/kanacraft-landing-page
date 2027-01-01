import { Pix, rng, bayer } from '../pix';
import { R } from '../palette';
import { iso } from '../iso';
import { clump } from './draw';
import { ROOM_OX, ROOM_OY, ROOM_W, ROOM_H, RX, RY, WH, U, type TimeKey } from './room';

/** Around the room: sky, grass, trees beside the house, and the kos house below our floor. */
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
/** ground colour around the house, per time */
export const groundHex = (t: TimeKey) => (t === 'night' ? '#1F4F48' : t === 'dusk' ? '#2F7A52' : '#4E9E5C');
export const TREE_PAD = 130;
/** trees and bushes beside the house, in room screen space widened by TREE_PAD on both sides.
 *  back: drawn behind the house (peeking past its walls), front: beside it at the foot. */
export function bakeTrees(seed = 5): { back: Pix; front: Pix } {
  const W = ROOM_W + TREE_PAD * 2, H = ROOM_H + FACADE_D + 30, rand = rng(seed);
  const back = new Pix(W, H), front = new Pix(W, H), X = RX * U, Y = RY * U, D = FACADE_D;
  const at = (sx: number, sy: number): [number, number] => [ROOM_OX + TREE_PAD + sx, ROOM_OY + sy];
  const shade = (p: Pix, x: number, y: number, rx: number) => { for (let j = -3; j <= 3; j++) for (let i = -rx; i <= rx; i++) if ((i * i) / (rx * rx) + (j * j) / 9 <= 1 && bayer(x + i, y + j) < 0.6) p.set(x + i, y + j, R.leaf[1]); };
  const tree = (p: Pix, x: number, y: number, h: number, r: number) => {
    shade(p, x, y, r - 4);
    for (let j = 0; j < h; j++) { p.set(x - 1, y - j, R.oak[1]); p.set(x, y - j, R.oak[2]); p.set(x + 1, y - j, R.oak[1]); }
    const cy = y - h - r * 0.5;
    clump(p, x - r * 0.45, cy + r * 0.25, r * 0.7, r * 0.6, [...R.leaf], rand); clump(p, x + r * 0.45, cy + r * 0.3, r * 0.7, r * 0.6, [...R.leaf], rand); clump(p, x, cy - r * 0.2, r * 0.8, r * 0.7, [...R.leaf], rand);
  };
  const palm = (p: Pix, x: number, y: number, h: number) => {
    shade(p, x, y, 8); let tx = x; const lean = rand() < 0.5 ? -1 : 1;
    for (let j = 0; j < h; j++) { if (j % 10 === 9) tx += lean; p.set(tx, y - j, j % 4 === 0 ? R.oak[1] : R.oak[2]); p.set(tx + 1, y - j, R.oak[1]); }
    const top = y - h;
    for (const [dx, dy] of [[-1, 0], [1, 0], [-1, -0.6], [1, -0.6], [-0.4, 0.4], [0.4, 0.4]]) for (let k = 1; k < 16; k++) { const fx = Math.round(tx + dx * k), fy = Math.round(top + dy * k * 0.5 + (k * k) / 22); p.set(fx, fy, k < 5 ? R.leaf[4] : R.leaf[3]); p.set(fx, fy + 1, R.leaf[2]); }
    p.set(tx, top + 1, R.oak[0]); p.set(tx + 2, top + 2, R.oak[0]);
  };
  const bush = (p: Pix, x: number, y: number, r: number) => { shade(p, x, y + 1, r); clump(p, x, y - r * 0.5, r, r * 0.65, [...R.leaf], rand); };
  // the house's foot: left corner (0,Y), front corner (X,Y), right corner (X,0), all at ground level
  const [lx, ly] = iso(0, Y, -D), [rx, ry] = iso(X, 0, -D);
  // behind: tall trees past the back corners
  tree(back, ...at(lx + 6, ly - 46), 30, 26); palm(back, ...at(rx - 10, ry - 52), 70);
  // beside, on the ground
  tree(front, ...at(lx - 26, ly + 4), 24, 22); bush(front, ...at(lx - 8, ly + 12), 8); palm(front, ...at(lx - 58, ly - 8), 56); bush(front, ...at(lx - 44, ly + 14), 6);
  tree(front, ...at(rx + 30, ry + 2), 28, 24); bush(front, ...at(rx + 10, ry + 10), 9); palm(front, ...at(rx + 66, ry - 10), 62); bush(front, ...at(rx + 52, ry + 14), 7);
  back.selout(); front.selout();
  return { back, front };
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
