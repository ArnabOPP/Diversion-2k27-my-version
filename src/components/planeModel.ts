// A twin-engined airliner in Diversion's colours, 40 units long: the nose points to +z, the left wing to +x
import {
  BufferGeometry, CanvasTexture, CircleGeometry, Color, DoubleSide, Float32BufferAttribute, Group, LatheGeometry, Mesh,
  MeshStandardMaterial, SphereGeometry, SRGBColorSpace, Vector2,
} from 'three'

const INDIGO = '#241a52'
const PINK = '#d8347a'
const ORANGE = '#ff9a3c'
const FONT = "Pricedown, 'Bowlby One', Impact, sans-serif"

const LENGTH = 40
const RADIUS = 2.05
const smooth = (t: number) => t * t * (3 - 2 * t)
const mix = (a: number, b: number, t: number) => a + (b - a) * t

// The body at u (0: nose, 1: tail): how wide it is, how tall, and how high its middle lies
function body(u: number) {
  if (u < 0.15) {
    const t = u / 0.15
    return { wide: RADIUS * Math.pow(1 - (1 - t) ** 2.1, 0.58), high: RADIUS * Math.pow(1 - (1 - t) ** 2, 0.62), y: -0.55 * (1 - t) ** 1.7 }
  }
  if (u > 0.68) {
    const t = (u - 0.68) / 0.32
    const r = RADIUS * (1 - 0.87 * Math.pow(t, 1.65))
    return { wide: r, high: r, y: (RADIUS - r) * 0.72 }
  }
  return { wide: RADIUS, high: RADIUS, y: 0 }
}

function mesh(positions: number[], uvs: number[], index: number[], material: MeshStandardMaterial) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const made = new Mesh(geometry, material)
  made.castShadow = made.receiveShadow = true
  return made
}

function paper(width: number, height: number, draw: (pen: CanvasRenderingContext2D) => void) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height })
  draw(canvas.getContext('2d')!)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

// The paint of the body, rolled out: from the nose (left) to the tail, and around from the belly (bottom) up the left side,
// over the top (middle) and down the right side
const [PAINT_W, PAINT_H] = [4096, 1024]

