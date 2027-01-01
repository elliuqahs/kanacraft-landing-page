import { Pix } from '../pix';
import { iso } from '../iso';

export type Faces = { top: number | ((u: number, v: number) => number); left: number | ((u: number, v: number) => number); right: number | ((u: number, v: number) => number) };
/** iso box x∈[0,X] y∈[0,Y] z∈[z0,z0+Z]; (ox,oy) = screen pos of world (0,0,0) inside the pix */
export function box(p: Pix, ox: number, oy: number, X: number, Y: number, Z: number, f: Faces, x0 = 0, y0 = 0, z0 = 0) {
  const P = (x: number, y: number, z: number): [number, number] => { const [a, b] = iso(x0 + x, y0 + y, z0 + z); return [ox + a, oy + b]; };
  const fn = (c: Faces['top'], face: 'top' | 'left' | 'right') => typeof c === 'number' ? c : (sx: number, sy: number) => {
    // local face coords for textures: u along the face, v down
    const rx = sx - ox, ry = sy - oy;
    if (face === 'top') { const zz = z0 + Z; const X2 = ry + zz + rx / 2, Y2 = ry + zz - rx / 2; return c(X2 - x0, Y2 - y0); }
    if (face === 'left') { const yy = y0 + Y, xx = rx + yy; const zz = (xx + yy) / 2 - ry; return c(xx - x0, z0 + Z - zz); }
    const xx = x0 + X, yy = xx - rx; const zz = (xx + yy) / 2 - ry; return c(yy - y0, z0 + Z - zz);
  };
  p.poly([P(0, Y, 0), P(X, Y, 0), P(X, Y, Z), P(0, Y, Z)], fn(f.left, 'left'));
  p.poly([P(X, 0, 0), P(X, Y, 0), P(X, Y, Z), P(X, 0, Z)], fn(f.right, 'right'));
  p.poly([P(0, 0, Z), P(X, 0, Z), P(X, Y, Z), P(0, Y, Z)], fn(f.top, 'top'));
}
/** ramp faces from one ramp: top light, left mid, right dark */
export const rf = (r: number[], t = 3, l = 2, d = 1): Faces => ({ top: r[Math.min(t, r.length - 1)], left: r[l], right: r[d] });
/** leaf clump shaded by its own normal toward top-left light, irregular edge */
export function clump(p: Pix, cx: number, cy: number, rx: number, ry: number, ramp: number[], rand: () => number) {
  const wob = Array.from({ length: 12 }, () => 0.82 + rand() * 0.3);
  for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++) for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, a = Math.atan2(dy, dx), k = wob[Math.floor(((a + Math.PI) / (2 * Math.PI)) * 12) % 12];
    const d = Math.hypot(dx, dy); if (d > k) continue;
    const lit = -(dx * -0.62 + dy * -0.78) / (k || 1) ; // >0 toward top-left
    const s = d > k - 0.2 && lit < -0.2 ? 1 : lit > 0.35 ? 5 : lit > 0.0 ? 4 : lit > -0.4 ? 3 : 2;
    p.set(x, y, ramp[Math.min(ramp.length - 1, s)]);
  }
  for (let i = 0; i < 4; i++) { const a = rand() * Math.PI * 2; const x = cx + Math.cos(a) * (rx + 1), y = cy + Math.sin(a) * (ry + 1); if (a > Math.PI) p.set(x, y, ramp[3]); else p.set(x, y, ramp[1]); }
}
