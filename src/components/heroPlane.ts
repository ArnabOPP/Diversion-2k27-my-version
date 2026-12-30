// The airliner over the city before the opening of the hero starts, in real 3D. It climbs away from the skyline, turns
// towards the visitor and passes overhead, again and again, until the page is scrolled
import {
  AdditiveBlending, BufferGeometry, CanvasTexture, CatmullRomCurve3, DirectionalLight, DoubleSide, EquirectangularReflectionMapping, HemisphereLight,
  Float32BufferAttribute, Fog, Group, Matrix4, Mesh, MeshBasicMaterial, NeutralToneMapping, PerspectiveCamera, PMREMGenerator, Scene,
  Sprite, SpriteMaterial, SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three'
import { createAirliner } from './planeModel'

const FLIGHT = 10 // seconds of one pass
const PAUSE = 0.4
const FIRST = 0.12 // of the way it has already come when the page opens
const VIEW = 32 // degrees from top to bottom
const MAX_DPR = 2

// Where it flies: place on the screen (-1 to 1, as seen on a laptop) and distance. The last one is past the edge
const ROUTE: [number, number, number][] = [
  [0.84, 0.03, 700], [0.73, 0.17, 510], [0.56, 0.33, 360], [0.34, 0.44, 250], [-0.02, 0.48, 180], [-0.5, 0.48, 142], [-1.05, 0.55, 122], [-1.5, 0.66, 116],
]
const TRAIL = 60 // pieces of each vapour trail
const TRAIL_LENGTH = 0.3 // of the route

// The sky of the picture, as the plane reflects it: violet above, pink, the glow of the horizon, the dark city below
function sky() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1024, height: 512 })
  const pen = canvas.getContext('2d')!
  const air = pen.createLinearGradient(0, 0, 0, 512)
  for (const [at, colour] of [[0, '#5b78ff'], [0.22, '#8f8bff'], [0.36, '#e3a6ff'], [0.46, '#ffd3e6'], [0.5, '#fff0d8'], [0.53, '#a884e6'], [0.7, '#6a55c4'], [1, '#3a2c86']] as const) air.addColorStop(at, colour)
  pen.fillStyle = air
  pen.fillRect(0, 0, 1024, 512)
  const texture = new CanvasTexture(canvas)
  texture.mapping = EquirectangularReflectionMapping
  texture.colorSpace = SRGBColorSpace
  return texture
}

function glow() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 64 })
  const pen = canvas.getContext('2d')!
  const fade = pen.createRadialGradient(32, 32, 0, 32, 32, 32)
  fade.addColorStop(0, 'rgb(255 255 255)')
  fade.addColorStop(0.18, 'rgb(255 255 255 / 0.65)')
  fade.addColorStop(1, 'rgb(255 255 255 / 0)')
  pen.fillStyle = fade
  pen.fillRect(0, 0, 64, 64)
  return new CanvasTexture(canvas)
}

