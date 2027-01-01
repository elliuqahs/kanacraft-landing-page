import { PALETTE, shift } from './palette';

/** Indexed pixel buffer. 0 = transparent. Generators only write palette indices. */
export class Pix {
  d: Uint8Array;
  constructor(public w: number, public h: number) { this.d = new Uint8Array(w * h); }
  get(x: number, y: number) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.d[y * this.w + x]; }
  set(x: number, y: number, c: number) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
  rect(x: number, y: number, w: number, h: number, c: number) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); }
  /** fill polygon, sampled at pixel centres */
  poly(pts: [number, number][], c: number | ((x: number, y: number) => number)) {
    let y0 = Infinity, y1 = -Infinity; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      const cy = y + 0.5, xs: number[] = [];
      for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; if ((ay <= cy && by > cy) || (by <= cy && ay > cy)) xs.push(ax + (cy - ay) / (by - ay) * (bx - ax)); }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k] - 0.5); x < Math.ceil(xs[k + 1] - 0.5); x++) this.set(x, y, typeof c === 'number' ? c : c(x, y));
    }
  }
  blit(src: Pix, ox: number, oy: number, flip = false) { for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) { const c = src.d[y * src.w + (flip ? src.w - 1 - x : x)]; if (c) this.set(ox + x, oy + y, c); } }
  clone() { const p = new Pix(this.w, this.h); p.d.set(this.d); return p; }
  mirror() { const p = new Pix(this.w, this.h); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) p.d[y * this.w + x] = this.d[y * this.w + this.w - 1 - x]; return p; }
  /** remove orphan pixels: a pixel whose 4 neighbours agree on another colour takes that colour */
  cleanup() {
    const o = this.d.slice();
    for (let y = 1; y < this.h - 1; y++) for (let x = 1; x < this.w - 1; x++) {
      const c = this.get(x, y); if (!c) continue;
      const n = [this.get(x - 1, y), this.get(x + 1, y), this.get(x, y - 1), this.get(x, y + 1)];
      if (n.every((v) => v !== c && v) ) { const m = n.find((v) => n.filter((w) => w === v).length >= 3); if (m) o[y * this.w + x] = m; }
    }
    this.d = o; return this;
  }
  /** selective outline: darker step of the neighbour's own ramp; lighter on the sun side (top/left) */
  selout(sunSide = 1, shadeSide = 2) {
    const o = this.d.slice();
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (this.get(x, y)) continue;
      const r = this.get(x + 1, y), b = this.get(x, y + 1), l = this.get(x - 1, y), t = this.get(x, y - 1);
      const src = r || b || l || t; if (!src) continue;
      const sun = (r || b) && !(l || t); // pixel sits on the top/left edge
      o[y * this.w + x] = shift(src, -(sun ? sunSide : shadeSide));
    }
    this.d = o; return this;
  }
  /** pre-baked dithered drop shadow toward bottom-right, under existing pixels */
  shadow(dx: number, dy: number, c: number) {
    const o = this.d.slice();
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.get(x - dx, y - dy) && !this.get(x, y) && ((x + y) & 1) === 0) o[y * this.w + x] = c;
    this.d = o; return this;
  }
  toCanvas(): HTMLCanvasElement {
    const cv = document.createElement('canvas'); cv.width = this.w; cv.height = this.h;
    const g = cv.getContext('2d')!; const im = g.createImageData(this.w, this.h);
    for (let i = 0; i < this.d.length; i++) { const c = this.d[i]; if (!c) continue; const p = PALETTE[c]; im.data[i * 4] = p[0]; im.data[i * 4 + 1] = p[1]; im.data[i * 4 + 2] = p[2]; im.data[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0); return cv;
  }
}

/** seeded rng */
export function rng(seed: number) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
/** 4×4 ordered dither, same formula as the GPU filter, 0..15/16 */
const b2 = (x: number, y: number) => { const v = x * 0.5 + y * y * 0.75; return v - Math.floor(v); };
export const bayer = (x: number, y: number) => { x = ((x % 4) + 4) % 4; y = ((y % 4) + 4) % 4; return b2(Math.floor(x / 2), Math.floor(y / 2)) * 0.25 + b2(x, y); };
export const BAYER = Array.from({ length: 16 }, (_, i) => bayer(i % 4, Math.floor(i / 4)) * 16);
