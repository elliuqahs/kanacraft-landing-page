import type { TimeKey } from './sprites/room';
/** per time of day: tint.rgb + saturation (a), lift.rgb, light gain */
export const GRADE: Record<TimeKey, { tint: [number, number, number, number]; lift: [number, number, number]; light: number }> = {
  dawn:  { tint: [1.0, 0.9, 0.9, 0.9], lift: [0.05, 0.02, 0.05], light: 0.35 },
  noon:  { tint: [1, 1, 1, 1], lift: [0, 0, 0], light: 0.5 },
  dusk:  { tint: [1.02, 0.78, 0.72, 0.95], lift: [0.03, 0.0, 0.04], light: 0.7 },
  night: { tint: [0.36, 0.4, 0.64, 0.75], lift: [0.0, 0.01, 0.05], light: 1.6 },
};
