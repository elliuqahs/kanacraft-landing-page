import { create } from 'zustand';
import type { TimeKey } from './sprites/room';

export type TimeMode = TimeKey | 'auto';
type S = { time: TimeMode; zoom: number; debugSort: boolean; set: (p: Partial<Omit<S, 'set'>>) => void };
export const useKC = create<S>((set) => ({ time: 'auto', zoom: 3, debugSort: false, set: (p) => set(p) }));
export function resolveTime(m: TimeMode, d = new Date()): TimeKey {
  if (m !== 'auto') return m; const h = d.getHours();
  return h >= 5 && h < 8 ? 'dawn' : h >= 8 && h < 16 ? 'noon' : h >= 16 && h < 19 ? 'dusk' : 'night';
}
