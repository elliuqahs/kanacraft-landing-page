import { Pix, rng } from '../pix';
import { R } from '../palette';
import { box, rf, clump } from './draw';

/** A baked sprite: frames + anchor (screen px of the footprint's back corner) + footprint in tiles */
export type Baked = { frames: Pix[]; ax: number; ay: number; fw: number; fd: number; h?: number };
const U = 16;
/** pix sized for an iso footprint fw×fd tiles and height z px, with margin for shadow/outline */
function canvasFor(fw: number, fd: number, z: number, m = 3) {
  const X = fw * U, Y = fd * U, w = X + Y + m * 2, h = (X + Y) / 2 + z + m * 2;
  return { p: new Pix(w, h), ox: Y + m, oy: z + m };
}
function finish(p: Pix, shadow = true) { p.cleanup(); if (shadow) p.shadow(2, 1, R.metal[1]); p.selout(); return p; }

// ---------- furniture ----------
export function desk(): Baked {
  const { p, ox, oy } = canvasFor(2, 1, 40);
  const W = R.wood;
  box(p, ox, oy, 14, 14, 17, rf(W, 3, 3, 2), 17, 1, 0); // drawer block (right)
  for (const [x, y] of [[1, 1], [1, 13]]) box(p, ox, oy, 2, 2, 17, rf(W, 3, 2, 1), x, y, 0); // legs (left)
  box(p, ox, oy, 32, 16, 3, rf(W, 5, 4, 2), 0, 0, 17); // desktop
  // drawer seams + handles on the block's front (left face, y = 15)
  for (const z of [6, 12]) for (let x = 18; x < 30; x++) { const y = 15; p.set(ox + x - y, oy + Math.floor((x + y) / 2) - z, W[2]); }
  for (const z of [3, 9]) { const x = 23, y = 15; p.set(ox + x - y, oy + Math.floor((x + y) / 2) - z, R.honey[4]); p.set(ox + x + 1 - y, oy + Math.floor((x + 1 + y) / 2) - z, R.honey[3]); }
  for (const mx of [4, 17]) { box(p, ox, oy, 2, 2, 4, rf(R.metal, 3, 2, 1), mx + 5, 5, 20); box(p, ox, oy, 12, 2, 10, { top: R.metal[3], left: R.metal[1], right: R.metal[2] }, mx, 3, 24); }
  box(p, ox, oy, 11, 4, 1, rf(R.metal, 5, 4, 2), 6, 10, 20); // keyboard
  box(p, ox, oy, 3, 3, 4, rf(R.paper, 4, 3, 1), 26, 10, 20); // mug
  return { frames: [finish(p)], ax: ox, ay: oy, fw: 2, fd: 1, h: 40 };
}
/** monitor glow screens drawn per frame (code scroll), as separate tiny frames */
export function screens(): Baked {
  const frames: Pix[] = [];
  const cols = [R.mint[3], R.ink[5], R.honey[4], R.red[5], R.mint[4], R.paper[3]];
  for (let f = 0; f < 6; f++) {
    const { p, ox, oy } = canvasFor(2, 1, 40, 0);
    for (const mx of [4, 17]) {
      // screen face = left face of monitor box (y = 5), inset
      for (let row = 0; row < 4; row++) {
        const ln = (row + f) % 6, len = [7, 4, 9, 3, 8, 5][ln];
        for (let u = 1; u < 1 + len && u < 11; u++) { const x = mx + u, y = 5, z = 24 + 8 - row * 2; p.set(ox + x - y, oy + Math.floor((x + y) / 2) - z, cols[ln]); }
      }
    }
    frames.push(p);
  }
  const s = canvasFor(2, 1, 40, 0); return { frames, ax: s.ox, ay: s.oy, fw: 2, fd: 1 };
}
export function chair(v = 0): Baked {
  const C = [R.ink, R.red, R.leaf][v % 3];
  const { p, ox, oy } = canvasFor(1, 1, 28);
  box(p, ox, oy, 2, 2, 7, rf(R.metal, 3, 2, 1), 7, 7, 0);
  box(p, ox, oy, 10, 10, 3, rf(C, 4, 3, 2), 3, 3, 7);
  box(p, ox, oy, 10, 2, 14, rf(C, 4, 3, 1), 3, 12, 10);
  return { frames: [finish(p)], ax: ox, ay: oy, fw: 1, fd: 1 };
}
export function bed(): Baked {
  const { p, ox, oy } = canvasFor(2, 3, 22);
  const X = 32, Y = 48;
  box(p, ox, oy, X, Y, 6, rf(R.oak, 3, 2, 1), 0, 0, 0); // frame
  box(p, ox, oy, X - 2, Y - 2, 5, rf(R.paper, 4, 3, 2), 1, 1, 6); // mattress
  box(p, ox, oy, X, 3, 16, rf(R.oak, 4, 3, 2), 0, 0, 0); // headboard
  box(p, ox, oy, 12, 8, 3, rf(R.paper, 4, 4, 3), 3, 4, 11); box(p, ox, oy, 12, 8, 3, rf(R.paper, 4, 3, 2), 17, 4, 11); // pillows
  // blanket with stripe texture
  const stripe = (u: number) => (Math.floor(u / 4) % 2 ? R.ink[3] : R.ink[4]);
  box(p, ox, oy, X - 2, 28, 2, { top: (u) => stripe(u), left: R.ink[2], right: R.ink[1] }, 1, 18, 10);
  return { frames: [finish(p)], ax: ox, ay: oy, fw: 2, fd: 3 };
}
export function bookshelf(seed = 3): Baked {
  const { p, ox, oy } = canvasFor(2, 1, 54);
  const rand = rng(seed), X = 32, Y = 10, Z = 52;
  const books = [R.ink, R.red, R.honey, R.mint, R.paper, R.leaf];
  // pre-plan spines per shelf: [u0, u1, colour ramp, height]
  const plan: [number, number, number[], number][][] = [];
  for (let s = 0; s < 4; s++) { const row: [number, number, number[], number][] = []; let u = 2; while (u < X - 3) { const w = 2 + Math.floor(rand() * 2), h = 7 + Math.floor(rand() * 3); row.push([u, u + w, books[Math.floor(rand() * books.length)], h]); u += w + (rand() < 0.18 ? 2 : 0); } plan.push(row); }
  const front = (u: number, v: number) => {
    const z = Z - v; if (u < 2 || u >= X - 2 || z < 3 || z >= Z - 2) return R.oak[3];
    const s = Math.floor((z - 3) / 12), zz = (z - 3) % 12; if (s > 3) return R.oak[3];
    if (zz < 1) return R.oak[4]; // shelf lip catches light
    for (const [u0, u1, r, h] of plan[s]) if (u >= u0 && u < u1 && zz <= h) return u === u0 ? r[Math.min(4, r.length - 1)] : zz === h ? r[2] : r[3];
    return R.oak[1]; // back of the cavity
  };
  box(p, ox, oy, X, Y, Z, { top: R.oak[4], left: front, right: R.oak[2] });
  return { frames: [finish(p)], ax: ox, ay: oy, fw: 2, fd: 1 };
}
export function plant(seed = 5): Baked {
  const frames: Pix[] = [];
  for (let f = 0; f < 4; f++) {
    const { p, ox, oy } = canvasFor(1, 1, 38);
    const rand = rng(seed);
    box(p, ox, oy, 10, 10, 9, rf(R.honey, 2, 1, 0), 3, 3, 0); box(p, ox, oy, 12, 12, 2, rf(R.honey, 3, 2, 1), 2, 2, 9);
    const sway = [0, 1, 0, -1][f];
    const base: [number, number][] = [[ox + 0, oy - 14], [ox - 5, oy - 20], [ox + 5, oy - 21], [ox + 0, oy - 28]];
    base.forEach(([x, y], i) => clump(p, x + (i > 1 ? sway : 0), y, 6 - (i === 3 ? 1 : 0), 5, R.leaf, rand));
    frames.push(finish(p));
  }
  const s = canvasFor(1, 1, 38); return { frames, ax: s.ox, ay: s.oy, fw: 1, fd: 1 };
}
export function lamp(): Baked {
  const frames: Pix[] = [];
  for (const lit of [0, 1]) {
    const { p, ox, oy } = canvasFor(1, 1, 46);
    box(p, ox, oy, 8, 8, 2, rf(R.metal, 4, 3, 2), 4, 4, 0); box(p, ox, oy, 2, 2, 32, rf(R.metal, 4, 3, 2), 7, 7, 2);
    box(p, ox, oy, 10, 10, 8, lit ? { top: R.honey[5], left: R.glow[0], right: R.honey[4] } : rf(R.honey, 4, 3, 2), 3, 3, 32);
    frames.push(finish(p));
  }
  const s = canvasFor(1, 1, 46); return { frames, ax: s.ox, ay: s.oy, fw: 1, fd: 1 };
}
export function beanbag(v = 0): Baked {
  const { p, ox, oy } = canvasFor(1, 1, 14); const C = [R.red, R.honey, R.mint][v % 3];
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const dx = (x - ox) / 15, dy = (y - (oy + 4)) / 8; const d = dx * dx + dy * dy; if (d > 1) continue;
    const lit = -dx * 0.6 - dy * 0.8; p.set(x, y, C[Math.min(C.length - 1, lit > 0.35 ? 4 : lit > -0.1 ? 3 : lit > -0.5 ? 2 : 1)]);
  }
  return { frames: [finish(p)], ax: ox, ay: oy, fw: 1, fd: 1 };
}
export function pedestal(): Baked {
  const frames: Pix[] = [];
  for (let f = 0; f < 4; f++) {
    const { p, ox, oy } = canvasFor(1, 1, 40);
    box(p, ox, oy, 12, 12, 14, rf(R.paper, 4, 3, 2), 2, 2, 0);
    box(p, ox, oy, 12, 1, 2, rf(R.ink, 4, 3, 2), 2, 14, 6);
    const b = [0, 1, 1, 0][f];
    box(p, ox, oy, 7, 2, 14, { top: R.metal[3], left: R.paper[4], right: R.metal[2] }, 5, 7, 17 + b); // phone
    // screen content on left face (y = 9)
    const put = (u: number, v: number, c: number) => { const x = 5 + u, y = 9, z = 17 + b + 14 - v; p.set(ox + x - y, oy + Math.floor((x + y) / 2) - z, c); };
    for (let u = 1; u < 6; u++) { put(u, 2, R.mint[3]); put(u, 3, R.mint[3]); }
    put(1, 5, R.red[3]); put(1, 7, R.leaf[4]); put(1, 9, R.red[4]); for (let u = 3; u < 6; u++) { put(u, 5, R.paper[1]); put(u, 7, R.paper[1]); put(u, 9, R.paper[1]); }
    frames.push(finish(p));
  }
  const s = canvasFor(1, 1, 40); return { frames, ax: s.ox, ay: s.oy, fw: 1, fd: 1 };
}
export function cat(): Baked {
  const frames: Pix[] = [];
  for (let f = 0; f < 4; f++) {
    const p = new Pix(24, 14), C = R.cat;
    const br = f % 2;
    for (let y = 0; y < 8 + br; y++) for (let x = 0; x < 14; x++) { const dx = (x - 7) / 7, dy = (y - 5) / (4 + br * 0.5); if (dx * dx + dy * dy > 1) continue; p.set(x + 3, y + 4 - br, C[-dx * .6 - dy * .8 > .2 ? 3 : dy > .4 ? 1 : 2]); }
    p.rect(14, 2, 7, 6, C[2]); p.rect(14, 2, 7, 2, C[3]); p.set(14, 1, C[2]); p.set(20, 1, C[2]); p.set(15, 5, R.hair[0]); p.set(18, 5, R.hair[0]); p.set(16, 7, C[3]); p.set(17, 7, C[3]);
    p.rect(6, 6 - br, 2, 4, C[1]); p.rect(10, 6 - br, 2, 4, C[1]);
    const tl = [0, 1, 0, -1][f]; p.rect(0, 9 + tl, 4, 2, C[2]); p.set(0, 8 + tl, C[1]);
    frames.push(finish(p, false));
  }
  return { frames, ax: 10, ay: 12, fw: 1, fd: 1 };
}