function paintBody(pen: CanvasRenderingContext2D, lights: boolean) {
  const [W, H] = [PAINT_W, PAINT_H]
  const along = W / LENGTH // px per unit
  const around = H / (2 * Math.PI * RADIUS)
  if (lights) {
    pen.fillStyle = '#000'
    pen.fillRect(0, 0, W, H)
  } else {
    pen.fillStyle = '#f7f5fa'
    pen.fillRect(0, 0, W, H)
  }

  for (const side of [1, -1]) {
    pen.save()
    // up is up on both sides; on the right one the nose is on the other end
    if (side === 1) pen.translate(0, H * 0.75)
    else {
      pen.translate(W, H * 0.25)
      pen.rotate(Math.PI)
    }
    const x = (u: number) => (side === 1 ? u : 1 - u) * W
    const quarter = H / 4

    if (!lights) {
      // Sunset sweeping up over the rear
      const sweep = (from: number, colour: string | CanvasGradient) => {
        pen.fillStyle = colour
        pen.beginPath()
        pen.moveTo(x(from - 0.12), quarter)
        pen.bezierCurveTo(x(from + 0.02), quarter * 0.7, x(from + 0.06), -quarter * 0.2, x(from + 0.17), -quarter)
        pen.lineTo(x(1), -quarter)
        pen.lineTo(x(1), quarter)
        pen.fill()
      }
      sweep(0.6, ORANGE)
      sweep(0.625, PINK)
      const deep = pen.createLinearGradient(x(0.66), 0, x(1), 0)
      deep.addColorStop(0, '#7a2a86')
      deep.addColorStop(0.5, INDIGO)
      sweep(0.665, deep)
      // the belly
      pen.fillStyle = INDIGO
      pen.beginPath()
      pen.moveTo(x(0), quarter)
      pen.bezierCurveTo(x(0.08), quarter * 0.62, x(0.2), quarter * 0.6, x(0.7), quarter * 0.6)
      pen.lineTo(x(0.7), quarter)
      pen.fill()
      pen.fillStyle = PINK
      pen.beginPath()
      pen.moveTo(x(0.02), quarter * 0.86)
      pen.bezierCurveTo(x(0.09), quarter * 0.57, x(0.2), quarter * 0.54, x(0.6), quarter * 0.54)
      pen.lineTo(x(0.6), quarter * 0.605)
      pen.bezierCurveTo(x(0.2), quarter * 0.605, x(0.09), quarter * 0.64, x(0.02), quarter * 0.86)
      pen.fill()

      // The name, large
      pen.save()
      pen.translate(x(0.365), -quarter * 0.03)
      pen.scale(1, around / along)
      pen.fillStyle = INDIGO
      pen.font = `${along * 3.15}px ${FONT}`
      pen.textAlign = 'center'
      pen.textBaseline = 'middle'
      pen.fillText('DIVERSION', 0, 0, along * 17)
      pen.restore()

      // Seams of the panels, and the doors
      pen.strokeStyle = 'rgb(30 20 70 / 0.16)'
      pen.lineWidth = 2
      for (const u of [0.1, 0.21, 0.33, 0.45, 0.57, 0.69, 0.8]) {
        pen.beginPath()
        pen.moveTo(x(u), -quarter)
        pen.lineTo(x(u), quarter)
        pen.stroke()
      }
      pen.strokeStyle = 'rgb(30 20 70 / 0.5)'
      pen.lineWidth = 3
      for (const u of [0.125, 0.79]) {
        pen.beginPath()
        pen.roundRect(x(u) - along * 0.42, -around * 1.35, along * 0.84, around * 1.95, 12)
        pen.stroke()
      }
    }

    // Cabin windows
    for (let u = 0.15; u < 0.775; u += 0.0132) {
      if (Math.abs(u - 0.46) < 0.004) continue
      const lit = Math.sin(u * 3000) > -0.55
      if (lights && !lit) continue
      pen.fillStyle = lights ? '#ffca7a' : '#15122c'
      pen.beginPath()
      pen.roundRect(x(u) - along * 0.13, -around * 0.98, along * 0.26, around * 0.38, 9)
      pen.fill()
    }

    // The windscreen: three panes on each side
    if (!lights) {
      pen.fillStyle = '#0d0b1c'
      const pane = (points: number[][]) => {
        pen.beginPath()
        points.forEach(([u, v]) => pen.lineTo(x(u), -quarter * v))
        pen.fill()
      }
      pane([[0.0285, 0.985], [0.0285, 0.62], [0.046, 0.6], [0.0545, 0.985]])
      pane([[0.03, 0.59], [0.0375, 0.36], [0.0555, 0.36], [0.0475, 0.57]])
      pane([[0.041, 0.34], [0.0525, 0.24], [0.066, 0.3], [0.059, 0.35]])
    }
    pen.restore()
  }
}

function fuselage(detail: number) {
  const map = paper(PAINT_W * detail, PAINT_H * detail, (pen) => {
    pen.scale(detail, detail)
    paintBody(pen, false)
  })
  const glow = paper((PAINT_W * detail) / 2, (PAINT_H * detail) / 2, (pen) => {
    pen.scale(detail / 2, detail / 2)
    paintBody(pen, true)
  })
  const [rings, sides] = [110, 56]
  const [positions, uvs, index] = [[] as number[], [] as number[], [] as number[]]
  for (let i = 0; i <= rings; i++) {
    const u = (i / rings) ** 1.35 // closer together at the nose
    const { wide, high, y } = body(u)
    for (let j = 0; j <= sides; j++) {
      const turn = (j / sides) * Math.PI * 2
      positions.push(wide * Math.sin(turn), y - high * Math.cos(turn), LENGTH / 2 - u * LENGTH)
      uvs.push(u, j / sides)
      if (i < rings && j < sides) {
        const a = i * (sides + 1) + j
        const b = a + sides + 1
        index.push(a, b, a + 1, b, b + 1, a + 1)
      }
    }
  }
  return mesh(positions, uvs, index, new MeshStandardMaterial({ map, emissiveMap: glow, emissive: '#ffffff', emissiveIntensity: 0.9, roughness: 0.24, metalness: 0.08 }))
}

