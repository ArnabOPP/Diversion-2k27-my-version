// The 3D part of the hero story, drawn with WebGL on a canvas over the whole screen: the pictures as thick stickers,
// cut into slats that flip over to the next picture, among small lights that drift past the camera

export interface Sticker {
  picture: number
  behind: number // the picture on the back, which the slats can flip over to. Either may not exist (nothing there)
  x: number // its middle, in CSS pixels
  y: number
  yaw: number // radians
  pitch: number
  back: number // how far it has moved away from the camera, in picture sizes
  upright: boolean // slats from top to bottom instead of from side to side
  slat: (place: number) => number // the angle of the slat at this place: 0 is the top or the left edge, 1 the other end
}

export interface Frame {
  width: number // of the canvas, in CSS pixels
  height: number
  size: number // of the square pictures
  travel: number // how far the lights have come, in screens scrolled
  sticker: Sticker
}

export const SLATS = 18
const LAYERS = 12 // drawn behind each other they make the sticker thick
const THICKNESS = 0.034 // in picture sizes
const CAMERA = 2.1 // distance to the picture, in picture sizes
const LIGHTS = 80
const TEXTURE_SIZES = [1024, 1600, 2400, 3840] // the pictures are scaled to the first one that is big enough
const MAX_PIXELS = 9e6 // of the canvas: a full 4K screen

const PICTURE_VERTEX = `#version 300 es
in vec2 corner;
uniform vec4 slat; // top and bottom (or left and right) edge, 0 to 1, angle, depth of the layer
uniform float cap; // 0: a face; 1 or -1: the cut edge at the top or the bottom of the slat
uniform float flip, upright;
uniform float size, thick, back, camera;
uniform vec2 turn, centre, screen;
out vec2 uv;
void main() {
  float middle = 0.5 - (slat.x + slat.y) / 2.0, tall = slat.y - slat.x;
  float y = (0.5 - corner.y) * tall, z = slat.w;
  float v = flip > 0.5 ? slat.y - corner.y * tall : slat.x + corner.y * tall;
  if (cap != 0.0) {
    y = cap * tall / 2.0;
    z = (corner.y - 0.5) * thick;
    v = (cap > 0.0) != (flip > 0.5) ? slat.x : slat.y;
  }
  uv = vec2(corner.x, v);
  float c = cos(slat.z), s = sin(slat.z);
  vec3 p = vec3(corner.x - 0.5, middle + y * c - z * s, y * s + z * c);
  if (upright > 0.5) { uv = uv.yx; p = vec3(-p.y, -p.x, p.z); }
  c = cos(turn.y); s = sin(turn.y);
  p = vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c);
  c = cos(turn.x); s = sin(turn.x);
  p = vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s);
  float w = (camera + back - p.z) / camera;
  gl_Position = vec4((p.xy * size + centre * w) * 2.0 / screen, 0.0, w);
}`

