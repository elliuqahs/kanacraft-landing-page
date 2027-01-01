import { Pix, rng, bayer } from '../pix';
import { R } from '../palette';
import { box } from './draw';
import { iso } from '../iso';

export const RX = 10, RY = 8, WH = 72, U = 16;
export const ROOM_M = 6;
export const ROOM_OX = RY * U + ROOM_M, ROOM_OY = WH + ROOM_M + 8;
export const ROOM_W = (RX + RY) * U + ROOM_M * 2, ROOM_H = (RX + RY) * U / 2 + WH + ROOM_M * 2 + 8;
/** window on the back-right wall (plane y = 0), in world units */
export const WIN = { x0: 64, x1: 124, z0: 24, z1: 60 };
export type Rug = { x0: number; y0: number; x1: number; y1: number }; // tiles, inclusive-exclusive

function hash(x: number, y: number) { let h = x * 374761393 + y * 668265263; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967296; }

/** floor texture: oak planks along x, staggered seams, large soft patches */
function floorAt(X: number, Y: number, rugs: Rug[]): number {
  for (const r of rugs) {
    const x0 = r.x0 * U + 2, x1 = r.x1 * U - 2, y0 = r.y0 * U + 2, y1 = r.y1 * U - 2;
    if (X >= x0 - 1 && X < x1 + 1 && Y >= y0 - 1 && Y < y1 + 1) {
      const edgeX = X < x0 || X >= x1, edgeY = Y < y0 || Y >= y1;
      if (edgeX || edgeY) { // fringe: every other unit, organic
        const k = edgeX ? Y : X; if ((k & 1) === 0 && hash(X, Y) > 0.15) return R.paper[2]; else break;
      }
      const bx = Math.min(X - x0, x1 - 1 - X), by = Math.min(Y - y0, y1 - 1 - Y), b = Math.min(bx, by);
      if (b < 2) return R.ink[1];
      if (b < 3) return R.honey[3];
      if (b < 5) return R.ink[2];
      // inner field with a diamond motif
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, dd = Math.abs(X - cx) / 1.6 + Math.abs(Y - cy);
      if (dd < 4) return R.red[3]; if (dd < 5) return R.paper[3];
      if (((X + Y) % 8 === 0) && b > 7) return R.ink[4];
      return R.ink[3];
    }
  }
  const row = Math.floor(Y / 4), seamOff = Math.floor(hash(row, 7) * 24), L = 24 + Math.floor(hash(row, 3) * 10);
  const inRow = Y % 4;
  if (inRow === 3) return R.wood[2];
  const u = (X + seamOff) % L; if (u === 0) return R.wood[2];
  const plank = Math.floor((X + seamOff) / L) + row * 31;
  const patch = hash(Math.floor(X / 40), Math.floor(Y / 28)) > 0.6;
  const v = hash(plank, 1);
  if (inRow === 0 && v > 0.35) return R.wood[5 - (patch ? 1 : 0)];
  return v > 0.72 ? R.wood[4] : patch ? R.wood[4] : R.wood[3];
}

