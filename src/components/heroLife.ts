// The hero picture comes alive before the opening starts: its own boat sails, its own birds fly and its river flows, in
// an endless loop. With the first scroll it dissolves into the still picture. The parts were cut out of `hero bg.png`:
//   hero-river.webp       the strip with the river, without the boat and the railing
//   hero-river-mask.webp  red: where that strip is drawn, green: the railing in front of it
//   hero-life.webp        the birds, the sky behind each of them, and the boat

export interface Camera {
  width: number // of the screen
  height: number
  lookX: number // see heroOpening.ts
  lookY: number
  zoom: number
  turn: number
  slice: number
  home: readonly [zoom: number, slice: number] // of the first screen
}

const PICTURE = [4269, 2400] as const
const STRIP = [213, 1812, 3416, 290] as const // x, y, width and height in the picture
const MAX_DPR = 2

// Birds: place of the cut-out in hero-life.webp and in the picture, its body (0 to 1), and how it flies
interface Bird { cell: number[]; at: number[]; body: number[]; speed: number; height: number; beat: number; size?: number; ahead?: number }
const BIRDS: Bird[] = [
  { cell: [6, 6, 145, 86], at: [1861, 888], body: [0.46, 0.66], speed: -95, height: 860, beat: 5.2 },
  { cell: [157, 6, 128, 91], at: [2032, 1234], body: [0.52, 0.63], speed: 80, height: 1130, beat: 6 },
  { cell: [291, 6, 128, 77], at: [538, 1325], body: [0.49, 0.55], speed: -70, height: 1240, beat: 6.4 },
  { cell: [425, 6, 102, 67], at: [2536, 1397], body: [0.5, 0.56], speed: 62, height: 1290, beat: 7.2 },
  // two companions, a little behind the first ones
  { cell: [291, 6, 128, 77], at: [2110, 975], body: [0.49, 0.55], speed: -95, height: 950, beat: 6.1, size: 0.75, ahead: 1 },
  { cell: [425, 6, 102, 67], at: [1890, 1290], body: [0.5, 0.56], speed: 80, height: 1185, beat: 6.9, size: 0.9, ahead: 1 },
]
const SKIES = [[6, 103, 145, 86], [157, 103, 128, 91], [291, 103, 128, 77], [425, 103, 102, 67]]

const BOAT = { cell: [6, 200, 324, 103], keel: 0.75 } // keel: where it touches the water (0 to 1)
const BOATS = [
  { x: 2330, keel: 1876, size: 0.5, speed: -42 }, // far away, the other way
  { x: 1409, keel: 1899, size: 1, speed: 85 }, // the one of the picture, from its own place
]

const VERTEX = `
attribute vec2 corner;
uniform vec4 box;     // in the picture
uniform vec4 lens;    // left, top, picture size on the screen, zoom
uniform vec4 view;    // screen width and height, shift
uniform vec2 turn;    // sine, cosine
varying vec2 at;      // 0 to 1 in the box
varying vec2 spot;    // in the picture
void main() {
  at = corner;
  spot = box.xy + corner * box.zw;
  vec2 p = (lens.xy + spot * lens.z) * lens.w;
  float w = 1.0 + p.x * turn.x / (view.y * 1.6);
  gl_Position = vec4((p.x * turn.y - view.z * w) / view.x * 2.0, -(p.y - view.w * w) / view.y * 2.0, 0.0, w);
}`

const RIVER = `
precision highp float;
varying vec2 at;
varying vec2 spot;
uniform sampler2D river;
uniform sampler2D mask;
uniform float time;
uniform float alpha;
float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  vec4 where = texture2D(mask, at);
  float bank = 1866.0 + clamp((spot.x - 2220.0) / 1195.0, 0.0, 1.0) * 23.0;
  float water = smoothstep(0.0, 3.0, spot.y - bank);
  float near = clamp((spot.y - bank) / 222.0, 0.0, 1.0); // 0 at the far bank, 1 at the railing
  float size = 0.22 + near;                                          // of the waves
  vec2 wave = vec2(spot.x / (120.0 * size), log(size) * 13.0);
  // the current carries the painted water along: two copies take turns, so it never ends
  float drift = time * 0.3;
  float a = fract(drift), b = fract(drift + 0.5);
  vec2 ripple = vec2(noise(wave + vec2(-time * 0.9, time * 0.5)) - 0.5, noise(wave * 1.3 + vec2(-time * 1.1, 9.0 - time * 0.4)) - 0.5);
  vec2 bend = ripple * vec2(0.008, 0.045) * (0.1 + near) * water;
  vec2 flow = vec2(0.021 * (0.15 + near) * water, 0.0);
  vec3 colour = mix(texture2D(river, at + bend - flow * (a - 0.5)).rgb, texture2D(river, at + bend - flow * (b - 0.5)).rgb, abs(a * 2.0 - 1.0));
  // crests and troughs that run with it
  float crest = noise(vec2(wave.x * 0.7 - time * 1.1, wave.y * 1.6 + time * 0.25)) * 0.6 + noise(vec2(wave.x * 1.7 - time * 1.7, wave.y * 3.1)) * 0.4;
  float edge = water * smoothstep(0.0, 0.12, near);
  colour = mix(colour, vec3(0.62, 0.5, 1.0), smoothstep(0.48, 0.8, crest) * 0.5 * edge);
  colour = mix(colour, vec3(1.0, 0.95, 0.93), smoothstep(0.48, 0.2, crest) * 0.5 * edge);
  // sparkles, most of them under the sun
  float sun = exp(-pow((spot.x - 1217.0) / 210.0, 2.0));
  float glint = noise(vec2(wave.x * 2.4 - time * 1.3, wave.y * 3.6)) * noise(vec2(wave.x * 1.7 + time * 0.9, wave.y * 3.0 + 7.0 - time));
  colour += vec3(1.0, 0.88, 0.62) * smoothstep(0.4, 0.66, glint) * (0.3 + sun * 0.7) * edge;
  float seen = where.r * alpha;
  gl_FragColor = vec4(min(colour, 1.0) * seen, seen);
}`

