import type { Rug } from './sprites/room';

/** World state: versioned plain JSON. Items reference sprites by key. */
export type Placed = { id: string; key: string; tx: number; ty: number; v: number; f: 0 | 1 };
export type WorldState = { v: 1; rugs: Rug[]; items: Placed[] };

export const DEFAULT_WORLD: WorldState = {
  v: 1,
  rugs: [{ x0: 3, y0: 3, x1: 7, y1: 6 }],
  items: [
    { id: 'shelf', key: 'bookshelf', tx: 0, ty: 0, v: 0, f: 0 },
    { id: 'lamp', key: 'lamp', tx: 3, ty: 0, v: 0, f: 0 },
    { id: 'desk', key: 'desk', tx: 4, ty: 0, v: 0, f: 0 },
    { id: 'chair', key: 'chair', tx: 5, ty: 1, v: 0, f: 0 },
    { id: 'plant', key: 'plant', tx: 9, ty: 0, v: 0, f: 0 },
    { id: 'bed', key: 'bed', tx: 0, ty: 5, v: 0, f: 0 },
    { id: 'sakuin', key: 'pedestal', tx: 8, ty: 5, v: 0, f: 0 },
    { id: 'bean', key: 'beanbag', tx: 7, ty: 6, v: 0, f: 0 },
  ],
};
const KEY = 'kanacraft-room';
export function loadWorld(): WorldState {
  try { const raw = localStorage.getItem(KEY); if (raw) { const w = JSON.parse(raw) as WorldState; if (w && w.v === 1 && Array.isArray(w.items)) return w; } } catch { /* storage blocked */ }
  return structuredClone(DEFAULT_WORLD);
}
export function saveWorld(w: WorldState) { try { localStorage.setItem(KEY, JSON.stringify(w)); } catch { /* storage blocked */ } }
export function parseWorld(json: string): WorldState | null { try { const w = JSON.parse(json) as WorldState; return w && w.v === 1 && Array.isArray(w.items) && Array.isArray(w.rugs) ? w : null; } catch { return null; } }