/** the room shell: floor + two walls + fixtures. Window glass is left transparent for the view layer. */
export function bakeRoom(rugs: Rug[]): Pix {
  const p = new Pix(ROOM_W, ROOM_H), ox = ROOM_OX, oy = ROOM_OY;
  const X = RX * U, Y = RY * U;
  // floor (top face of a thin slab)
  box(p, ox, oy, X, Y, 4, { top: (u, v) => floorAt(Math.floor(u), Math.floor(v), rugs), left: R.oak[1], right: R.oak[0] }, 0, 0, -4);
  // back-right wall: plane y = 0 (we see its "left" face)
  const wallR = (u: number, v: number) => {
    const z = WH - v;
    if (z < 3) return R.oak[1];
    if (z < 4) return R.oak[3];
    if (z < 22) { const panel = Math.floor(u / 20); const pu = u % 20; if (pu < 1 || z < 5 || z > 20) return R.plaster[2]; void panel; return (pu < 2 || z > 19) ? R.plaster[4] : R.plaster[3]; }
    if (z < 23) return R.paper[1];
    if (z > WH - 3) return R.plaster[2];
    return (hash(Math.floor(u / 3), Math.floor(z / 5)) > 0.93) ? R.plaster[3] : R.plaster[4];
  };
  box(p, ox, oy, X, 3, WH, { top: R.plaster[1], left: wallR, right: R.plaster[1] }, 0, -3, 0);
  // back-left wall: plane x = 0 (we see its "right" face), a step darker
  const wallL = (u: number, v: number) => { const c = wallR(u + 7, v); return c === R.plaster[4] ? R.plaster[3] : c === R.plaster[3] ? R.plaster[2] : c; };
  box(p, ox, oy, 3, Y, WH, { top: R.plaster[1], left: R.plaster[1], right: wallL }, -3, 0, 0);
  // corner post
  box(p, ox, oy, 3, 3, WH, { top: R.oak[3], left: R.oak[2], right: R.oak[1] }, -3, -3, 0);

  const onR = (x: number, z: number, c: number) => { const [a, b] = iso(x, 0, z); p.set(ox + a, oy + Math.floor(b), c); };
  const onL = (y: number, z: number, c: number) => { const [a, b] = iso(0, y, z); p.set(ox + a, oy + Math.floor(b), c); };

  // window: frame, mullion, sill, glass hole
  for (let x = WIN.x0 - 3; x < WIN.x1 + 3; x++) for (let z = WIN.z0 - 3; z < WIN.z1 + 3; z++) {
    const inGlass = x >= WIN.x0 && x < WIN.x1 && z >= WIN.z0 && z < WIN.z1;
    const mull = Math.abs(x - (WIN.x0 + WIN.x1) / 2) < 1.5 || Math.abs(z - (WIN.z0 + WIN.z1) / 2 - 4) < 1;
    onR(x, z, inGlass && !mull ? 0 : z < WIN.z0 || x < WIN.x0 || x >= WIN.x1 || z >= WIN.z1 ? (z >= WIN.z1 || x < WIN.x0 ? R.paper[4] : R.paper[2]) : R.paper[3]);
  }
  for (let x = WIN.x0 - 6; x < WIN.x1 + 6; x++) { onR(x, WIN.z0 - 4, R.paper[1]); onR(x, WIN.z0 - 5, R.oak[2]); }
  // curtains
  for (const [c0, c1] of [[WIN.x0 - 12, WIN.x0 - 3], [WIN.x1 + 3, WIN.x1 + 12]]) for (let x = c0; x < c1; x++) for (let z = WIN.z0 - 6; z < WIN.z1 + 6; z++) {
    const fold = (x - c0) % 3; onR(x, z, fold === 0 ? R.ink[2] : fold === 1 ? R.ink[3] : R.ink[4]);
  }
  for (let x = WIN.x0 - 14; x < WIN.x1 + 14; x++) onR(x, WIN.z1 + 7, R.oak[2]);
  // cork board on the back-left wall, above the bed
  for (let y = 84; y < 124; y++) for (let z = 34; z < 60; z++) { const edge = y < 86 || y > 121 || z < 36 || z > 57; onL(y, z, edge ? R.oak[2] : hash(y, z) > 0.88 ? R.honey[1] : R.honey[2]); }
  const notes = [[89, 46, R.honey[5]], [99, 48, R.paper[4]], [109, 45, R.red[5]], [92, 38, R.mint[4]], [105, 37, R.honey[5]]] as const;
  for (const [ny, nz, c] of notes) { for (let y = 0; y < 7; y++) for (let z = 0; z < 8; z++) onL(ny + y, nz + z, c); onL(ny + 3, nz + 7, R.red[2]); for (let y = 1; y < 6; y++) onL(ny + y, nz + 4, R.paper[0]); }
  // door on the back-left wall
  const D = { y0: 20, y1: 44, z1: 44 };
  for (let y = D.y0 - 2; y < D.y1 + 2; y++) for (let z = 0; z < D.z1 + 2; z++) {
    const frame = y < D.y0 || y >= D.y1 || z >= D.z1; const py = y - D.y0, pz = z;
    const inset = (py > 2 && py < D.y1 - D.y0 - 3) && ((pz > 24 && pz < 40) || (pz > 5 && pz < 21));
    onL(y, z, frame ? R.oak[2] : inset ? R.wood[3] : R.wood[2]);
  }
  onL(D.y1 - 5, 20, R.honey[4]); onL(D.y1 - 5, 21, R.honey[5]);
  // KanaCraft poster on the back-left wall
  for (let y = 54; y < 74; y++) for (let z = 30; z < 58; z++) { const e = y < 55 || y > 72 || z < 31 || z > 56; onL(y, z, e ? R.paper[4] : R.ink[2]); }
  for (let y = 57; y < 70; y++) onL(y, 35, R.red[3]);
  // the back-left wall runs right→left on screen as y grows, so glyph column j sits at y = 69 − j
  const k = ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'];
  k.forEach((row, i) => [...row].forEach((ch, j) => { if (ch === '#') { onL(68 - j * 2, 52 - i * 2, R.paper[3]); onL(67 - j * 2, 52 - i * 2, R.paper[3]); onL(68 - j * 2, 51 - i * 2, R.paper[3]); onL(67 - j * 2, 51 - i * 2, R.paper[3]); } }));
  // string-light wire along the top of the back-right wall
  for (let x = 4; x < X - 2; x++) onR(x, WH - 6 - Math.round(Math.sin(x / 11) * 1.5 + 1.5), R.oak[1]);
  for (let x = 10, i = 0; x < X - 4; x += 14, i++) { const z = WH - 8 - Math.round(Math.sin(x / 11) * 1.5 + 1.5); onR(x, z, [R.honey[4], R.red[5], R.mint[4]][i % 3]); onR(x + 1, z, [R.honey[3], R.red[4], R.mint[3]][i % 3]); onR(x, z + 1, R.oak[1]); }
  p.cleanup();
  return p;
}
/** bulb positions (screen px in room space) */
export function bulbs(): [number, number][] {
  const out: [number, number][] = []; for (let x = 10; x < RX * U - 4; x += 14) { const z = WH - 8 - Math.round(Math.sin(x / 11) * 1.5 + 1.5); const [a, b] = iso(x, 0, z); out.push([ROOM_OX + a, ROOM_OY + Math.floor(b)]); } return out;
}

