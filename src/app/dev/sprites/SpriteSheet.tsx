'use client';
import { useEffect, useRef } from 'react';
import { GENERATORS } from '@/game/atlas';
import { character, LOOKS, type Baked } from '@/game/sprites/objects';
import { PALETTE } from '@/game/palette';
import { GRADE } from '@/game/grade';
import { BAYER } from '@/game/pix';
import type { TimeKey } from '@/game/sprites/room';

const Z = 4;
/** CPU twin of the grade + palette-dither filter, so this page judges sprites exactly as the game shows them */
function grade(im: ImageData, t: TimeKey) {
  const g = GRADE[t], d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128) continue; const px = (i / 4) % im.width, py = Math.floor(i / 4 / im.width);
    let r = d[i] / 255 * g.tint[0] + g.lift[0], gg = d[i + 1] / 255 * g.tint[1] + g.lift[1], b = d[i + 2] / 255 * g.tint[2] + g.lift[2];
    const l = r * 0.299 + gg * 0.587 + b * 0.114; r = l + (r - l) * g.tint[3]; gg = l + (gg - l) * g.tint[3]; b = l + (b - l) * g.tint[3];
    let d1 = 1e9, d2 = 1e9, b1 = 0, b2 = 0;
    for (let k = 1; k < PALETTE.length; k++) { const p = PALETTE[k], dr = (r - p[0] / 255) * 0.9, dg = (gg - p[1] / 255) * 1.2, db = (b - p[2] / 255) * 0.7, dd = dr * dr + dg * dg + db * db; if (dd < d1) { d2 = d1; b2 = b1; d1 = dd; b1 = k; } else if (dd < d2) { d2 = dd; b2 = k; } }
    const tt = Math.sqrt(d1) / (Math.sqrt(d1) + Math.sqrt(d2) + 1e-5), th = BAYER[(py & 3) * 4 + (px & 3)] / 16;
    const c = PALETTE[tt > 0.36 && th < (tt - 0.36) * 2.4 ? b2 : b1]; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
  }
}
function Tile({ b, name, t, bg }: { b: Baked; name: string; t: TimeKey; bg: 'check' | 'floor' }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, w = b.frames[0].w, h = b.frames[0].h, n = b.frames.length;
    cv.width = (w + 2) * n * Z; cv.height = (h + 2) * Z; const g = cv.getContext('2d')!; g.imageSmoothingEnabled = false;
    const low = document.createElement('canvas'); low.width = (w + 2) * n; low.height = h + 2; const lg = low.getContext('2d')!;
    for (let y = 0; y < low.height; y++) for (let x = 0; x < low.width; x++) { lg.fillStyle = bg === 'check' ? (((x >> 2) + (y >> 2)) & 1 ? '#D9D4CC' : '#EFEAE2') : (y % 4 === 3 ? '#8A5140' : '#B07A52'); lg.fillRect(x, y, 1, 1); }
    b.frames.forEach((f, i) => lg.drawImage(f.toCanvas(), i * (w + 2) + 1, 1));
    const im = lg.getImageData(0, 0, low.width, low.height); grade(im, t); lg.putImageData(im, 0, 0);
    g.drawImage(low, 0, 0, cv.width, cv.height);
  }, [b, t, bg]);
  return <figure style={{ margin: 0 }}><canvas ref={ref} style={{ imageRendering: 'pixelated', display: 'block' }} /><figcaption style={{ font: '12px monospace', marginTop: 4 }}>{name} · {b.frames.length}f · {t} · {bg}</figcaption></figure>;
}
export default function SpriteSheet() {
  const all: [string, Baked][] = [...Object.entries(GENERATORS).map(([k, f]) => [k, f()] as [string, Baked]), ...Object.entries(character(LOOKS.maker).sheet).map(([k, v]) => ['maker ' + k, { frames: v, ax: 0, ay: 0, fw: 1, fd: 1 }] as [string, Baked])];
  return (
    <main style={{ padding: 24, background: '#F8F6F0', color: '#1C1C20', height: '100vh', overflow: 'auto' }}>
      <h1 style={{ font: '700 20px system-ui' }}>Sprites at {Z}× · noon / dusk / night · checkerboard and floor</h1>
      {all.map(([name, b]) => (
        <section key={name} style={{ display: 'flex', flexWrap: 'wrap', gap: 16, margin: '18px 0', alignItems: 'flex-start' }}>
          {(['noon', 'dusk', 'night'] as TimeKey[]).map((t) => <Tile key={t} b={b} name={name} t={t} bg="check" />)}
          <Tile b={b} name={name} t="noon" bg="floor" />
        </section>
      ))}
    </main>
  );
}
