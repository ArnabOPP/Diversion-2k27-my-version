// The opening of the page, driven by the scroll. The camera starts close to the hero picture, on the
// empty city. She comes in from the left, then he comes in from the right, each with the part of the city that is behind
// them. They step aside for the whole headline, and then
// everything moves into place while the camera pulls back to the full picture. It ends on exactly the hero that Hero.tsx
// and Hero.css make on their own, and only then the header and the
// Devfolio button appear.

import { createLife } from './heroLife'

type Key = [at: number, ...values: number[]]

// Where the faces are in the picture of the two (hero-girl.webp and hero-boy.webp have the same frame)
const FACES = { girl: [0.31, 0.22], boy: [0.705, 0.15] } as const
const END = 0.92 // of the way everything is in place, for a short rest
const LINES = [0.55, 0.61, 0.67] // the moments the lines of the headline start
const LINE_TIME = 0.1
const MIDDLE_SIZE = [1.55, 1.2, 1.65] // of the lines while they are in the middle of the screen
const PHONE_SIZE = 1.18 // the same on phones, where the headline stays one block
const SETTLE = [0.81, 0.98] // from the headline in the middle to the finished hero

// The camera on the first screen, see `city` below. An upright phone steps back, so the sun, the boat and the bridge fit
// side by side. One held sideways looks lower, so the river is not cut off
const FIRST = { laptop: [0, 0.05, 1.6, 0, 50], phone: [0, 0, 1.15, 0, 31], sideways: [0, 0.06, 1.3, 0, 50] } as const

const PLANE_GONE = 0.09 // the airliner has flown off by now, as she comes in

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const ease = (t: number) => t * t * (3 - 2 * t)
const part = (p: number, from: number, to: number) => clamp((p - from) / (to - from))

// Smooth movement through all keys, without stopping at them or overshooting (monotone cubic interpolation)
function along(keys: Key[], p: number) {
  const n = keys.findIndex(([at]) => at > p)
  if (n === 0) return keys[0].slice(1)
  if (n < 0) return keys[keys.length - 1].slice(1)
  const slope = (i: number, v: number) => (keys[i + 1][v] - keys[i][v]) / (keys[i + 1][0] - keys[i][0])
  const tangent = (i: number, v: number) => {
    if (i === 0 || i === keys.length - 1) return 0
    const [a, b] = [slope(i - 1, v), slope(i, v)]
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  }
  const [from, to] = [keys[n - 1], keys[n]]
  const span = to[0] - from[0]
  const t = (p - from[0]) / span
  return from.slice(1).map((value, k) => {
    const v = k + 1
    return (
      value * (1 + 2 * t) * (1 - t) ** 2 + to[v] * t * t * (3 - 2 * t) +
      span * (tangent(n - 1, v) * t * (1 - t) ** 2 - tangent(n, v) * t * t * (1 - t))
    )
  })
}