export type TimeKey = 'dawn' | 'noon' | 'dusk' | 'night';
/** view through the window, in screen space of the room. t = seconds for clouds/train */
export function bakeView(time: TimeKey, t: number, seed = 9): Pix {
  const p = new Pix(ROOM_W, ROOM_H), ox = ROOM_OX, oy = ROOM_OY, rand = rng(seed);
  const sky = time === 'night' ? [R.sky[0], R.sky[1], R.sky[2]] : time === 'dusk' ? [R.dusk[1], R.dusk[2], R.dusk[4]] : time === 'dawn' ? [R.dusk[3], R.dusk[4], R.sky[5]] : [R.sky[3], R.sky[4], R.sky[5]];
  const W = WIN.x1 - WIN.x0, Hh = WIN.z1 - WIN.z0;
  // skyline: 2 layers
  const far: number[] = [], near: number[] = [];
  for (let u = 0; u < W; u++) far[u] = Math.round(13 + 5 * Math.sin(u / 11) + 3 * Math.sin(u / 4.3 + 1) + Math.max(0, 9 - Math.abs(u - 40) * 0.6)); void rand;
  for (let u = 0; u < W; u++) near[u] = Math.round(6 + 2 * Math.sin(u / 7 + 2));
  const palms = [9, 27, 51];
  const lit = time === 'night' ? 0.55 : time === 'dusk' ? 0.3 : 0.05;
  const trainX = ((t * 18) % (W + 160)) - 80;
  for (let u = 0; u < W; u++) for (let z = 0; z < Hh; z++) {
    const zz = Hh - 1 - z; // 0 = top of window
    let c: number;
    const g = zz / Hh + (bayer(u, zz) - 0.5) * 0.18; c = g < 0.34 ? sky[0] : g < 0.7 ? sky[1] : sky[2];
    if (time === 'night' && hash(u, zz) > 0.985 && zz < 18) c = R.paper[3];
    if (time !== 'night') { const cx = ((u + t * 2) % (W + 30)) - 10; for (const [c0, cz, cw] of [[6, 7, 14], [38, 4, 10]]) { const d = (cx - c0 - cw / 2) / (cw / 2), e = (zz - cz) / 2.2; if (d * d + e * e < 1) c = e < 0 ? R.paper[4] : R.paper[3]; } }
    if (time === 'dusk' && Math.hypot(u - 14, zz - 24) < 5) c = R.dusk[4];
    if (z < (far[u] ?? 0)) c = time === 'night' ? R.city[1] : time === 'dusk' ? R.dusk[1] : z === far[u] - 1 ? R.city[4] : R.city[3];
    if (z < (near[u] ?? 0)) c = time === 'night' ? R.leaf[0] : time === 'dusk' ? R.leaf[1] : z % 2 ? R.leaf[4] : R.leaf[3];
    for (const px of palms) { const top = near[px] + 12; if (u === px && z >= near[px] && z < top) c = time === 'night' ? R.city[0] : R.oak[1]; const dx = u - px, dz = top - z; if (Math.abs(dx) <= 5 && dz >= -1 && dz <= Math.floor(dx * dx / 8) + 1 && dz >= Math.floor(dx * dx / 8) - 1) c = time === 'night' ? R.leaf[0] : R.leaf[2]; }
    if (hash(u, 3) < lit * 0.05 && z === near[u] && time !== 'noon') c = R.glow[0];
    if (z === 3) c = time === 'night' ? R.city[2] : R.metal[3];
    if (z >= 4 && z < 7 && u >= trainX && u < trainX + 52 && (u - trainX) % 13 !== 12) c = z === 5 ? (time === 'night' ? R.glow[0] : R.ink[4]) : R.paper[time === 'night' ? 2 : 4];
    const [a, b] = iso(WIN.x0 + u, 0, WIN.z0 + z); p.set(ox + a, oy + Math.floor(b), c);
  }
  return p;
}