const PICTURE_FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D picture;
uniform vec4 edge; // colour of the sides; its alpha is 0 for the picture itself
uniform float light, gloss;
out vec4 colour;
void main() {
  vec4 c = texture(picture, uv);
  if (edge.a > 0.0) { colour = vec4(edge.rgb, 1.0) * smoothstep(0.3, 0.7, c.a); return; }
  float shine = smoothstep(0.16, 0.0, abs(uv.x + uv.y * 0.45 - gloss)) * 0.2;
  colour = vec4(min(c.rgb * light + shine * c.a, c.a), c.a);
}`

const LIGHT_VERTEX = `#version 300 es
in vec4 spot; // place, and a random number
uniform vec2 screen;
uniform float travel, front, unit;
out vec4 tint;
void main() {
  float z = fract(spot.z + travel * 0.16); // 0: far away, 1: at the camera
  float w = mix(3.2, 0.32, z);
  bool here = (w < 1.0) == (front > 0.5);
  gl_Position = here ? vec4(spot.xy * 1.7, 0.0, w) : vec4(2.0, 2.0, 0.0, 1.0);
  gl_PointSize = clamp(unit * (5.0 + spot.w * 6.0) / w, 3.0, 64.0);
  vec3 c = spot.w < 0.4 ? vec3(1.0, 0.82, 0.56) : spot.w < 0.7 ? vec3(0.97, 0.66, 0.79) : vec3(0.72, 0.64, 1.0);
  tint = vec4(c, smoothstep(0.0, 0.15, z) * smoothstep(1.0, 0.8, z) * mix(1.0, 0.42, smoothstep(1.2, 0.5, w)));
}`

const LIGHT_FRAGMENT = `#version 300 es
precision mediump float;
in vec4 tint;
out vec4 colour;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = (smoothstep(1.0, 0.0, d) * 0.6 + smoothstep(0.45, 0.2, d) * 0.4) * tint.a;
  colour = vec4(tint.rgb * a, a * 0.4);
}`

export function createStoryScene(canvas: HTMLCanvasElement, pictures: string[]) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true })
  if (!context) return null
  const gl = context
  const images = pictures.map((src) => Object.assign(new Image(), { src }))
  let textures: (WebGLTexture | null)[] = []
  let textureSize = 0
  let version = 0 // goes up when there is something new to draw
  let closed = false

  function program(vertex: string, fragment: string) {
    const made = gl.createProgram()
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(made, shader)
    }
    gl.bindAttribLocation(made, 0, vertex === LIGHT_VERTEX ? 'spot' : 'corner')
    gl.linkProgram(made)
    const places = new Map<string, WebGLUniformLocation | null>()
    const at = (name: string) => {
      if (!places.has(name)) places.set(name, gl.getUniformLocation(made, name))
      return places.get(name)!
    }
    return { made, at }
  }

  function buffer(data: number[]) {
    const made = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, made)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW)
    return made
  }

  function setup() {
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.enableVertexAttribArray(0)
    // a fixed scatter: every visit gets the same lights
    const scatter = (i: number, k: number) => (Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1
    const spots = Array.from({ length: LIGHTS }, (_, i) => [scatter(i, 1), scatter(i, 2), Math.abs(scatter(i, 3)), Math.abs(scatter(i, 4))])
    return {
      picture: program(PICTURE_VERTEX, PICTURE_FRAGMENT),
      light: program(LIGHT_VERTEX, LIGHT_FRAGMENT),
      corners: buffer([0, 0, 1, 0, 0, 1, 1, 1]),
      spots: buffer(spots.flat()),
    }
  }
  let tools = setup()

  // Scales the pictures down in the background and hands them to the graphics card one by one
  function load(size: number) {
    textureSize = size
    images.forEach(async (image, i) => {
      try {
        await image.decode()
        const side = Math.min(size, image.naturalWidth)
        const bitmap = await createImageBitmap(image, { resizeWidth: side, resizeHeight: side, resizeQuality: 'high', premultiplyAlpha: 'premultiply' })
        if (closed || size !== textureSize || gl.isContextLost()) return bitmap.close()
        const texture = gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D, texture)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap)
        gl.generateMipmap(gl.TEXTURE_2D)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        const sharper = gl.getExtension('EXT_texture_filter_anisotropic')
        if (sharper) gl.texParameteri(gl.TEXTURE_2D, sharper.TEXTURE_MAX_ANISOTROPY_EXT, 4)
        bitmap.close()
        if (textures[i]) gl.deleteTexture(textures[i])
        textures[i] = texture
        version++
      } catch {
        // the picture could not be loaded: the story goes on without it
      }
    })
  }

  const lost = (event: Event) => event.preventDefault() // so that the browser gives it back
  const restored = () => {
    textures = []
    tools = setup()
    load(textureSize)
    version++
  }
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', restored)

  function drawLights(f: Frame, dpr: number, front: boolean) {
    const { made, at } = tools.light
    gl.useProgram(made)
    gl.bindBuffer(gl.ARRAY_BUFFER, tools.spots)
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0)
    gl.uniform1f(at('travel'), f.travel)
    gl.uniform1f(at('front'), front ? 1 : 0)
    gl.uniform1f(at('unit'), dpr * Math.max(0.8, Math.min(1.6, f.height / 810)))
    gl.drawArrays(gl.POINTS, 0, f.width < 800 ? LIGHTS / 2 : LIGHTS)
  }

  function drawSticker(f: Frame, o: Sticker) {
    const { made, at } = tools.picture
    gl.useProgram(made)
    gl.bindBuffer(gl.ARRAY_BUFFER, tools.corners)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.uniform1f(at('size'), f.size)
    gl.uniform1f(at('thick'), THICKNESS)
    gl.uniform1f(at('back'), o.back)
    gl.uniform1f(at('upright'), o.upright ? 1 : 0)
    gl.uniform1f(at('camera'), CAMERA)
    gl.uniform2f(at('turn'), o.yaw, o.pitch)
    gl.uniform2f(at('centre'), o.x - f.width / 2, f.height / 2 - o.y)
    gl.uniform2f(at('screen'), f.width, f.height)
    gl.uniform1f(at('gloss'), 0.72 - o.yaw * 3.4)

    // Slats that lie still are joined into one piece, so no seams show
    const pieces: { top: number; bottom: number; angle: number }[] = []
    for (let i = 0; i < SLATS; i++) {
      const angle = o.slat((i + 0.5) / SLATS)
      const before = pieces[pieces.length - 1]
      if (before && before.angle === angle && (angle === 0 || Math.abs(angle) === Math.PI)) before.bottom = (i + 1) / SLATS
      else pieces.push({ top: i / SLATS, bottom: (i + 1) / SLATS, angle })
    }
    // From the outside in: a slat that sticks out hides its neighbour on the outside
    pieces.sort((a, b) => Math.abs(b.top + b.bottom - 1) - Math.abs(a.top + a.bottom - 1))

    for (const { top, bottom, angle } of pieces) {
      // Which side the camera sees, given that it looks at the middle of the sticker
      const lean = o.upright ? o.yaw : o.pitch
      const tilt = angle + lean
      const place = 0.5 - (top + bottom) / 2
      const [aside, ahead] = [place * Math.cos(lean), CAMERA + o.back - place * Math.sin(lean)]
      const flipped = Math.sin(tilt) * aside + Math.cos(tilt) * ahead < 0
      const texture = textures[flipped ? o.behind : o.picture]
      if (!texture) continue
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.uniform1f(at('flip'), flipped ? 1 : 0)
      gl.uniform1f(at('cap'), 0)
      const outward = flipped ? -1 : 1
      for (let layer = 0; layer < LAYERS; layer++) {
        const k = layer / (LAYERS - 1) // 0: at the back, 1: the picture
        gl.uniform4f(at('slat'), top, bottom, angle, outward * (k - 0.5) * THICKNESS)
        if (layer < LAYERS - 1) gl.uniform4f(at('edge'), 0.2 + 0.3 * k, 0.14 + 0.25 * k, 0.5 + 0.32 * k, 1)
        else gl.uniform4f(at('edge'), 0, 0, 0, 0)
        gl.uniform1f(at('light'), 0.45 + 0.57 * Math.abs(Math.cos(tilt)) * Math.cos((o.upright ? o.pitch : o.yaw) * 0.6))
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }
      if (angle !== 0 && Math.abs(angle) !== Math.PI) {
        gl.uniform1f(at('cap'), Math.sin(tilt) * ahead - Math.cos(tilt) * aside > 0 ? 1 : -1)
        gl.uniform4f(at('slat'), top, bottom, angle, 0)
        gl.uniform4f(at('edge'), 0.62, 0.52, 0.95, 1)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }
    }
  }

  return {
    get version() {
      return version
    },
    draw(f: Frame) {
      if (gl.isContextLost()) return
      const dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(MAX_PIXELS / (f.width * f.height)))
      const [w, h] = [Math.round(f.width * dpr), Math.round(f.height * dpr)]
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      const needed = TEXTURE_SIZES.find((size) => size >= f.size * dpr) ?? TEXTURE_SIZES[TEXTURE_SIZES.length - 1]
      if (needed > textureSize) load(needed)
      gl.viewport(0, 0, w, h)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      drawLights(f, dpr, false)
      drawSticker(f, f.sticker)
      drawLights(f, dpr, true)
    },
    close() {
      closed = true
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restored)
      textures.forEach((texture) => texture && gl.deleteTexture(texture))
      gl.deleteBuffer(tools.corners)
      gl.deleteBuffer(tools.spots)
      gl.deleteProgram(tools.picture.made)
      gl.deleteProgram(tools.light.made)
    },
  }
}
