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
  // distant towers, drawn as isometric boxes (left face, right face, roof) so they face the same way as our block
  const p = new Pix(W, H), rand = rng(layer ? 77 : 31), night = t === 'night', dusk = t === 'dusk', lit = night ? 0.4 : dusk ? 0.2 : 0.03;
  const L = night ? R.city[1] : dusk ? R.dusk[1] : R.city[3], Rt = night ? R.city[0] : dusk ? R.dusk[0] : R.city[2], roof = night ? R.city[2] : dusk ? R.dusk[2] : R.city[4], win = night ? R.metal[1] : dusk ? R.dusk[0] : R.city[2];
  let x = -20;
  while (x < W + 20) {
    const a = 10 + Math.floor(rand() * 16), b = 8 + Math.floor(rand() * 14), bh = 40 + Math.floor(rand() * 110) + H - 170, top = H - bh, seed = Math.floor(rand() * 1e6);
    for (let i = 0; i <= a + b; i++) {
      const faceTop = i <= a ? top + i * 0.5 : top + a * 0.5 - (i - a) * 0.5, roofTop = i <= b ? top - i * 0.5 : top - b * 0.5 + (i - b) * 0.5;
      const px = ((x + i) % W + W) % W;
      for (let y = Math.ceil(roofTop); y < H; y++) {
        let c: number;
        if (y < faceTop) c = roof;
        else {
          const left = i <= a, fy = y - Math.ceil(faceTop), col = left ? i : i - a;
          c = left ? L : Rt;
          if (fy > 3 && col > 1 && col < (left ? a : b) - 1 && col % 3 < 2 && fy % 5 < 2) { const k = hash(seed + col + (left ? 0 : 99), Math.floor(fy / 5)); c = k < lit ? (k < lit * 0.5 ? R.glow[0] : R.honey[3]) : win; }
        }
        p.set(px, y, c);
      }
    }
    if (rand() < 0.35) { const mx = ((x + b) % W + W) % W, mt = Math.ceil(top - b * 0.5); for (let j = 1; j <= 10; j++) p.set(mx, mt - j, roof); p.set(mx, mt - 11, R.red[3]); }
    x += a + b - 4 + Math.floor(rand() * 6);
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

/** The blocks around ours, in the same isometric view: towers on a street grid, each with two lit faces and a roof.
 *  World (room) screen space, widened by CITY_PX / CITY_PY. Blocks in front of ours are left out so they never cover the room. */
export const CITY_PX = 760, CITY_PY = 620;
export function bakeIsoCity(t: TimeKey, seed = 21): { body: Pix; glow: Pix } {
  const W = ROOM_W + CITY_PX * 2, H = ROOM_H + FACADE_D + CITY_PY + 260, p = new Pix(W, H), g = new Pix(W, H), rand = rng(seed);
  const ox = ROOM_OX + CITY_PX, oy = ROOM_OY + CITY_PY, day = t === 'noon' || t === 'dawn', lit = litShare(t) * 0.55, G = -FACADE_D - 300;
  const S = (x: number, y: number, z: number): [number, number] => [ox + x - y, oy + (x + y) / 2 - z];
  const warm = (x: number, y: number, c: number) => { if (!day) g.set(x, y, R.glow[0]); return c; };
  /** face texture. u = units along the face, z = height, top = roof height. Floors share our block's module (WH, from z = -4)
   *  so floor lines line up across the whole street. kind 0 apartment (same as ours), 1 office glass, 2 older block. */
  const tex = (u: number, z: number, top: number, side: 0 | 1, len: number, kind: number, id: number, sx: number, sy: number) => {
    const lite = side ? R.plaster[2] : R.plaster[3], wall = side ? R.plaster[1] : R.plaster[2];
    if (top - z < 4) return top - z < 1 ? R.plaster[4] : lite; // parapet
    if (u < 1) return R.plaster[4]; // lit corner edge
    const dz = ((-z - 4) % WH + WH) % WH, fl = Math.floor((-z - 4) / WH), bay = 32, n = Math.max(1, Math.round(len / bay)), cell = len / n, k = Math.floor(u / cell), bu = u - k * cell;
    const on = hash(id * 31 + k + side * 7, fl) < lit;
    const glass = day ? (side ? R.city[1] : R.city[2]) : (side ? R.ink[0] : R.city[0]);
    const lamp = () => (day ? glass : warm(sx, sy, dz > 36 ? R.honey[3] : R.glow[0]));
    if (kind === 1) { // office curtain wall: spandrel band per half floor, 16-unit panels
      const hz = dz % 36;
      if (hz < 4) return side ? R.metal[2] : R.metal[3];
      if (Math.floor(u) % 16 === 0) return R.metal[side ? 1 : 2];
      if (on) return lamp();
      return day && (u + z) % 48 < 4 ? R.sky[4] : glass;
    }
    if (kind === 2) { // older block: punched windows in each bay, AC under some
      if (dz < 4) return wall;
      if (bu >= 7 && bu < cell - 7 && dz >= 18 && dz < 46) { const a2 = bu - 7, b2 = dz - 18; if (a2 < 1 || b2 < 1 || a2 >= cell - 15 || b2 >= 27) return R.oak[0]; return on ? lamp() : glass; }
      if (hash(id + k, fl + side) < 0.35 && bu >= 10 && bu < 22 && dz >= 50 && dz < 58) return dz === 50 ? R.metal[2] : R.paper[2];
      return lite;
    }
    // apartment, as ours
    if (dz < 5) return dz === 4 ? R.plaster[1] : (side ? R.plaster[3] : R.plaster[4]);
    if (bu < 3) return wall;
    if (dz >= 48 && dz < 62) return dz === 48 ? R.metal[3] : (Math.floor(bu) - 3) % 5 === 0 ? R.metal[2] : bayer(sx, sy) < 0.5 ? (on && !day ? R.honey[2] : day ? R.city[3] : R.metal[1]) : glass;
    if (dz >= 62) return wall;
    if (Math.abs(bu - cell / 2) < 1) return R.metal[2];
    if (on) return lamp();
    return day && (u + z) % 52 < 3 ? R.sky[4] : glass;
  };
  const tower = (x0: number, y0: number, x1: number, y1: number, h: number, kind: number, id: number) => {
    const top = G + h;
    // left-front face (y = y1) and right-front face (x = x1)
    p.poly([S(x0, y1, top), S(x1, y1, top), S(x1, y1, G), S(x0, y1, G)], (sx, sy) => { const u = sx - ox + y1, z = (u + y1) / 2 - (sy - oy); return tex(u - x0, Math.floor(z), top, 0, x1 - x0, kind, id, sx, sy); });
    p.poly([S(x1, y0, top), S(x1, y1, top), S(x1, y1, G), S(x1, y0, G)], (sx, sy) => { const v = x1 - (sx - ox), z = (x1 + v) / 2 - (sy - oy); return tex(y1 - v, Math.floor(z), top, 1, y1 - y0, kind, id, sx, sy); });
    // roof with a parapet line and some rooftop kit
    p.poly([S(x0, y0, top), S(x1, y0, top), S(x1, y1, top), S(x0, y1, top)], (sx, sy) => { const a = sx - ox, b = sy - oy + top, u = b + a / 2, v = b - a / 2; return (u > x1 - 5 || v > y1 - 5 || u < x0 + 4 || v < y0 + 4) ? R.plaster[3] : (Math.floor(u - x0) % 16 === 0 || Math.floor(v - y0) % 16 === 0) ? R.metal[3] : R.metal[4]; });
    const box = (u: number, v: number, w: number, dd: number, hh: number, c: [number, number, number]) => {
      p.poly([S(u, v, top + hh), S(u + w, v, top + hh), S(u + w, v + dd, top + hh), S(u, v + dd, top + hh)], c[0]);
      p.poly([S(u, v + dd, top + hh), S(u + w, v + dd, top + hh), S(u + w, v + dd, top), S(u, v + dd, top)], c[1]);
      p.poly([S(u + w, v, top + hh), S(u + w, v + dd, top + hh), S(u + w, v + dd, top), S(u + w, v, top)], c[2]);
    };
    const r = rand();
    if (r < 0.5) box(x0 + 16, y0 + 16, 24, 24, 14, [R.ink[4], R.ink[3], R.ink[2]]); // water tank
    if (r > 0.3) box(x1 - 40, y0 + 20, 18, 14, 8, [R.paper[3], R.paper[1], R.paper[2]]); // AC / lift room
    if (r > 0.75) { const [ax, ay] = S((x0 + x1) / 2, (y0 + y1) / 2, top); for (let j = 0; j < 30; j++) p.set(Math.round(ax), Math.round(ay - j), R.metal[2]); p.set(Math.round(ax), Math.round(ay - 30), R.red[3]); if (!day) g.set(Math.round(ax), Math.round(ay - 30), R.red[3]); }
  };
  const P = 240, cells: [number, number][] = [];
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if (!(i === 0 && j === 0) && (i + j >= -4) && (i + j < 0 || Math.abs(i - j) >= 2 + i + j)) cells.push([i, j]);
  cells.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
  let id = 0;
  for (const [i, j] of cells) {
    const w = 128 + 16 * Math.floor(rand() * 3), d = 112 + 16 * Math.floor(rand() * 2), x0 = i * P + (160 - w) / 2, y0 = j * P + (128 - d) / 2;
    const sum = i + j, below = sum < 0 ? Math.ceil(-sum * 120 / WH) + 1 + Math.floor(rand() * 2) : 1 + Math.floor(rand() * 3); // floors below our floor: further back = lower
    const top = -4 - below * WH + 2, h = top - G, kind = Math.floor(rand() * 3);
    tower(x0, y0, x0 + w, y0 + d, h, kind, id++);
  }
  const X = RX * U, Y = RY * U;
  g.poly([S(0, Y, WH), S(0, 0, WH), S(X, 0, WH), S(X, 0, -FACADE_D), S(X, Y, -FACADE_D), S(0, Y, -FACADE_D)], 0);
  return { body: p, glow: g };
}
