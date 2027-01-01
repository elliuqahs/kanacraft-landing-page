import { Pix, rng, bayer } from '../pix';
import { R } from '../palette';
import { iso } from '../iso';
import { clump } from './draw';
import { ROOM_OX, ROOM_OY, ROOM_W, ROOM_H, RX, RY, U, type TimeKey } from './room';

/** Around the room: sky, grass, trees beside the house, and the kos house below our floor. */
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
export const groundHex = (t: TimeKey) => (t === 'night' ? '#1F4F48' : t === 'dusk' ? '#2F7A52' : '#4E9E5C');
export const TREE_PAD = 150;
/** Trees around the house (pixel-art rules: 4–6 tone ramps lit from the top-left, dithered tone edges, selective outline).
 *  back: forest behind the house, front: beside it at the foot. Room screen space widened by TREE_PAD. */
export function bakeTrees(seed = 5): { back: Pix; front: Pix } {
  const W = ROOM_W + TREE_PAD * 2, H = ROOM_H + FACADE_D + 30, rand = rng(seed);
  const back = new Pix(W, H), front = new Pix(W, H), X = RX * U, Y = RY * U, D = FACADE_D;
  const at = (sx: number, sy: number): [number, number] => [Math.round(ROOM_OX + TREE_PAD + sx), Math.round(ROOM_OY + sy)];
  const shade = (p: Pix, x: number, y: number, rx: number) => { for (let j = -3; j <= 3; j++) for (let i = -rx; i <= rx; i++) if ((i * i) / (rx * rx) + (j * j) / 9 <= 1 && bayer(x + i, y + j) < 0.55 && !p.get(x + i, y + j)) p.set(x + i, y + j, R.leaf[1]); };
  /** conifer: stacked jagged tiers, light side left, each tier's skirt in shadow of the one above */
  const pine = (p: Pix, x: number, y: number, h: number) => {
    shade(p, x, y, Math.round(h * 0.22));
    for (let j = 0; j < 6; j++) { p.set(x - 1, y - j, R.oak[1]); p.set(x, y - j, R.oak[2]); }
    const tiers = 4 + Math.floor(h / 30), top = y - h, base = y - 5;
    for (let t = 0; t < tiers; t++) {
      const ty0 = top + Math.round((base - top) * (t / tiers) * 0.85), ty1 = top + Math.round((base - top) * ((t + 1) / tiers)) + 2, hw = 3 + (h * 0.3) * ((t + 1) / tiers);
      for (let yy = ty0; yy <= ty1; yy++) {
        const k = (yy - ty0) / Math.max(1, ty1 - ty0), half = Math.round(hw * (0.25 + 0.75 * k));
        for (let xx = -half; xx <= half; xx++) {
          if (yy === ty1 && (xx + t * 3 + 40) % 4 === 0) continue; // jagged skirt
          const u = xx / Math.max(1, half), b = bayer(x + xx, yy);
          let c = u < -0.45 ? R.leaf[3] : u < 0.05 ? R.leaf[2] : u < 0.55 ? R.leaf[1] : R.leaf[0];
          if (Math.abs(u + 0.45) < 0.12 && b < 0.5) c = R.leaf[2]; if (Math.abs(u - 0.55) < 0.12 && b < 0.5) c = R.leaf[1]; if (u < -0.6 && (yy + xx) % 5 === 0) c = R.leaf[4];
          if (k > 0.82) c = u < -0.2 ? R.leaf[1] : R.leaf[0];
          if (t === 0 && yy < ty0 + 2 && xx <= 0) c = R.leaf[4];
          p.set(x + xx, yy, c);
        }
      }
    }
  };
  /** cherry: dark branching trunk, blossom clumps, a few petals on the ground */
  const sakura = (p: Pix, x: number, y: number, r: number) => {
    shade(p, x, y, r - 4);
    for (let j = 0; j < r * 0.9; j++) { p.set(x - 1, y - j, R.oak[0]); p.set(x, y - j, R.oak[1]); p.set(x + 1, y - j, j % 5 ? R.oak[1] : R.oak[2]); }
    const cy = y - r * 0.9 - r * 0.45;
    for (const [bx, by] of [[-0.5, 0.3], [0.5, 0.35]]) for (let k = 0; k < r * 0.5; k++) p.set(Math.round(x + bx * k), Math.round(y - r * 0.9 + by * k - k * 0.6), R.oak[0]);
    const ramp = [...R.blossom];
    clump(p, x - r * 0.55, cy + r * 0.3, r * 0.65, r * 0.5, ramp, rand); clump(p, x + r * 0.55, cy + r * 0.35, r * 0.65, r * 0.5, ramp, rand); clump(p, x, cy - r * 0.15, r * 0.85, r * 0.6, ramp, rand);
    for (let i = 0; i < 9; i++) p.set(Math.round(x + (rand() - 0.5) * r * 2.4), Math.round(y + (rand() - 0.3) * 6), R.blossom[4]);
  };
  const bush = (p: Pix, x: number, y: number, r: number, ramp: number[] = [...R.leaf]) => { shade(p, x, y + 1, r); clump(p, x, y - r * 0.5, r, r * 0.65, ramp, rand); };
  /** stone lantern (toro) */
  const lantern = (p: Pix, x: number, y: number) => {
    shade(p, x, y, 6); const st = [R.metal[5], R.metal[4], R.metal[3]];
    p.rect(x - 4, y - 2, 9, 2, st[1]); p.rect(x - 1, y - 10, 3, 8, st[1]); p.set(x - 1, y - 10, st[0]);
    p.rect(x - 3, y - 12, 7, 2, st[1]); p.rect(x - 2, y - 18, 5, 6, st[2]); p.rect(x - 1, y - 17, 3, 3, R.glow[0]);
    p.rect(x - 5, y - 20, 11, 2, st[1]); p.rect(x - 3, y - 22, 7, 2, st[0]); p.set(x, y - 23, st[1]);
  };
  const [lx, ly] = iso(0, Y, -D), [rx, ry] = iso(X, 0, -D), [bx0, by0] = iso(0, 0, -D);
  // forest behind the house: rows of pines, tallest at the back
  const rows: [number, number, number][] = []; for (let i = 0; i < 40; i++) rows.push([lx - 150 + rand() * (rx - lx + 300), by0 - 70 + rand() * 50, 44 + Math.floor(rand() * 46)]);
  rows.sort((a, b) => a[1] - b[1]).forEach(([sx, sy, h]) => pine(back, ...at(sx, sy), h));
  sakura(back, ...at(lx + 20, ly - 44), 24);
  // beside the house
  sakura(front, ...at(lx - 34, ly + 4), 26); bush(front, ...at(lx - 8, ly + 12), 8); pine(front, ...at(lx - 86, ly - 4), 64); bush(front, ...at(lx - 58, ly + 16), 7, [...R.blossom]); lantern(front, ...at(lx - 16, ly + 26));
  pine(front, ...at(rx + 28, ry + 4), 70); bush(front, ...at(rx + 10, ry + 12), 9); sakura(front, ...at(rx + 76, ry - 4), 24); pine(front, ...at(rx + 118, ry - 16), 56); lantern(front, ...at(rx + 50, ry + 22));
  void bx0; back.selout(); front.selout();
  return { back, front };
}
export const FACADE_D = 12;
/** what is under our floor: a low stone plinth, then grass */
export function bakeFacade(t: TimeKey): Pix {
  const p = new Pix(ROOM_W, ROOM_H + FACADE_D), X = RX * U, Y = RY * U;
  const faceColor = (u: number, z: number, side: 0 | 1) => {
    const d = -z - 4;
    if (d < 2) return side ? R.wood[0] : R.wood[1];
    if (d < 8) return ((u + (d > 4 ? 6 : 0)) % 12 === 0 || d === 5) ? R.metal[3] : side ? R.metal[4] : R.metal[5];
    return hash(u, d) < 0.45 ? R.leaf[4] : R.leaf[3];
  };
  void t;
  const ox = ROOM_OX, oy = ROOM_OY;
  for (let z = -5; z >= -FACADE_D; z--) {
    for (let u = 0; u <= X; u++) { const [a, b] = iso(u, Y, z); p.set(ox + a, oy + Math.floor(b), faceColor(u, z, 0)); }
    for (let v = 0; v <= Y; v++) { const [a, b] = iso(X, v, z); p.set(ox + a, oy + Math.floor(b), faceColor(Y - v, z, 1)); }
  }
  return p;
}