// A wing or a fin, stretched over cross-sections
interface Section { at: [number, number, number]; chord: number; thick: number; upright?: number } // at: its front edge; upright: 0 lies flat, 1 stands
function wing(sections: Section[], material: MeshStandardMaterial) {
  const points = 14
  const [positions, uvs, index] = [[] as number[], [] as number[], [] as number[]]
  const around = points * 2
  sections.forEach(({ at: [x, y, z], chord, thick, upright = 0 }, s) => {
    for (let i = 0; i <= around; i++) {
      const over = i <= points
      const c = over ? 1 - i / points : (i - points) / points
      const t = c * c * (3 - 2 * c) // closer together at both edges
      // the usual shape of a wing: round in front, sharp behind, flatter underneath
      const half = 5 * thick * (0.2969 * Math.sqrt(t) - 0.126 * t - 0.3516 * t ** 2 + 0.2843 * t ** 3 - 0.1036 * t ** 4) * chord
      const off = over ? half * 1.15 : -half * (upright ? 1.15 : 0.8)
      positions.push(x - off * upright, y + off * (1 - upright), z - t * chord)
      uvs.push(t, s / (sections.length - 1))
      if (s < sections.length - 1 && i < around) {
        const a = s * (around + 1) + i
        const b = a + around + 1
        index.push(a, b, a + 1, b, b + 1, a + 1)
      }
    }
  })
  material.side = DoubleSide
  return mesh(positions, uvs, index, material)
}

const mirrored = (sections: Section[]) => sections.map((s) => ({ ...s, at: [-s.at[0], s.at[1], s.at[2]] as [number, number, number], upright: s.upright && -s.upright }))

function lathe(profile: [number, number][], material: MeshStandardMaterial) {
  const made = new Mesh(new LatheGeometry(profile.map(([r, z]) => new Vector2(r, z)), 44), material)
  made.rotation.x = Math.PI / 2 // its axis from y to z
  made.castShadow = made.receiveShadow = true
  return made
}

function engine() {
  const group = new Group()
  const cowl = new MeshStandardMaterial({ color: INDIGO, roughness: 0.22, metalness: 0.15, side: DoubleSide })
  const metal = new MeshStandardMaterial({ color: '#e9e6f2', roughness: 0.18, metalness: 0.95, side: DoubleSide })
  const dark = new MeshStandardMaterial({ color: '#3a3548', roughness: 0.45, metalness: 0.8, side: DoubleSide })
  group.add(
    lathe([[0.86, 1.2], [0.93, 2.05], [1.0, 2.32], [1.08, 2.4], [1.16, 2.3], [1.22, 2.05]], metal),
    lathe([[1.22, 2.05], [1.31, 1.3], [1.32, 0.4], [1.22, -0.8], [1.06, -1.7], [1.0, -1.72]], cowl),
    lathe([[0.86, 1.2], [0.8, 0.2]], dark),
    lathe([[0.86, -1.1], [0.8, -1.9], [0.62, -2.6], [0.55, -2.6]], dark),
    lathe([[0.5, -2.2], [0.36, -2.9], [0.02, -3.5]], metal),
  )
  const fan = new Mesh(
    new CircleGeometry(0.88, 40),
    new MeshStandardMaterial({
      roughness: 0.4,
      metalness: 0.6,
      map: paper(256, 256, (pen) => {
        pen.fillStyle = '#0c0a18'
        pen.fillRect(0, 0, 256, 256)
        pen.translate(128, 128)
        for (let i = 0; i < 24; i++) {
          pen.rotate((Math.PI * 2) / 24)
          pen.fillStyle = '#4c4763'
          pen.beginPath()
          pen.moveTo(20, -3)
          pen.quadraticCurveTo(80, -4, 126, 9)
          pen.lineTo(126, 21)
          pen.quadraticCurveTo(80, 6, 20, 3)
          pen.fill()
        }
      }),
    }),
  )
  fan.position.z = 1.2
  const spinner = lathe([[0.3, 1.2], [0.2, 1.6], [0.01, 1.85]], dark)
  group.add(fan, spinner)
  return group
}

