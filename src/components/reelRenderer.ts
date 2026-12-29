// Draws the About photo column on a canvas with WebGL: black-and-white photos that bend with the scroll speed, and a
// liquid trail behind the pointer that shows their real colours (and glows in sunset colours between them)

export const TRAIL = 24 // points along the trail

const CELL_W = 960 // each photo is cropped to this size and packed into one texture, two per row
const CELL_H = 640
const COLS = 2

export interface ReelPhoto {
  file: string
  focus: number // which part of a tall photo to keep: 0 = top, 1 = bottom
}

export interface ReelFrame {
  width: number // everything in canvas pixels
  height: number
  centerX: number
  halfWidth: number
  photoHeight: number
  pitch: number // from one photo's middle to the next one's
  position: number // how far the column has moved
  bend: number // above 0 the ends get wider, below 0 narrower
  time: number // seconds
  trail: Float32Array // x, y, radius for each point
}

const VERTEX = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }`

const fragment = (count: number, rows: number) => `
precision highp float;
uniform vec2 size;
uniform vec4 column; // centre x, half width, photo height, pitch
uniform vec3 motion; // position, bend, time
uniform vec3 trail[${TRAIL}];
uniform sampler2D photos;

float blob(vec2 p) {
  float t = motion.z;
  float unit = size.y / 900.0;
  // slow waves push the outline in and out, so it looks liquid
  p += unit * 9.0 * vec2(sin(p.y / (62.0 * unit) + t * 1.7), cos(p.x / (71.0 * unit) - t * 1.4));
  p += unit * 4.0 * vec2(sin(p.y / (27.0 * unit) - t * 2.3), cos(p.x / (31.0 * unit) + t * 2.0));
  float d = 1e5;
  for (int i = 0; i < ${TRAIL - 1}; i++) {
    vec3 a = trail[i];
    vec3 b = trail[i + 1];
    if (a.z <= 0.5) continue;
    vec2 pa = p - a.xy;
    vec2 ba = b.xy - a.xy;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
    d = min(d, length(pa - ba * h) - mix(a.z, b.z, h));
  }
  return clamp(0.5 - d / 2.0, 0.0, 1.0);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  float mid = size.y * 0.5;
  float v = (p.y - mid) / mid;
  float halfWidth = column.y * (1.0 + motion.y * v * v);
  float across = (p.x - column.x) / halfWidth; // -1 to 1 over the photo
  float y = p.y - mid + motion.x;
  float index = floor(y / column.w + 0.5);
  float down = y - index * column.w;
  float inside = clamp((1.0 - abs(across)) * halfWidth + 0.5, 0.0, 1.0) * clamp(column.z * 0.5 - abs(down) + 0.5, 0.0, 1.0);
  inside *= step(-0.5, index) * step(index, ${count}.0 - 0.5); // nothing before the first photo or after the last

  float n = clamp(index, 0.0, ${count}.0 - 1.0);
  vec2 uv = clamp(vec2(across, down / (column.z * 0.5)) * 0.5 + 0.5, 0.002, 0.998);
  vec2 cell = vec2(mod(n, ${COLS}.0), floor(n / ${COLS}.0));
  vec3 real = texture2D(photos, (cell + uv) / vec2(${COLS}.0, ${rows}.0)).rgb;

  float light = smoothstep(0.04, 0.92, dot(real, vec3(0.299, 0.587, 0.114)));
  vec3 plain = mix(vec3(0.045, 0.047, 0.125), vec3(0.93, 0.91, 0.97), light); // navy to pale lavender

  float wet = blob(p);
  float wave = 0.5 + 0.5 * sin(p.x / size.y * 5.0 + p.y / size.y * 3.5 + motion.z * 0.8);
  // deep enough for the white words to stay readable on top
  vec3 plum = vec3(0.33, 0.19, 0.40);
  vec3 pink = vec3(0.60, 0.31, 0.50);
  vec3 peach = vec3(0.78, 0.43, 0.55);
  vec3 glow = wave < 0.6 ? mix(plum, pink, wave / 0.6) : mix(pink, peach, (wave - 0.6) / 0.4);

  vec3 color = mix(glow, mix(plain, real, wet), inside);
  float alpha = max(inside, wet);
  gl_FragColor = vec4(color * alpha, alpha);
}`

export function createReel(canvas: HTMLCanvasElement, photos: ReelPhoto[]) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true })
  if (!gl) return null

  const rows = Math.ceil(photos.length / COLS)
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment(photos.length, rows)],
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)

  // one triangle that covers the whole canvas
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const corner = gl.getAttribLocation(program, 'a')
  gl.enableVertexAttribArray(corner)
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)

  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, CELL_W * COLS, CELL_H * rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
  const cell = document.createElement('canvas')
  cell.width = CELL_W
  cell.height = CELL_H
  const pen = cell.getContext('2d')!
  const store = (i: number) =>
    gl.texSubImage2D(gl.TEXTURE_2D, 0, (i % COLS) * CELL_W, Math.floor(i / COLS) * CELL_H, gl.RGBA, gl.UNSIGNED_BYTE, cell)
  pen.fillStyle = '#2a3062' // until a photo has loaded
  pen.fillRect(0, 0, CELL_W, CELL_H)
  photos.forEach((_, i) => store(i))

  const load = () =>
    photos.forEach((photo, i) => {
      const img = new Image()
      img.onload = () => {
        // the largest 3:2 piece
        const scale = Math.max(CELL_W / img.width, CELL_H / img.height)
        const w = CELL_W / scale
        const h = CELL_H / scale
        pen.drawImage(img, (img.width - w) / 2, (img.height - h) * photo.focus, w, h, 0, 0, CELL_W, CELL_H)
        store(i)
      }
      img.src = photo.file
    })

  const at = (name: string) => gl.getUniformLocation(program, name)
  const [size, column, motion, trail] = [at('size'), at('column'), at('motion'), at('trail')]

  const draw = (f: ReelFrame) => {
    if (canvas.width !== f.width || canvas.height !== f.height) {
      canvas.width = f.width
      canvas.height = f.height
    }
    gl.viewport(0, 0, f.width, f.height)
    gl.uniform2f(size, f.width, f.height)
    gl.uniform4f(column, f.centerX, f.halfWidth, f.photoHeight, f.pitch)
    gl.uniform3f(motion, f.position, f.bend, f.time)
    gl.uniform3fv(trail, f.trail)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  return { draw, load }
}