const SPRITE = `
precision highp float;
varying vec2 at;
varying vec2 spot;
uniform sampler2D life;
uniform sampler2D mask;
uniform vec4 cell;   // in hero-life.webp, 0 to 1
uniform vec4 strip;
uniform vec3 wing;   // body and beat of the wings
uniform vec3 look;   // mirrored, room above and below, reflection
uniform float time;
uniform float alpha;
void main() {
  vec2 p = vec2(mix(at.x, 1.0 - at.x, look.x), (at.y - 0.5) * (1.0 + look.y * 2.0) + 0.5);
  float seen = alpha;
  if (look.z > 0.0) { // upside down in the water
    seen *= 0.42 * (1.0 - at.y);
    p.x += sin(spot.y * 0.55 - time * 3.0) * 0.012 * (0.3 + at.y);
    p.y = look.z * (1.0 - at.y);
  }
  float reach = abs(p.x - wing.x);
  p.y -= wing.z * pow(reach * 2.0, 1.35) * 0.5;
  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) discard;
  vec2 m = (spot - strip.xy) / strip.zw;
  if (m.x > 0.0 && m.x < 1.0 && m.y > 0.0 && m.y < 1.0) seen *= 1.0 - texture2D(mask, m).g; // behind the railing
  gl_FragColor = texture2D(life, cell.xy + p * cell.zw) * seen;
}`

const wrap = (v: number, from: number, to: number) => from + ((((v - from) % (to - from)) + (to - from)) % (to - from))

