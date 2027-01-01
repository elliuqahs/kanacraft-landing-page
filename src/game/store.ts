import { create } from 'zustand';
import type { TimeKey } from './sprites/room';
import type { Lang } from './i18n';

export type TimeMode = TimeKey | 'auto';
type S = {
  time: TimeMode; lang: Lang; muted: boolean;
  /** thing the story text is about: camera frames it */
  focus: string | null;
  /** camera follows the visitor (set by walking, cleared by scrolling the page) */
  follow: boolean;
  /** open info panel */
  panel: string | null;
  /** panel of the thing the visitor stands next to */
  near: string | null;
  /** UI asks the visitor to walk to a thing and look at it */
  goto: string | null;
  touch: boolean; used: boolean;
  set: (p: Partial<Omit<S, 'set'>>) => void;
};
export const useKC = create<S>((set) => ({
  time: 'auto', focus: null, follow: false, lang: 'en', muted: true, panel: null, near: null, goto: null, touch: false, used: false,
  set: (p) => set(p),
}));
/** small events UI → engine (no React state involved) */
type Cmd = { type: 'shot' };
const subs = new Set<(c: Cmd) => void>();
export const bus = { send: (c: Cmd) => subs.forEach((f) => f(c)), on: (f: (c: Cmd) => void) => { subs.add(f); return () => subs.delete(f); } };
export function resolveTime(m: TimeMode, d = new Date()): TimeKey {
  if (m !== 'auto') return m; const h = d.getHours();
  return h >= 5 && h < 8 ? 'dawn' : h >= 8 && h < 16 ? 'noon' : h >= 16 && h < 19 ? 'dusk' : 'night';
}
