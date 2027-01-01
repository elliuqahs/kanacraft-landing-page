// KanaCraft room palette. Material ramps, dark → light, hue-shifted:
// shadows lean blue/purple, highlights lean warm. Index 0 is transparent.
export const RAMPS = {
  ink:     ['#141733', '#1B2466', '#22348C', '#3550B8', '#5C78D6', '#93AEF0'],
  wood:    ['#3B2433', '#5E3438', '#8A5140', '#B07A52', '#CF9C68', '#E8C48E'],
  oak:     ['#2E2230', '#4A3038', '#6B4532', '#8F6446', '#B38A60'],
  plaster: ['#5E5670', '#8A8098', '#B9AEB9', '#DDD2CC', '#F3EADF'],
  paper:   ['#9E93A0', '#CFC3AE', '#E9DDC8', '#F8F6F0', '#FFFFFF'],
  red:     ['#3E1930', '#7A2838', '#B83A40', '#D64545', '#EE7A5E', '#F7B08A'],
  honey:   ['#5A3329', '#9A5A2C', '#D08A30', '#E0A63A', '#F3CF6A', '#FBEAA4'],
  leaf:    ['#17303A', '#1F4F48', '#2F7A52', '#4E9E5C', '#86C46A', '#C4E488'],
  metal:   ['#121120', '#1E1D30', '#2E2E46', '#46485F', '#676C84', '#9AA0B6'],
  skin:    ['#6E3F45', '#B0705E', '#DDA07E', '#F2C6A0'],
  hair:    ['#140F18', '#261C24', '#3D2E32'],
  mint:    ['#0B3340', '#006A60', '#2FA596', '#6FD8C6', '#B6F5EA'],
  cat:     ['#6A3524', '#B0642C', '#E29A40', '#F4C27A'],
  city:    ['#1C2140', '#2C3358', '#475273', '#6E7C99', '#A4B2C6'],
  sky:     ['#0E1030', '#1F2558', '#3A4A8E', '#7EC0EE', '#B4DCF6', '#E3F3FC'],
  dusk:    ['#4A1E48', '#A8405A', '#E8735A', '#F6A66E', '#FBD7A0'],
  glow:    ['#FFD77A', '#FFF1C2'],
  blossom: ['#5A2440', '#8E3A5C', '#C45A80', '#E888A6', '#F6B8CB', '#FDE2EA'],
} as const;
export type RampName = keyof typeof RAMPS;

export const PALETTE: [number, number, number][] = [[0, 0, 0]];
export const R = {} as Record<RampName, number[]>;
export const RAMP_OF: { ramp: RampName; step: number }[] = [{ ramp: 'metal', step: 0 }];
for (const k of Object.keys(RAMPS) as RampName[]) {
  R[k] = RAMPS[k].map((hex, step) => {
    PALETTE.push([parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]);
    RAMP_OF.push({ ramp: k, step });
    return PALETTE.length - 1;
  });
}
/** darker/lighter step inside the same ramp */
export function shift(idx: number, d: number): number {
  const m = RAMP_OF[idx]; if (!idx || !m) return idx;
  const r = R[m.ramp]; return r[Math.max(0, Math.min(r.length - 1, m.step + d))];
}
export const PALETTE_SIZE = PALETTE.length;
