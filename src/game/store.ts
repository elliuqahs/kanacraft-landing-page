import { create } from 'zustand';
import type { TimeKey } from './sprites/room';
import type { Lang } from './i18n';

export type TimeMode = TimeKey | 'auto';
export type Mode = 'look' | 'build' | 'erase';
type S = {
  time: TimeMode; zoom: number; lang: Lang; mode: Mode; muted: boolean;
  /** inventory item being placed: key + variant */
  pick: { key: string; v: number } | null;
  panel: string | null; hint: string | null; toast: string | null;
  canUndo: boolean; canRedo: boolean;
  set: (p: Partial<Omit<S, 'set'>>) => void;
};
export const useKC = create<S>((set) => ({
  time: 'auto', zoom: 3, lang: 'en', mode: 'look', muted: true, pick: null, panel: null, hint: null, toast: null, canUndo: false, canRedo: false,
  set: (p) => set(p),
}));
/** small events UI → engine (no React state involved) */
type Cmd = { type: 'undo' } | { type: 'redo' } | { type: 'shot' } | { type: 'reset' } | { type: 'import'; json: string } | { type: 'export' };
const subs = new Set<(c: Cmd) => void>();
export const bus = { send: (c: Cmd) => subs.forEach((f) => f(c)), on: (f: (c: Cmd) => void) => { subs.add(f); return () => subs.delete(f); } };
export function resolveTime(m: TimeMode, d = new Date()): TimeKey {
  if (m !== 'auto') return m; const h = d.getHours();
  return h >= 5 && h < 8 ? 'dawn' : h >= 8 && h < 16 ? 'noon' : h >= 16 && h < 19 ? 'dusk' : 'night';
}
