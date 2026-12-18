import type { Pattern } from '../model/schema'
import { SPEED } from './background'
import type { Ctx } from './context'

const KINDS: Record<Exclude<Pattern['kind'], 'none'>, number> = {
  waves: 0,
  arcs: 1,
  sweep: 2,
  swirl: 3,
  rings: 4,
  fractal: 5,
  glow: 6,
}

const VERTEX = `#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0, 1); }`

/**
 * One full-screen pass. field() gives each kind a number that rises across the card;
 * its whole steps become glowing bands, coloured from the palette, with a white core
 * and red/blue edges split slightly apart.
 */
const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 res;
uniform float t;
uniform int kind;
uniform vec2 offset; // seed: where in the noise to look
uniform vec2 rnd;    // seed: two numbers from 0 to 1
uniform vec3 pal[4];
uniform int n;
out vec4 o;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p *= 2.03; a *= .5; } return s; }

vec3 palette(float x) {
  x = fract(x) * float(n);
  int i = int(floor(x));
  return mix(pal[i % n], pal[(i + 1) % n], smoothstep(0., 1., fract(x)));
}

float field(vec2 p, out float mask) {
  mask = 1.;
  if (kind == 0) { // waves from the top and bottom edges
    float d = abs(p.y);
    mask = smoothstep(.45, .85, d);
    return d * 7. + .35 * sin(p.x * 3. + t + rnd.x * 6.283) * (1. - d) - t * .4;
  }
  if (kind == 1) { // arcs from a centre below the card
    float d = length(p - vec2(rnd.x - .5, -1.3));
    mask = smoothstep(.4, .9, d) * smoothstep(2.2, 1.6, d);
    return d * 7. - t * .5;
  }
  if (kind == 2) { // diagonal sweep
    vec2 dir = normalize(vec2(1., 1.2 + rnd.y));
    mask = smoothstep(.9, .2, abs(dot(p, vec2(dir.y, -dir.x)) + .2 * (rnd.x - .5)));
    return dot(p, dir) * 5. + fbm(p * 1.5 + offset) * 2. - t * .4;
  }
  if (kind == 3) { // swirl: noise bent by noise
    vec2 w = vec2(fbm(p * 1.2 + t * .08 + offset), fbm(p * 1.2 - t * .07 + offset + 5.));
    return fbm(p * 1.1 + w * 2.2 + offset) * 5.;
  }
  if (kind == 4) { // rings around a wobbly centre
    vec2 w = vec2(fbm(p + offset), fbm(p + offset + 9.)) - .5;
    return length((p - (rnd - .5) * .6 + w * .9) * vec2(1., .7)) * 6. - t * .4;
  }
  if (kind == 5) { // fractal: a Julia set whose constant slowly turns
    float a = t * .1 + rnd.x * 6.283;
    vec2 c = .7885 * vec2(cos(a), sin(a));
    vec2 z = p * 1.1;
    float i = 0.;
    for (int k = 0; k < 64; k++) {
      z = vec2(z.x * z.x - z.y * z.y, 2. * z.x * z.y) + c;
      if (dot(z, z) > 16.) break;
      i++;
    }
    mask = i < 63. ? 1. : 0.;
    return (i - log2(log2(dot(z, z)))) * .25;
  }
  return p.y * .8 + .15 * fbm(p * 2. + t * .1 + offset); // glow
}

void main() {
  vec2 p = (gl_FragCoord.xy * 2. - res) / min(res.x, res.y);
  p.y = -p.y;
  float mask;
  float f = field(p, mask);
  if (kind == 6) {
    float g = exp(-pow((p.y + .1 + .1 * sin(t * .5)) * 3., 2.));
    o = vec4(palette(f * .5 + .3) * g * 1.2, 1.);
    return;
  }
  float k = .06;
  vec3 band = vec3(fract(f + k), fract(f), fract(f - k));
  vec3 line = smoothstep(.55, 0., abs(band - .5) * 1.6);
  float core = pow(line.g, 6.);
  vec3 col = palette(floor(f) * .29 + rnd.y) * line + core * .9;
  o = vec4(col * mask, 1.);
}`

interface Gl {
  canvas: OffscreenCanvas
  gl: WebGL2RenderingContext
  uniform: (name: string) => WebGLUniformLocation | null
}

let shared: Gl | null | undefined

/** One WebGL2 canvas for every card, made on first use; null if the browser has no WebGL2. */
function webgl(): Gl | null {
  if (shared !== undefined) return shared
  shared = null
  if (typeof OffscreenCanvas === 'undefined') return null
  const canvas = new OffscreenCanvas(1, 1)
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true })
  if (!gl) return null
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'Pattern shader failed')
    gl.attachShader(program, shader)
  }
  gl.bindAttribLocation(program, 0, 'a')
  gl.linkProgram(program)
  gl.useProgram(program)
  // One triangle that covers the whole canvas.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  shared = { canvas, gl, uniform: (name) => gl.getUniformLocation(program, name) }
  return shared
}

/** Two numbers from 0 to 1 and an offset into the noise, the same for the same seed. */
function fromSeed(seed: number): number[] {
  // mulberry32: a tiny repeatable random number generator.
  let s = seed >>> 0
  return Array.from({ length: 4 }, () => {
    s = (s + 0x6d2b79f5) >>> 0
    let x = Math.imul(s ^ (s >>> 15), s | 1)
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
    return ((x ^ (x >>> 14)) >>> 0) / 2 ** 32
  })
}

const rgbCache = new Map<string, number[]>()

/** Any CSS colour as red, green and blue from 0 to 1, read back from a 1 px canvas. */
function rgb(color: string): number[] {
  let value = rgbCache.get(color)
  if (!value) {
    const ctx = new OffscreenCanvas(1, 1).getContext('2d')!
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 1, 1)
    value = [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((v) => v / 255)
    rgbCache.set(color, value)
  }
  return value
}

/** Draws the pattern over what is already on the card, lightening it ("screen"), in the given colours. */
export function drawPattern(ctx: Ctx, pattern: Pattern, colors: string[], W: number, H: number, localT: number): void {
  if (pattern.kind === 'none' || pattern.opacity === 0) return
  const g = webgl()
  if (!g) return
  const { canvas, gl, uniform } = g
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W
    canvas.height = H
  }
  gl.viewport(0, 0, W, H)
  const [r1, r2, o1, o2] = fromSeed(pattern.seed)
  gl.uniform2f(uniform('res'), W, H)
  gl.uniform1f(uniform('t'), localT * SPEED[pattern.speed])
  gl.uniform1i(uniform('kind'), KINDS[pattern.kind])
  gl.uniform2f(uniform('rnd'), r1, r2)
  gl.uniform2f(uniform('offset'), o1 * 100, o2 * 100)
  gl.uniform3fv(uniform('pal[0]'), [0, 1, 2, 3].flatMap((i) => rgb(colors[i % colors.length])))
  gl.uniform1i(uniform('n'), colors.length)
  gl.drawArrays(gl.TRIANGLES, 0, 3)

  ctx.save()
  ctx.globalAlpha *= pattern.opacity
  ctx.globalCompositeOperation = 'screen'
  ctx.drawImage(canvas, 0, 0)
  ctx.restore()
}