export function createLife(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false })
  let camera: Camera | null = null
  let strength = 0
  let frame = 0
  let start = 0
  let closed = false
  let paint: ((t: number) => void) | null = null

  function build(gl: WebGLRenderingContext, pictures: HTMLImageElement[]) {
    const program = (fragment: string) => {
      const made = gl.createProgram()
      for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]] as const) {
        const shader = gl.createShader(type)!
        gl.shaderSource(shader, source)
        gl.compileShader(shader)
        gl.attachShader(made, shader)
      }
      gl.bindAttribLocation(made, 0, 'corner')
      gl.linkProgram(made)
      if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(made) ?? 'hero river')
      const places = new Map<string, WebGLUniformLocation | null>()
      const set = (name: string, ...v: number[]) => {
        if (!places.has(name)) places.set(name, gl.getUniformLocation(made, name))
        const place = places.get(name)!
        if (v.length === 1) gl.uniform1f(place, v[0])
        else if (v.length === 2) gl.uniform2f(place, v[0], v[1])
        else if (v.length === 3) gl.uniform3f(place, v[0], v[1], v[2])
        else gl.uniform4f(place, v[0], v[1], v[2], v[3])
      }
      gl.useProgram(made)
      ;['river', 'mask', 'life'].forEach((name, i) => gl.uniform1i(gl.getUniformLocation(made, name), i))
      return { made, set }
    }
    const [river, sprite] = [program(RIVER), program(SPRITE)]
    const { width: sheetW, height: sheetH } = pictures[2]
    pictures.forEach((picture, i) => {
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, i === 2)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture)
      for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    })
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

    return (t: number) => {
      const { width, height, lookX, lookY, zoom, turn, slice, home } = camera!
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
      const [w, h] = [Math.round(width * dpr), Math.round(height * dpr)]
      if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h })
      gl.viewport(0, 0, w, h)
      gl.clear(gl.COLOR_BUFFER_BIT)

      // The same as `object-fit: cover` and the transform of the picture
      const fit = Math.max(width / PICTURE[0], height / PICTURE[1])
      const angle = (turn * Math.PI) / 180
      for (const { made, set } of [river, sprite]) {
        gl.useProgram(made)
        set('lens', ((width - PICTURE[0] * fit) * slice) / 100 - width / 2, (-PICTURE[1] * fit) / 2, fit, zoom)
        set('view', width, height, lookX * zoom * width, lookY * zoom * height)
        set('turn', Math.sin(angle), Math.cos(angle))
        set('time', t)
      }
      const place = (set: typeof river.set, x: number, y: number, wide: number, high: number) => {
        set('box', x, y, wide, high)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }
      // What the first screen shows of the picture: everything turns round just outside of it
      const half = width / 2 / home[0] / fit
      const middle = PICTURE[0] / 2 + (width / fit - PICTURE[0]) * (0.5 - home[1] / 100)
      const [from, to] = [middle - half, middle + half]

      gl.useProgram(river.made)
      // At the end the moving ones go first, and then the painted ones appear
      const [still, moving] = [Math.min(1, strength * 2), Math.max(0, strength * 2 - 1)]
      river.set('alpha', still)
      place(river.set, ...STRIP)

      gl.useProgram(sprite.made)
      const { set } = sprite
      set('strip', ...STRIP)
      const cut = ([x, y, wide, high]: number[]) => set('cell', x / sheetW, y / sheetH, wide / sheetW, high / sheetH)
      set('alpha', still)
      set('wing', 0.5, 0.5, 0)
      set('look', 0, 0, 0)
      SKIES.forEach((cell, i) => {
        cut(cell)
        place(set, BIRDS[i].at[0], BIRDS[i].at[1], cell[2], cell[3])
      })

      set('alpha', moving)
      for (const [i, boat] of BOATS.entries()) {
        const [wide, high] = [BOAT.cell[2] * boat.size, BOAT.cell[3] * boat.size]
        const x = wrap(boat.x + t * boat.speed, from - wide, to + 20)
        const keel = boat.keel + Math.sin(t * 1.3 + i * 2) * 1.6 * boat.size * Math.min(1, t)
        const mirrored = boat.speed < 0 ? 1 : 0
        cut(BOAT.cell)
        set('look', mirrored, 0, BOAT.keel)
        place(set, x, keel - 2, wide, high * 0.62)
        set('look', mirrored, 0, 0)
        place(set, x, keel - high * BOAT.keel, wide, high)
      }

      for (const [i, bird] of BIRDS.entries()) {
        const size = bird.size ?? 1
        const [wide, high] = [bird.cell[2] * size, bird.cell[3] * size]
        const x = wrap(bird.at[0] + t * bird.speed, from - wide * 1.5, to + wide / 2)
        const away = Math.min(1, t / 7)
        const y = bird.at[1] + (bird.height - bird.at[1]) * away * away * (3 - 2 * away) + (Math.sin(t * 0.7 + i * 2) - Math.sin(i * 2)) * 16
        // a few beats of the wings, then it glides
        const rest = 0.5 + 0.5 * Math.sin(t * 0.8 + i * 1.9)
        const effort = Math.min(1, t) * Math.min(1, Math.max(0.12, rest * 2.2 - 0.35))
        const beat = (0.42 - Math.cos(t * bird.beat + i) * 0.62) * effort
        cut(bird.cell)
        set('wing', bird.body[0], bird.body[1], beat)
        set('look', 0, 0.6, 0)
        set('alpha', moving * (bird.ahead ? Math.min(1, t / 1.5) : 1))
        place(set, x, y - high * 0.6 - beat * high * 0.12, wide, high * 2.2)
      }
    }
  }

  function draw(now: number) {
    frame = requestAnimationFrame(draw)
    if (!paint || !camera) return
    if (!start || canvas.closest('.hero-wait')) start = now // behind the loading screen it waits
    paint((now - start) / 1000)
  }

  const load = (src: string) => {
    const picture = new Image()
    picture.src = src
    return picture.decode().then(() => picture)
  }
  let asked = false
  const prepare = () => {
    if (asked || !gl) return
    asked = true
    Promise.all(['/hero-river.webp', '/hero-river-mask.webp', '/hero-life.webp'].map(load))
      .then((pictures) => {
        if (!closed) paint = build(gl, pictures)
      })
      .catch(() => {}) // the picture just stays still
  }

  return {
    // strength: 1 is all alive, 0 is the still picture, where it stops
    show(next: Camera, now: number) {
      camera = next
      strength = now
      canvas.style.visibility = now > 0 ? 'visible' : 'hidden'
      if (now > 0) prepare()
      if (now > 0 && !frame) frame = requestAnimationFrame(draw)
      if (now <= 0 && frame) {
        cancelAnimationFrame(frame)
        frame = 0
        start = 0
      }
    },
    close() {
      closed = true
      cancelAnimationFrame(frame)
    },
  }
}
