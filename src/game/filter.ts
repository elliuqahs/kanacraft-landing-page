import { Filter, GlProgram, Texture } from 'pixi.js';
import { PALETTE } from './palette';

const vertex = `in vec2 aPosition;
out vec2 vTextureCoord;
out vec2 vPix;
uniform vec4 uInputSize;
uniform vec4 uOutputFrame;
uniform vec4 uOutputTexture;
void main(void) {
  vec2 position = aPosition * uOutputFrame.zw + uOutputFrame.xy;
  vPix = position;
  position.x = position.x * (2.0 / uOutputTexture.x) - 1.0;
  position.y = position.y * (2.0 * uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;
  gl_Position = vec4(position, 0.0, 1.0);
  vTextureCoord = aPosition * (uOutputFrame.zw * uInputSize.zw);
}`;

const fragment = (n: number) => `in vec2 vTextureCoord;
in vec2 vPix;
out vec4 finalColor;
uniform sampler2D uTexture;
uniform sampler2D uLight;
uniform sampler2D uPal;
uniform vec4 uTint;
uniform vec4 uLift;
uniform vec4 uSize;
float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
float bayer(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
void main(void) {
  vec4 c = texture(uTexture, vTextureCoord);
  if (c.a < 0.5) { finalColor = vec4(0.0); return; }
  vec3 col = c.rgb / c.a;
  vec3 g = col * uTint.rgb + uLift.rgb;
  float l = dot(g, vec3(0.299, 0.587, 0.114));
  g = mix(vec3(l), g, uTint.a);
  vec3 li = texture(uLight, vPix / uSize.xy).rgb;
  g += col * li * uLift.a;
  g = clamp(g, 0.0, 1.0);
  vec3 best = vec3(0.0), second = vec3(0.0); float d1 = 1e9, d2 = 1e9;
  for (int i = 1; i < ${n}; i++) {
    vec3 p = texture(uPal, vec2((float(i) + 0.5) / ${n}.0, 0.5)).rgb;
    vec3 dv = (g - p) * vec3(0.9, 1.2, 0.7);
    float d = dot(dv, dv);
    if (d < d1) { d2 = d1; second = best; d1 = d; best = p; } else if (d < d2) { d2 = d; second = p; }
  }
  float t = sqrt(d1) / (sqrt(d1) + sqrt(d2) + 1e-5);
  float th = bayer(floor(vPix));
  bool mixIt = t > 0.36 && th < (t - 0.36) * 2.4;
  finalColor = vec4(mixIt ? second : best, 1.0);
}`;

export function paletteTexture(): Texture {
  const cv = document.createElement('canvas'); cv.width = PALETTE.length; cv.height = 1; const g = cv.getContext('2d')!;
  PALETTE.forEach((p, i) => { g.fillStyle = `rgb(${p[0]},${p[1]},${p[2]})`; g.fillRect(i, 0, 1, 1); });
  const t = Texture.from(cv); t.source.scaleMode = 'nearest'; return t;
}

export function gradeFilter(light: Texture, pal: Texture) {
  return new Filter({
    glProgram: GlProgram.from({ vertex, fragment: fragment(PALETTE.length), name: 'kc-grade' }),
    resources: {
      gradeUniforms: {
        uTint: { value: new Float32Array([1, 1, 1, 1]), type: 'vec4<f32>' },
        uLift: { value: new Float32Array([0, 0, 0, 0.2]), type: 'vec4<f32>' },
        uSize: { value: new Float32Array([1, 1, 0, 0]), type: 'vec4<f32>' },
      },
      uLight: light.source,
      uPal: pal.source,
    },
  });
}