// ---------- characters ----------
type Look = { shirt: number[]; pants: number[]; hair: number[]; cap?: number[]; phones?: number[]; shoe: number };
function person(look: Look, back: boolean, frame: number, pose: 'stand' | 'walk' | 'type'): Pix {
  const p = new Pix(18, 28), S = R.skin, sh = look.shirt, pa = look.pants, hr = look.hair;
  const seated = pose === 'type', ox = 3, oy = seated ? 7 : 3, step = pose === 'walk' ? [0, 1, 0, -1][frame] : 0;
  // legs (iso facing SE: right leg slightly forward)
  if (seated) { p.rect(ox + 2, oy + 16, 9, 2, pa[2]); p.rect(ox + 8, oy + 16, 3, 2, pa[1]); } // thighs on the seat; the chair hides the rest
  else {
  p.rect(ox + 3, oy + 16, 3, 6 - Math.max(0, step), pa[2]); p.rect(ox + 7, oy + 16, 3, 6 - Math.max(0, -step), pa[1]);
  p.rect(ox + 3, oy + 22 - Math.max(0, step), 3, 1, look.shoe); p.rect(ox + 7, oy + 22 - Math.max(0, -step), 3, 1, look.shoe);
  }
  // torso
  p.rect(ox + 2, oy + 9, 9, 8, sh[3]); p.rect(ox + 8, oy + 9, 3, 8, sh[2]); p.rect(ox + 2, oy + 16, 9, 1, sh[2]);
  if (!back) { p.rect(ox + 4, oy + 13, 5, 2, sh[2]); p.set(ox + 5, oy + 10, R.paper[3]); p.set(ox + 7, oy + 10, R.paper[3]); }
  else p.rect(ox + 3, oy + 8, 7, 2, sh[2]);
  // arms
  const sw = pose === 'walk' ? step : 0;
  if (seated) { // forearms reach forward to the keyboard; only one hand taps, one pixel
    p.rect(ox, oy + 10, 2, 4, sh[3]); p.rect(ox + 11, oy + 10, 2, 4, sh[2]);
    p.set(ox + 1, oy + 9 - (frame % 2), S[2]); p.set(ox + 11, oy + 9, S[1]);
  } else {
  p.rect(ox, oy + 10 + Math.max(0, sw), 2, 6, sh[3]); p.rect(ox + 11, oy + 10 + Math.max(0, -sw), 2, 6, sh[2]);
  }
  if (!back && !seated) { p.set(ox, oy + 16 + Math.max(0, sw), S[2]); p.set(ox + 12, oy + 16 + Math.max(0, -sw), S[1]); }
  // head
  p.rect(ox + 2, oy + 1, 9, 8, S[2]); p.rect(ox + 8, oy + 2, 3, 7, S[1]); p.rect(ox + 2, oy + 1, 5, 2, S[3]);
  if (back) { p.rect(ox + 1, oy, 11, 8, hr[1]); p.rect(ox + 2, oy, 6, 2, hr[2]); }
  else {
    p.rect(ox + 1, oy - 1, 11, 3, hr[1]); p.rect(ox + 1, oy + 2, 2, 3, hr[1]); p.rect(ox + 10, oy + 2, 2, 4, hr[0]); p.rect(ox + 3, oy - 1, 4, 1, hr[2]); p.rect(ox + 5, oy + 2, 3, 1, hr[1]);
    p.rect(ox + 5, oy + 4, 1, 2, R.hair[0]); p.rect(ox + 9, oy + 4, 1, 2, R.hair[0]); p.set(ox + 4, oy + 6, R.red[5]); p.set(ox + 6, oy + 7, S[1]); p.set(ox + 7, oy + 7, S[1]);
  }
  if (look.cap) { p.rect(ox + 1, oy - 2, 11, 2, look.cap[3]); if (!back) p.rect(ox + 6, oy, 8, 1, look.cap[2]); }
  if (look.phones) { p.rect(ox, oy + 2, 2, 4, look.phones[3]); p.rect(ox + 11, oy + 2, 2, 4, look.phones[2]); p.rect(ox + 1, oy - 2, 11, 1, look.phones[4]); }
  return finish(p, false);
}
export type CharSheet = { [k: string]: Pix[] };
export function character(look: Look): Baked & { sheet: CharSheet } {
  const sheet: CharSheet = {};
  for (const back of [false, true]) {
    const walk = [0, 1, 2, 3].map((f) => person(look, back, f, 'walk'));
    const stand = [person(look, back, 0, 'stand')];
    const type = [0, 1].map((f) => person(look, back, f, 'type'));
    const k = back ? 'ne' : 'se';
    sheet[k + '_walk'] = walk; sheet[k + '_stand'] = stand; sheet[k + '_type'] = type;
    const m = back ? 'nw' : 'sw';
    sheet[m + '_walk'] = walk.map((q) => q.mirror()); sheet[m + '_stand'] = stand.map((q) => q.mirror()); sheet[m + '_type'] = type.map((q) => q.mirror());
  }
  return { frames: sheet.se_stand, sheet, ax: 9, ay: 26, fw: 1, fd: 1 };
}
export const LOOKS = {
  maker: { shirt: R.ink, pants: R.metal, hair: R.hair, phones: R.honey, shoe: R.metal[1] },
} satisfies Record<string, Look>;

