import { Rectangle, Texture } from 'pixi.js';
import type { Pix } from './pix';
import type { Baked } from './sprites/objects';
import { ITEMS } from './items';

export type SpriteDef = { key: string; frames: Texture[]; ax: number; ay: number; fw: number; fd: number; pix: Pix[] };
export const spriteKey = (key: string, v: number, f: number) => `${key}:${v}:${f}`;

/** mirror a baked sprite: footprint swaps, anchor mirrors */
export function mirrorBaked(b: Baked): Baked { const w = b.frames[0].w; return { ...b, frames: b.frames.map((p) => p.mirror()), ax: w - b.ax, fw: b.fd, fd: b.fw }; }

/** every item × variant × facing, shelf-packed into one atlas. A key can be replaced by a hand-drawn sheet with the same anchor/footprint/frames. */
export function bakeAll(extra: Record<string, Baked> = {}): Record<string, Baked> {
  const out: Record<string, Baked> = { ...extra };
  for (const it of ITEMS) for (let v = 0; v < it.variants; v++) { const b = it.gen(v); out[spriteKey(it.key, v, 0)] = b; out[spriteKey(it.key, v, 1)] = mirrorBaked(b); }
  return out;
}
export function buildAtlas(extra: Record<string, Baked> = {}): Map<string, SpriteDef> {
  const baked = bakeAll(extra);
  const items: { key: string; i: number; pix: Pix }[] = [];
  for (const [key, b] of Object.entries(baked)) b.frames.forEach((pix, i) => items.push({ key, i, pix }));
  items.sort((a, b) => b.pix.h - a.pix.h);
  const W = 2048; let x = 1, y = 1, rowH = 0; const pos: [number, number][] = [];
  for (const it of items) { if (x + it.pix.w + 1 > W) { x = 1; y += rowH + 1; rowH = 0; } pos.push([x, y]); x += it.pix.w + 1; rowH = Math.max(rowH, it.pix.h); }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = y + rowH + 1; const g = cv.getContext('2d')!;
  items.forEach((it, k) => g.drawImage(it.pix.toCanvas(), pos[k][0], pos[k][1]));
  const base = Texture.from(cv); base.source.scaleMode = 'nearest';
  const out = new Map<string, SpriteDef>();
  for (const [key, b] of Object.entries(baked)) out.set(key, { key, frames: [], ax: b.ax, ay: b.ay, fw: b.fw, fd: b.fd, pix: b.frames });
  items.forEach((it, k) => { out.get(it.key)!.frames[it.i] = new Texture({ source: base.source, frame: new Rectangle(pos[k][0], pos[k][1], it.pix.w, it.pix.h) }); });
  return out;
}