export function createPlane(canvas: HTMLCanvasElement) {
  const small = window.matchMedia('(max-width: 800px), (max-height: 500px)').matches // phones: less to draw
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.toneMapping = NeutralToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  const scene = new Scene()
  const air = new PMREMGenerator(renderer)
  scene.environment = air.fromEquirectangular(sky()).texture
  scene.environmentIntensity = 0.95
  scene.fog = new Fog('#cfa9f2', 170, 1500) // far away it takes the colour of the haze
  const camera = new PerspectiveCamera(VIEW, 1, 1, 2000)

  const plane = createAirliner(small ? 0.5 : 1)
  const ship = new Group() // the plane with its lights
  ship.add(plane)
  scene.add(ship)

  // The low sun, on the left like in the picture, and a little in front so that the side we see is lit
  const sun = new DirectionalLight('#ffd0a0', 3.4)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(small ? 512 : 1024)
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 140 })
  sun.shadow.normalBias = 0.12
  scene.add(sun, sun.target, new HemisphereLight('#efe0ff', '#c9a8f0', 1.3)) // and the light of the whole sky and the river
  const SUN = new Vector3(-0.62, 0.42, 0.66).normalize()

  const spot = glow()
  const light = (colour: string, x: number, y: number, z: number, size: number) => {
    const made = new Sprite(new SpriteMaterial({ map: spot, color: colour, blending: AdditiveBlending, depthWrite: false, fog: false, transparent: true }))
    made.position.set(x, y, z)
    made.scale.setScalar(size)
    ship.add(made)
    return made
  }
  light('#ff2a4a', 17.9, 1.2, -5.2, 2.2)
  light('#2aff9a', -17.9, 1.2, -5.2, 2.2)
  const landing = [light('#fff2d0', 2.6, -0.9, 5.4, 3.4), light('#fff2d0', -2.6, -0.9, 5.4, 3.4)]
  const strobes = [light('#ffffff', 18, 1.4, -6.8, 6), light('#ffffff', -18, 1.4, -6.8, 6), light('#ffffff', 0, 2, -20.2, 4)]
  const beacon = light('#ff3b3b', 0, 2.3, 1, 3.2)

  // Two soft trails behind the engines, always flat towards the camera
  const trails = [5.75, -5.75].map((x) => {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(new Float32Array(TRAIL * 2 * 3), 3))
    geometry.setAttribute('color', new Float32BufferAttribute(new Float32Array(TRAIL * 2 * 4), 4))
    const uvs: number[] = []
    const index: number[] = []
    for (let i = 0; i < TRAIL; i++) {
      uvs.push(0.5, 0, 0.5, 1)
      if (i < TRAIL - 1) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
    }
    geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
    geometry.setIndex(index)
    const ribbon = new Mesh(geometry, new MeshBasicMaterial({ map: spot, vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide, fog: false }))
    ribbon.frustumCulled = false
    scene.add(ribbon)
    return { x, geometry }
  })

  let route = new CatmullRomCurve3([new Vector3(), new Vector3(0, 0, -1)])
  let size = ''
  function measure() {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight]
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
    if (!w || size === `${w} ${h} ${dpr}`) return
    size = `${w} ${h} ${dpr}`
    renderer.setPixelRatio(dpr)
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    const tall = Math.tan((VIEW * Math.PI) / 360)
    const back = Math.max(1, (1.78 / camera.aspect) ** 0.2) // a narrow screen keeps it further away, so it still fits
    route = new CatmullRomCurve3(
      ROUTE.map(([x, y, far]) => new Vector3(x * tall * camera.aspect * far * back, y * tall * far * back, -far * back)),
      false,
      'centripetal',
    )
    route.arcLengthDivisions = 400
  }

  const UP = new Vector3(0, 1, 0)
  const matrix = new Matrix4()
  // Place and attitude at a point of the route: it leans into the turn
  function pose(u: number) {
    const at = route.getPointAt(u)
    const ahead = route.getTangentAt(u)
    const [before, after] = [route.getTangentAt(Math.max(0, u - 0.03)), route.getTangentAt(Math.min(1, u + 0.03))]
    const bend = before.x * after.z - before.z * after.x
    const right = new Vector3().crossVectors(ahead, UP).normalize()
    const up = new Vector3().crossVectors(right, ahead).applyAxisAngle(ahead, Math.max(-0.2, Math.min(0.2, bend * 0.9)))
    const left = new Vector3().crossVectors(up, ahead)
    return { at, ahead, up, left }
  }

  let frame = 0
  let start = 0
  let ready = false
  const point = new Vector3()
  const across = new Vector3()

  function draw(now: number) {
    frame = requestAnimationFrame(draw)
    measure()
    const t = now / 1000
    // Behind the loading screen it only gets ready
    const waiting = !!canvas.closest('.hero-wait')
    if (waiting && ready) return void (start = 0)
    ready = true
    start ||= t - FIRST * FLIGHT
    const passed = (t - start) % (FLIGHT + PAUSE)
    const share = Math.min(1, passed / FLIGHT)
    const u = 1 - (1 - share) ** 1.7 // it is seen longest when it is near
    canvas.style.opacity = String(Math.min(1, share / 0.08, (1 - share) / 0.07))
    if (share >= 1) return renderer.clear()

    const { at, ahead, up, left } = pose(u)
    ship.position.copy(at)
    ship.quaternion.setFromRotationMatrix(matrix.makeBasis(left, up, ahead))
    ship.rotateZ(Math.sin(t * 0.9) * 0.012) // the air is never quite still
    sun.target.position.copy(at)
    sun.position.copy(at).addScaledVector(SUN, 70)

    const flash = (offset: number) => ((t + offset) % 1.25 < 0.07 ? 1 : 0)
    strobes.forEach((strobe, i) => (strobe.material.opacity = Math.max(flash(0), i < 2 ? flash(0.16) : 0)))
    beacon.material.opacity = flash(0.6)
    const facing = Math.max(0, ahead.dot(point.copy(at).negate().normalize())) // the beams point forwards
    landing.forEach((lamp) => {
      lamp.material.opacity = facing ** 2
      lamp.scale.setScalar(2 + facing ** 4 * 5)
    })

    const path = Array.from({ length: TRAIL }, (_, i) => pose(Math.max(0, u - (i / (TRAIL - 1)) * TRAIL_LENGTH)))
    for (const { x, geometry } of trails) {
      const [place, colour] = [geometry.attributes.position, geometry.attributes.color]
      for (let i = 0; i < TRAIL; i++) {
        const old = i / (TRAIL - 1)
        const { at: spotAt, ahead: way, up: over, left: side } = path[i]
        point.copy(spotAt).addScaledVector(side, x * (1 - old * 0.25)).addScaledVector(over, -2.3).addScaledVector(way, -1)
        across.crossVectors(way, point).normalize().multiplyScalar(0.7 + old * 5.5)
        place.setXYZ(i * 2, point.x + across.x, point.y + across.y, point.z + across.z)
        place.setXYZ(i * 2 + 1, point.x - across.x, point.y - across.y, point.z - across.z)
        const alpha = Math.min(1, old * 14) * (1 - old) ** 1.4 * 0.6 * (u - old * TRAIL_LENGTH > 0 ? 1 : 0)
        for (const k of [0, 1]) colour.setXYZW(i * 2 + k, 1, 0.86, 0.95, alpha)
      }
      place.needsUpdate = colour.needsUpdate = true
    }
    renderer.render(scene, camera)
  }

  return {
    // Stops completely while it cannot be seen
    fly(on: boolean) {
      if (on === frame > 0) return
      cancelAnimationFrame(frame)
      frame = on ? requestAnimationFrame(draw) : 0
      if (!on) start = 0 // it sets off again from the same place
    },
    close() {
      cancelAnimationFrame(frame)
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
