import { Pix, rng, bayer } from '../pix';
import { R } from '../palette';
import { iso } from '../iso';
import { clump } from './draw';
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

export const FACADE_D = WH * 2 + 20;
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

/** The town around ours, in the same isometric view: a street grid on the ground, a few normal-sized buildings behind and
 *  beside our block, trees and street lamps along the pavements. The blocks in front are kept open (a park) so nothing
 *  ever covers the room and the cars on the two front roads. World (room) screen space, widened by CITY_PX / CITY_PY. */
export const CITY_PX = 760, CITY_PY = 620, BLOCK = 240, LOT = 192, GROUND = -FACADE_D - 4;
export function bakeTown(t: TimeKey, seed = 21): { body: Pix; glow: Pix; lamps: [number, number][] } {
  const W = ROOM_W + CITY_PX * 2, H = ROOM_H + FACADE_D + CITY_PY + 420, p = new Pix(W, H), g = new Pix(W, H), rand = rng(seed);
  const ox = ROOM_OX + CITY_PX, oy = ROOM_OY + CITY_PY, day = t === 'noon' || t === 'dawn', lit = litShare(t) * 0.6, G = GROUND;
  const S = (x: number, y: number, z: number): [number, number] => [ox + x - y, oy + (x + y) / 2 - z];
  const mod = (a: number, m: number) => ((a % m) + m) % m;
  // ground: lots, pavements, roads with a dashed centre line
  for (let sy = 0; sy < H; sy++) for (let sx = 0; sx < W; sx++) {
    const a = sx - ox, b = sy - oy + G, x = b + a / 2, y = b - a / 2, mx = mod(x, BLOCK), my = mod(y, BLOCK);
    const inX = mx >= LOT, inY = my >= LOT, bi = Math.floor(x / BLOCK), bj = Math.floor(y / BLOCK);
    let c: number;
    if (inX || inY) {
      const rx = inX ? mx - LOT : 99, ry = inY ? my - LOT : 99, road = (r: number) => r >= 8 && r < 40;
      if ((inX && road(rx)) || (inY && road(ry))) {
        c = bayer(sx, sy) < 0.08 ? R.metal[3] : R.metal[2];
        if (inX && !inY && rx >= 23 && rx < 25 && mod(y, 32) < 14) c = R.paper[2];
        if (inY && !inX && ry >= 23 && ry < 25 && mod(x, 32) < 14) c = R.paper[2];
      } else c = (mod(x, 8) < 0.6 || mod(y, 8) < 0.6) ? R.plaster[1] : R.plaster[2];
    } else {
      const park = bi >= 1 || bj >= 1, edge = mx < 6 || my < 6 || mx > LOT - 6 || my > LOT - 6;
      c = edge ? R.plaster[3] : park ? (bayer(sx, sy) < 0.14 ? R.leaf[4] : R.leaf[3]) : (mod(x, 16) < 0.6 || mod(y, 16) < 0.6) ? R.plaster[2] : R.plaster[3];
    }
    p.set(sx, sy, c);
  }
  const warm = (x: number, y: number, c: number) => { if (!day) g.set(x, y, R.glow[0]); return c; };
  const things: { d: number; draw: () => void }[] = [], lamps: [number, number][] = [];
  // buildings: apartment (as ours), shop with an awning, small office
  const building = (x0: number, y0: number, w: number, dd: number, floors: number, kind: number, id: number) => {
    const x1 = x0 + w, y1 = y0 + dd, top = G + floors * WH + 6, awn = [R.red[3], R.honey[3], R.mint[2], R.ink[3]][id % 4];
    const face = (u: number, z: number, side: 0 | 1, len: number, sx: number, sy: number) => {
      const lite = side ? R.plaster[2] : R.plaster[3], wall = side ? R.plaster[1] : R.plaster[2];
      if (top - z < 5) return top - z < 1.5 ? R.plaster[4] : lite;
      if (u < 1) return R.plaster[4];
      const dz = z - G, fl = Math.floor(dz / WH), fz = WH - 1 - mod(dz, WH), bay = 32, n = Math.max(1, Math.round(len / bay)), cell = len / n, k = Math.floor(u / cell), bu = u - k * cell;
      const on = hash(id * 31 + k + side * 7, fl) < lit, glass = day ? (side ? R.city[1] : R.city[2]) : (side ? R.ink[0] : R.city[0]);
      const lamp = () => (day ? glass : warm(sx, sy, fz > 36 ? R.honey[3] : R.glow[0]));
      if (fz < 4) return fz === 3 ? R.plaster[1] : (side ? R.plaster[3] : R.plaster[4]); // slab
      if (kind === 1 && fl === 0) { // shop front: awning stripes, big window, door
        if (fz < 14) return Math.floor(u / 6) % 2 ? awn : R.paper[3];
        if (bu < 3) return wall;
        if (fz > 64) return R.metal[3];
        return day ? ((u + z) % 40 < 3 ? R.sky[4] : glass) : warm(sx, sy, R.honey[3]);
      }
      if (bu < 3) return wall;
      if (kind === 2) { if (mod(u, 16) < 1) return R.metal[2]; return on ? lamp() : day && (u + z) % 48 < 4 ? R.sky[4] : glass; }
      if (bu >= 6 && bu < cell - 4 && fz >= 14 && fz < 50) { if (Math.abs(bu - cell / 2) < 1 || fz === 14) return R.metal[2]; return on ? lamp() : day && (bu + fz) % 24 < 2 ? R.sky[4] : glass; }
      if (fz >= 50 && fz < 56 && bu >= 6 && bu < cell - 4) return R.metal[3]; // sill
      return lite;
    };
    things.push({ d: x1 + y1, draw: () => {
      p.poly([S(x0, y1, top), S(x1, y1, top), S(x1, y1, G), S(x0, y1, G)], (sx, sy) => { const u = sx - ox + y1, z = (u + y1) / 2 - (sy - oy); return face(u - x0, z, 0, w, sx, sy); });
      p.poly([S(x1, y0, top), S(x1, y1, top), S(x1, y1, G), S(x1, y0, G)], (sx, sy) => { const v = x1 - (sx - ox), z = (x1 + v) / 2 - (sy - oy); return face(y1 - v, z, 1, dd, sx, sy); });
      p.poly([S(x0, y0, top), S(x1, y0, top), S(x1, y1, top), S(x0, y1, top)], (sx, sy) => { const a = sx - ox, b = sy - oy + top, u = b + a / 2, v = b - a / 2; return (u > x1 - 5 || v > y1 - 5 || u < x0 + 4 || v < y0 + 4) ? R.plaster[3] : (mod(u - x0, 16) < 1 || mod(v - y0, 16) < 1) ? R.metal[3] : R.metal[4]; });
      if (floors > 1 && id % 3 === 0) { const bx = x0 + 16, by = y0 + 16, h = 14; p.poly([S(bx, by, top + h), S(bx + 24, by, top + h), S(bx + 24, by + 20, top + h), S(bx, by + 20, top + h)], R.ink[4]); p.poly([S(bx, by + 20, top + h), S(bx + 24, by + 20, top + h), S(bx + 24, by + 20, top), S(bx, by + 20, top)], R.ink[3]); p.poly([S(bx + 24, by, top + h), S(bx + 24, by + 20, top + h), S(bx + 24, by + 20, top), S(bx + 24, by, top)], R.ink[2]); }
    } });
  };
  const tree = (x: number, y: number) => things.push({ d: x + y, draw: () => { const [tx, ty] = S(x, y, G).map(Math.round); for (let j = 0; j < 10; j++) { p.set(tx, ty - j, R.oak[1]); p.set(tx + 1, ty - j, R.oak[2]); } clump(p, tx, ty - 16, 9, 8, [...R.leaf], rand); } });
  const streetLamp = (x: number, y: number) => things.push({ d: x + y, draw: () => { const [lx, ly] = S(x, y, G).map(Math.round); for (let j = 0; j < 26; j++) p.set(lx, ly - j, R.metal[2]); p.rect(lx - 2, ly - 28, 5, 2, R.metal[3]); p.rect(lx - 1, ly - 26, 3, 1, R.glow[0]); if (!day) g.rect(lx - 1, ly - 26, 3, 1, R.glow[0]); lamps.push([lx - CITY_PX, ly - CITY_PY]); } });
  let id = 0;
  for (let i = -3; i <= 2; i++) for (let j = -3; j <= 2; j++) {
    const bx = i * BLOCK, by = j * BLOCK;
    if (i === 0 && j === 0) { for (const k of [24, 96, 168]) tree(LOT + 4, k); for (const k of [24, 96, 168]) tree(k, LOT + 4); continue; }
    if (i >= 1 || j >= 1) { for (let n = 0; n < 4; n++) tree(bx + 24 + rand() * 140, by + 24 + rand() * 140); continue; } // park in front
    const two = rand() < 0.5, fl = 1 + Math.floor(rand() * 3);
    if (two) { building(bx + 12, by + 12, 80, 160, fl, Math.floor(rand() * 3), id++); building(bx + 104, by + 12, 80, 112 + 16 * Math.floor(rand() * 3), 1 + Math.floor(rand() * 3), Math.floor(rand() * 3), id++); }
    else building(bx + 16, by + 16, 160, 144, fl + 1, Math.floor(rand() * 3), id++);
    tree(bx + LOT + 4, by + 40); tree(bx + 40, by + LOT + 4);
  }
  for (let k = -3; k <= 3; k++) { streetLamp(LOT + 4, k * BLOCK + 130); streetLamp(k * BLOCK + 130, LOT + 4); }
  things.sort((a, b) => a.d - b.d).forEach((t2) => t2.draw());
  p.selout();
  const X = RX * U, Y = RY * U;
  g.poly([S(0, Y, WH), S(0, 0, WH), S(X, 0, WH), S(X, 0, -FACADE_D), S(X, Y, -FACADE_D), S(0, Y, -FACADE_D)], 0);
  return { body: p, glow: g, lamps };
}
/** a small car in the isometric view, along the x axis (ax 0) or the y axis (ax 1). Anchor = ground centre. */
export function bakeCar(ax: 0 | 1, color: number[]): { pix: Pix; cx: number; cy: number } {
  const p = new Pix(40, 30), cx = 20, cy = 22, L = 26, Wd = 12;
  const box = (x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, top: number, l: number, r: number) => {
    const [X0, Y0, X1, Y1] = ax ? [y0, x0, y1, x1] : [x0, y0, x1, y1];
    const T = (x: number, y: number, z: number): [number, number] => { const [a, b] = iso(x, y, z); return [cx + a, cy + b]; };
    p.poly([T(X0, Y1, z1), T(X1, Y1, z1), T(X1, Y1, z0), T(X0, Y1, z0)], l); p.poly([T(X1, Y0, z1), T(X1, Y1, z1), T(X1, Y1, z0), T(X1, Y0, z0)], r); p.poly([T(X0, Y0, z1), T(X1, Y0, z1), T(X1, Y1, z1), T(X0, Y1, z1)], top);
  };
  box(-L / 2, -Wd / 2, L / 2, Wd / 2, 2, 8, color[3], color[2], color[1]);
  box(-L / 4, -Wd / 2 + 1, L / 4, Wd / 2 - 1, 8, 13, R.city[3], R.city[2], R.city[1]);
  p.selout();
  return { pix: p, cx, cy };
}