// detail: 1, or 0.5 for the paint in half the size
export function createAirliner(detail = 1) {
  const plane = new Group()
  plane.add(fuselage(detail))

  const skin = paper(256, 256, (pen) => {
    pen.fillStyle = '#c9c6d6'
    pen.fillRect(0, 0, 256, 256)
    pen.fillStyle = '#eceaf3' // the bare metal of the front edge
    pen.fillRect(0, 0, 26, 256)
    pen.fillStyle = 'rgb(30 25 60 / 0.32)' // the gaps of the flaps
    pen.fillRect(182, 0, 3, 256)
    for (const y of [40, 88, 130, 178, 214]) pen.fillRect(28, y, 228, 1.5)
  })
  const alloy = () => new MeshStandardMaterial({ map: skin, roughness: 0.3, metalness: 0.35 })
  const tip = () => new MeshStandardMaterial({ color: PINK, roughness: 0.28, metalness: 0.1 })

  const main: Section[] = [
    { at: [0.8, -1.25, 5.2], chord: 8.6, thick: 0.13 },
    { at: [2.2, -1.12, 4.2], chord: 7.5, thick: 0.13 },
    { at: [6.4, -0.72, 1.35], chord: 4.6, thick: 0.115 },
    { at: [11.5, -0.1, -1.75], chord: 3.2, thick: 0.105 },
    { at: [16.6, 0.72, -4.85], chord: 1.75, thick: 0.1 },
  ]
  const winglet: Section[] = [
    { at: [16.6, 0.72, -4.85], chord: 1.75, thick: 0.1 },
    { at: [17.15, 0.95, -5.25], chord: 1.55, thick: 0.1, upright: 0.35 },
    { at: [17.5, 1.45, -5.75], chord: 1.35, thick: 0.1, upright: 0.8 },
    { at: [17.85, 3.1, -7.1], chord: 0.7, thick: 0.09, upright: 0.95 },
  ]
  const rear: Section[] = [
    { at: [0.3, 1.0, -14.7], chord: 4.1, thick: 0.1 },
    { at: [6.5, 1.65, -18.3], chord: 1.5, thick: 0.09 },
  ]
  for (const side of [(s: Section[]) => s, mirrored]) {
    plane.add(wing(side(main), alloy()), wing(side(winglet), tip()), wing(side(rear), alloy()))
  }

  const fin = paper(512, 512, (pen) => {
    const paint = pen.createLinearGradient(0, 512, 0, 0) // from the root up
    paint.addColorStop(0, INDIGO)
    paint.addColorStop(0.35, '#7a2a86')
    paint.addColorStop(0.68, PINK)
    paint.addColorStop(1, ORANGE)
    pen.fillStyle = paint
    pen.fillRect(0, 0, 512, 512)
  })
  plane.add(
    wing(
      [
        { at: [0, 1.7, -10.6], chord: 8.4, thick: 0.035, upright: 1 },
        { at: [0, 2.35, -12.9], chord: 6.2, thick: 0.075, upright: 1 },
        { at: [0, 8.1, -17.6], chord: 2.5, thick: 0.08, upright: 1 },
        { at: [0, 8.35, -18.1], chord: 1.9, thick: 0.05, upright: 1 },
      ],
      new MeshStandardMaterial({ map: fin, roughness: 0.25, metalness: 0.08 }),
    ),
  )

  // The fairing where the wings meet the body, and the rails of the flaps
  const grey = new MeshStandardMaterial({ color: new Color('#b9b5cb'), roughness: 0.35, metalness: 0.25 })
  const lump = (x: number, y: number, z: number, sx: number, sy: number, sz: number, material = grey) => {
    const made = new Mesh(new SphereGeometry(1, 28, 18), material)
    made.position.set(x, y, z)
    made.scale.set(sx, sy, sz)
    made.castShadow = made.receiveShadow = true
    plane.add(made)
  }
  lump(0, -1.45, 0.6, 2.05, 1.05, 6.6, new MeshStandardMaterial({ color: INDIGO, roughness: 0.3, metalness: 0.1 }))
  for (const x of [4.4, 8, 11.2, -4.4, -8, -11.2]) {
    const a = Math.abs(x)
    lump(x, mix(-1.35, -0.45, (a - 4.4) / 6.8), mix(-3.3, -4.6, smooth((a - 4.4) / 6.8)), 0.17, 0.26, 1.5)
  }

  for (const x of [5.75, -5.75]) {
    const one = engine()
    one.position.set(x, -2.35, 3.5)
    plane.add(one)
    // the arm it hangs on
    plane.add(
      wing([
        { at: [x, -1.15, 4.7], chord: 5.2, thick: 0.07, upright: 1 },
        { at: [x, -0.8, 2.6], chord: 3.6, thick: 0.08, upright: 1 },
      ], grey),
    )
  }
  return plane
}