/** 64×64 grass tile: dithered tufts and a few tiny flowers */
export function bakeGrass(): Pix {
  const p = new Pix(64, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const h = hash(x, y); p.set(x, y, h < 0.05 ? R.leaf[4] : bayer(x, y) < 0.12 ? R.leaf[2] : R.leaf[3]); }
  for (let i = 0; i < 26; i++) { const x = Math.floor(hash(i, 7) * 62) + 1, y = Math.floor(hash(7, i) * 60) + 3; p.set(x, y, R.leaf[4]); p.set(x - 1, y + 1, R.leaf[4]); p.set(x + 1, y + 1, R.leaf[4]); p.set(x, y + 1, R.leaf[2]); }
  for (let i = 0; i < 6; i++) { const x = Math.floor(hash(i, 3) * 60) + 2, y = Math.floor(hash(3, i) * 60) + 2; p.set(x, y, i % 2 ? R.blossom[4] : R.paper[4]); }
  return p;
}
/** soft pixel cloud */
export function bakeCloud(w: number, seed: number): Pix {
  const h = Math.round(w * 0.36), p = new Pix(w, h), rand = rng(seed), blobs: [number, number, number][] = [];
  for (let i = 0; i < 5; i++) blobs.push([w * (0.18 + 0.16 * i), h * (0.55 - rand() * 0.2), h * (0.35 + rand() * 0.22)]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let inside = false, top = 1; for (const [cx, cy, r] of blobs) { const d = Math.hypot(x - cx, (y - cy) * 1.2) / r; if (d < 1) { inside = true; top = Math.min(top, (y - (cy - r)) / (r * 2)); } } if (inside && y < h - 1) p.set(x, y, top < 0.35 ? R.paper[4] : bayer(x, y) < 0.5 && top > 0.55 ? R.sky[4] : R.paper[3]); }
  for (let x = 0; x < w; x++) for (let y = h - 1; y >= 0; y--) if (p.get(x, y)) { p.set(x, y, R.sky[4]); break; }
  return p;
}