// ---------- composites and extra items ----------
const overlay = (a: Pix, b: Pix) => { const p = a.clone(); p.blit(b, 0, 0); return p; };
/** desk with animated screens baked in */
export function deskLive(): Baked { const d = desk(), sc = screens(); return { ...d, frames: sc.frames.map((f) => overlay(d.frames[0], f)) }; }
/** bed, optionally with the sleeping cat baked in (variant 0 = cat) */
export function bedLive(v = 0): Baked {
  const b = bed(); if (v % 2) return b; const c = cat();
  return { ...b, frames: c.frames.map((cf) => { const p = b.frames[0].clone(); p.blit(cf, b.ax + 14 - c.ax, b.ay + 30 - c.ay - 14); return p; }) };
}
export function stool(v = 0): Baked {
  const { p, ox, oy } = canvasFor(1, 1, 18); const C = [R.oak, R.wood, R.metal][v % 3];
  for (const [x, y] of [[3, 3], [11, 3], [3, 11], [11, 11]]) box(p, ox, oy, 2, 2, 12, rf(C, 3, 2, 1), x, y, 0);
  box(p, ox, oy, 12, 12, 3, rf(C, 4, 3, 2), 2, 2, 12);
  return { frames: [finish(p)], ax: ox, ay: oy, fw: 1, fd: 1 };
}
export function crate(v = 0): Baked {
  const { p, ox, oy } = canvasFor(1, 1, 16);
  const slat = (u: number, w: number) => (Math.floor(u / 4) % 2 ? w : w + 1);
  box(p, ox, oy, 13, 13, 12, { top: (u, w) => (v % 2 && u > 2 && u < 11 && w > 2 && w < 11 ? R.paper[3] : slat(w, 0) ? R.wood[4] : R.wood[3]), left: (u, w) => (w % 4 === 0 ? R.wood[2] : R.wood[3]), right: (u, w) => (w % 4 === 0 ? R.wood[1] : R.wood[2]) }, 1, 1, 0);
  return { frames: [finish(p)], ax: ox, ay: oy, fw: 1, fd: 1 };
}
export function speaker(): Baked {
  const frames: Pix[] = [];
  for (let f = 0; f < 2; f++) {
    const { p, ox, oy } = canvasFor(1, 1, 30);
    box(p, ox, oy, 9, 9, 24, rf(R.metal, 3, 2, 1), 3, 3, 0);
    const put = (u: number, zz: number, c: number) => { const x = 3 + u, y = 12; p.set(ox + x - y, oy + Math.floor((x + y) / 2) - zz, c); };
    for (const [cz, r] of [[17, 2 + f], [7, 3]] as const) for (let u = 0; u < 9; u++) for (let zz = 0; zz < 24; zz++) { const d = Math.hypot(u - 4, zz - cz); if (d < r) put(u, zz, d < r - 1.5 ? R.metal[0] : R.metal[4]); }
    frames.push(finish(p));
  }
  const s0 = canvasFor(1, 1, 30); return { frames, ax: s0.ox, ay: s0.oy, fw: 1, fd: 1 };
}
export function cactus(seed = 2): Baked {
  const { p, ox, oy } = canvasFor(1, 1, 30); const rand = rng(seed);
  box(p, ox, oy, 8, 8, 7, rf(R.paper, 2, 1, 0), 4, 4, 0);
  clump(p, ox, oy - 14, 3, 7, R.leaf, rand); clump(p, ox + 4, oy - 17, 2, 3, R.leaf, rand);
  p.set(ox, oy - 22, R.red[4]);
  return { frames: [finish(p)], ax: ox, ay: oy, fw: 1, fd: 1 };
}
export function sidetable(v = 0): Baked {
  const { p, ox, oy } = canvasFor(1, 1, 26); const W = R.oak;
  box(p, ox, oy, 12, 12, 14, rf(W, 3, 2, 1), 2, 2, 0); box(p, ox, oy, 14, 14, 2, rf(W, 4, 3, 2), 1, 1, 14);
  if (v % 2 === 0) { box(p, ox, oy, 4, 4, 5, rf(R.paper, 4, 3, 1), 6, 6, 16); } else { box(p, ox, oy, 8, 6, 2, rf(R.red, 4, 3, 2), 3, 5, 16); box(p, ox, oy, 7, 5, 2, rf(R.ink, 4, 3, 2), 4, 5, 18); }
  return { frames: [finish(p)], ax: ox, ay: oy, fw: 1, fd: 1 };
}
