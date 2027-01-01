import * as G from './sprites/objects';
import type { Baked } from './sprites/objects';

export type Category = 'furniture' | 'plants' | 'decor' | 'lights';
export type Light = { x: number; y: number; kind: 'warm' | 'cool' | 'mint'; night?: boolean };
/** Item registry. Sprites are referenced by key, so any generator can be swapped for a hand-drawn sheet. */
export type ItemDef = {
  key: string; cat: Category; name: { en: string; id: string };
  gen: (variant: number) => Baked; variants: number; fps?: number;
  /** lit frames: frame 0 off, frame 1 on (lamps) */
  litFrames?: boolean;
  light?: Light; panel?: string; fixed?: boolean; unique?: boolean;
  /** where the maker stands to use it, relative to the item origin in tiles, for facing 0 */
  use?: { x: number; y: number; f: 'ne' | 'nw' | 'se' | 'sw'; task: string };
};
export const ITEMS: ItemDef[] = [
  { key: 'desk', cat: 'furniture', name: { en: 'Desk', id: 'Meja kerja' }, gen: () => G.deskLive(), variants: 1, fps: 3, light: { x: 0, y: -30, kind: 'cool' }, panel: 'desk', fixed: true, unique: true, use: { x: 1.5, y: 1.55, f: 'ne', task: 'code' } },
  { key: 'pedestal', cat: 'decor', name: { en: 'Sakuin shelf', id: 'Rak Sakuin' }, gen: () => G.pedestal(), variants: 1, fps: 2, light: { x: 0, y: -26, kind: 'mint' }, panel: 'sakuin', fixed: true, unique: true },
  { key: 'bed', cat: 'furniture', name: { en: 'Bed', id: 'Kasur' }, gen: (v) => G.bedLive(v), variants: 2, fps: 1.2, panel: 'bed' },
  { key: 'bookshelf', cat: 'furniture', name: { en: 'Bookshelf', id: 'Rak buku' }, gen: (v) => G.bookshelf(3 + v * 7), variants: 3, panel: 'books', use: { x: 1, y: 1.6, f: 'ne', task: 'books' } },
  { key: 'chair', cat: 'furniture', name: { en: 'Chair', id: 'Kursi' }, gen: (v) => G.chair(v), variants: 3 },
  { key: 'stool', cat: 'furniture', name: { en: 'Stool', id: 'Bangku' }, gen: (v) => G.stool(v), variants: 3 },
  { key: 'sidetable', cat: 'furniture', name: { en: 'Side table', id: 'Meja kecil' }, gen: (v) => G.sidetable(v), variants: 2 },
  { key: 'beanbag', cat: 'furniture', name: { en: 'Bean bag', id: 'Bean bag' }, gen: (v) => G.beanbag(v), variants: 3 },
  { key: 'plant', cat: 'plants', name: { en: 'Plant', id: 'Tanaman' }, gen: (v) => G.plant(5 + v * 11), variants: 3, fps: 1.5, panel: 'plant', use: { x: 0.5, y: 1.4, f: 'ne', task: 'plant' } },
  { key: 'cactus', cat: 'plants', name: { en: 'Cactus', id: 'Kaktus' }, gen: (v) => G.cactus(2 + v * 5), variants: 3 },
  { key: 'crate', cat: 'decor', name: { en: 'Crate', id: 'Peti' }, gen: (v) => G.crate(v), variants: 2 },
  { key: 'speaker', cat: 'decor', name: { en: 'Speaker', id: 'Speaker' }, gen: () => G.speaker(), variants: 1, fps: 4 },
  { key: 'lamp', cat: 'lights', name: { en: 'Floor lamp', id: 'Lampu berdiri' }, gen: () => G.lamp(), variants: 1, litFrames: true, light: { x: 0, y: -40, kind: 'warm', night: true } },
];
export const ITEM = Object.fromEntries(ITEMS.map((i) => [i.key, i])) as Record<string, ItemDef>;
export const CATS: Category[] = ['furniture', 'plants', 'decor', 'lights'];