export function createOpening(hero: HTMLElement) {
  const find = (name: string) => hero.querySelector<HTMLElement>(`.hero__${name}`)!
  const root = hero.querySelector<HTMLElement>('.hero')!
  const chars = find('chars')
  const actors = { girl: find('actor--girl'), boy: find('actor--boy') }
  const lines = [find('line--kolkata'), find('line--ready'), find('line--diversion')]
  const corners = [...hero.querySelectorAll<HTMLElement>('.hero__coming')]
  const [city, hint] = [find('bg'), find('scroll')]
  // The boats, birds and river of the picture, alive until the opening starts
  const life = createLife(find('life') as HTMLCanvasElement)
  // The airliner of the first screen. Its 3D code is fetched on its own, so the page does not wait for it
  const sky = find('plane') as HTMLCanvasElement
  let plane: { fly: (on: boolean) => void; close: () => void } | null = null
  let flying = false
  let closed = false
  let asked = false
  const callPlane = () => {
    if (asked) return
    asked = true
    Promise.all([import('./heroPlane'), document.fonts.load('40px Pricedown')])
      .then(([{ createPlane }]) => {
        if (closed) return
        plane = createPlane(sky)
        plane.fly(flying)
      })
      .catch(() => {}) // no WebGL, or no connection: the sky stays empty
  }
  const fly = (on: boolean) => {
    flying = on
    if (on) callPlane()
    plane?.fly(on)
    sky.style.visibility = on ? 'visible' : 'hidden'
  }
  const phone = window.matchMedia('(max-width: 800px)')
  const sideways = window.matchMedia('(min-width: 801px) and (max-height: 500px)')
  let sized = ''
  let open = false
  const page = document.documentElement

  // p: 0 is the top of the page, 1 is the finished hero
  function draw(p: number, width: number, height: number) {
    page.classList.toggle('is-opening', p < END)
    if (p >= 1) {
      if (!open) return
      open = false
      root.classList.remove('is-opening')
      fly(false)
      life.show({ width, height, lookX: 0, lookY: 0, zoom: 1, turn: 0, slice: 50, home: [1, 50] }, 0)
      for (const element of [city, ...lines, ...corners]) element.removeAttribute('style')
      return
    }
    if (!open) {
      open = true
      root.classList.add('is-opening')
    }
    const q = p / END
    const small = phone.matches

    // The place of the characters in the finished picture, and how large they are in close-up
    const [w, h] = [chars.offsetWidth, chars.offsetHeight]
    const [left, top] = [chars.offsetLeft - w / 2, chars.offsetTop]
    if (!h) return // the picture has not arrived yet
    const close = Math.min(1.5 * height, 2.6 * width) / h
    const largest = close * 1.15 // laid out at this size and scaled down from it, so they stay sharp
    if (sized !== `${w} ${h} ${largest}`) {
      sized = `${w} ${h} ${largest}`
      for (const who of ['girl', 'boy'] as const) {
        actors[who].style.width = `${w * largest}px`
        actors[who].style.height = `${h * largest}px`
        actors[who].style.transformOrigin = FACES[who].map((v) => `${v * 100}%`).join(' ')
      }
    }
    const home = (who: 'girl' | 'boy') => [(left + FACES[who][0] * w) / width, (top + FACES[who][1] * h) / height]

    // Face on the screen (0 to 1), size, turned sideways, tilted
    const aside = small ? 1.05 : 1.3 // their size while the headline is in the middle
    // far enough to the sides that the longest line stays free (0.17 and 0.21: from the face to the edge of the body)
    const half = (lines[1].offsetWidth * MIDDLE_SIZE[1]) / 2 / width
    const herSide = small ? 0.1 : Math.min(0.07, 0.5 - half - (0.17 * w * aside) / width)
    const hisSide = small ? 0.93 : Math.max(0.95, 0.5 + half + (0.21 * w * aside) / width)
    // and far enough out that nothing of them, or of their shadow, is on the screen
    const herOut = -0.12 - (0.37 * w * close * 1.15) / width
    const hisOut = 1.12 + (0.24 * w * close * 1.15) / width
    const acting: Record<'girl' | 'boy', Key[]> = {
      girl: [
        [0.03, herOut, 0.45, close, 44, 3],
        [0.17, 0.46, 0.42, 1.12 * close, -10, -1.5],
        [0.28, 0.42, 0.42, 1.15 * close, -20, -2],
        [0.43, herOut, 0.47, close, 42, 3],
        [0.49, herOut, 0.45, 0.9 * close, 42, 3],
        [0.62, herSide, small ? 0.68 : 0.4, aside, 24, 1],
        [0.8, herSide - 0.015, small ? 0.68 : 0.4, aside, 16, 1],
        [0.98, home('girl')[0], home('girl')[1], 1, 0, 0],
      ],
      boy: [
        [0.23, hisOut, 0.38, 1.05 * close, -44, -3],
        [0.37, small ? 0.52 : 0.55, 0.38, 1.12 * close, 9, 1.5],
        [0.48, small ? 0.56 : 0.6, 0.37, 1.08 * close, 20, 2],
        [0.62, hisSide, small ? 0.63 : 0.34, aside, -24, -1],
        [0.8, hisSide + 0.015, small ? 0.63 : 0.34, aside, -16, -1],
        [0.98, home('boy')[0], home('boy')[1], 1, 0, 0],
      ],
    }
    for (const who of ['girl', 'boy'] as const) {
      const [x, y, size, turn, tilt] = along(acting[who], q)
      const [u, v] = FACES[who]
      const actor = actors[who]
      actor.style.transform =
        `translate(${x * width - u * w * largest}px, ${y * height - v * h * largest}px) perspective(${height * 1.5}px) ` +
        `rotateY(${turn}deg) rotateZ(${tilt}deg) scale(${size / largest})`
      // the shadow behind the character closes up as it takes its place
      actor.style.setProperty('--spread', String(1 - ease(part(q, SETTLE[0], SETTLE[1]))))
      actor.style.setProperty('--way', String(who === 'girl' ? -1 : 1))
    }

    // The camera on the city: the point it looks at (from the middle, in screens), how close it is, how far it is turned,
    // and which part of the picture a narrow screen shows (0 to 100, the hero has 50)
    const first = FIRST[small ? 'phone' : sideways.matches ? 'sideways' : 'laptop']
    const [lookX, lookY, zoom, turn, slice] = along(
      [
        [0, ...first],
        [0.17, -0.17, 0.12, 2.35, 4, 14],
        [0.28, -0.2, 0.12, 2.45, 5, 10],
        [0.42, 0.2, 0.1, 2.45, -5, 88],
        [0.49, 0.18, 0.1, 2.35, -4, 84],
        [0.63, 0, -0.06, 1.55, 0, 50],
        [0.8, 0, -0.05, 1.45, 0, 50],
        [1, 0, 0, 1, 0, 50],
      ],
      Math.min(1, q),
    )
    city.style.objectPosition = `${slice}% 50%`
    city.style.transform = `translate(${-lookX * zoom * width}px, ${-lookY * zoom * height}px) perspective(${height * 1.6}px) rotateY(${turn}deg) scale(${zoom})`

    life.show({ width, height, lookX, lookY, zoom, turn, slice, home: [first[2], first[4]] }, 1 - ease(part(q, 0.006, 0.075)))

    // With the first scroll the airliner passes over the camera
    const past = part(q, 0.004, PLANE_GONE)
    fly(past < 1)
    sky.style.transform = `translateY(${-past * past * 30}%) scale(${1 + past * 1.4})`
    sky.parentElement!.style.opacity = String(1 - part(past, 0.45, 1))

    // Every line of the headline comes from the camera and hits its place in the middle of the screen, where nothing
    // covers it. Then it moves on to its place in the hero, partly behind the characters
    const settled = ease(part(q, SETTLE[0], SETTLE[1]))
    lines.forEach((line, i) => {
      const t = part(q, LINES[i], LINES[i] + LINE_TIME)
      const away = (1 - t) ** 3 - Math.sin(t * Math.PI) * 0.05 // a little too far, and back
      const [middleX, middleY] = [line.offsetLeft + (small ? 0 : line.offsetWidth / 2), line.offsetTop + line.offsetHeight / 2]
      const [toX, toY, large] = small ? [middleX, height * 0.2 + (middleY - lines[0].offsetTop) * PHONE_SIZE, PHONE_SIZE] : [width / 2, height * [0.27, 0.475, 0.68][i], MIDDLE_SIZE[i]]
      const rest = 1 - settled
      line.style.opacity = String(clamp(t * 3))
      line.style.transform =
        `${small ? 'translateX(-50%) ' : ''}translate(${(toX - middleX) * rest}px, ${(toY - middleY) * rest}px) ` +
        `perspective(${height}px) translateY(${away * 24}vh) rotateX(${away * -65}deg) rotateY(${away * [30, 0, -30][i]}deg) ` +
        `scale(${(1 + (large - 1) * rest) * (1 + away * 1.6)})`
    })

    const settle = 1 - ease(part(q, 0.93, 1))
    for (const corner of corners) {
      corner.style.opacity = String(1 - settle)
      corner.style.transform = `translateY(${settle * 100}%)`
    }
    hint.style.opacity = String(1 - part(q, 0.01, 0.07))
  }

  function close() {
    closed = true
    plane?.close()
    life.close()
  }

  return { draw, close }
}
