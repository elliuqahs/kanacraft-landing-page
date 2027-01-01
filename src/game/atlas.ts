import { Rectangle, Texture } from 'pixi.js';
import type { Pix } from './pix';
import * as G from './sprites/objects';

export type SpriteDef = { key: string; frames: Texture[]; ax: number; ay: number; fw: number; fd: number; pix: Pix[] };
/** Registry: key → generator. Any key can later be replaced by a hand-drawn sheet (same key, anchor, footprint, frames). */
export const GENERATORS: Record<string, () => G.Baked> = {
  desk: () => G.desk(), screens: () => G.screens(), chair: () => G.chair(), bed: () => G.bed(), bookshelf: () => G.bookshelf(),
  plant: () => G.plant(), lamp: () => G.lamp(), beanbag: () => G.beanbag(), pedestal: () => G.pedestal(), cat: () => G.cat(),
};

/** shelf-pack every frame into one atlas canvas */
export function buildAtlas(extra: Record<string, G.Baked> = {}): Map<string, SpriteDef> {
  const baked: Record<string, G.Baked> = { ...Object.fromEntries(Object.entries(GENERATORS).map(([k, f]) => [k, f()])), ...extra };
  const items: { key: string; i: number; pix: Pix }[] = [];
  for (const [key, b] of Object.entries(baked)) b.frames.forEach((pix, i) => items.push({ key, i, pix }));
  items.sort((a, b) => b.pix.h - a.pix.h);
  const W = 1024; let x = 1, y = 1, rowH = 0; const pos: [number, number][] = [];
  for (const it of items) { if (x + it.pix.w + 1 > W) { x = 1; y += rowH + 1; rowH = 0; } pos.push([x, y]); x += it.pix.w + 1; rowH = Math.max(rowH, it.pix.h); }
  const H = y + rowH + 1, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d')!;
  items.forEach((it, k) => g.drawImage(it.pix.toCanvas(), pos[k][0], pos[k][1]));
  const base = Texture.from(cv); base.source.scaleMode = 'nearest';
  const out = new Map<string, SpriteDef>();
  for (const [key, b] of Object.entries(baked)) out.set(key, { key, frames: [], ax: b.ax, ay: b.ay, fw: b.fw, fd: b.fd, pix: b.frames });
  items.forEach((it, k) => { out.get(it.key)!.frames[it.i] = new Texture({ source: base.source, frame: new Rectangle(pos[k][0], pos[k][1], it.pix.w, it.pix.h) }); });
  return out;
}
