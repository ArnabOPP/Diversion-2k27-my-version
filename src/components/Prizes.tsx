import { useEffect, useRef, type CSSProperties } from 'react'
import { picture } from '@/images'
import { usePhone } from '@/usePhone'
import './Prizes.css'

const RUPEE = '₹'

// The city is a 3D model measured in units (--u in Prizes.css): x to the right, y up from the street, z towards the
// visitor. Each prize is a billboard on a roof, facing `yaw` degrees to the right; its slats turn over from `turn` on
// (in screen heights scrolled since the scene was pinned)
// The mascots on it are cut-outs standing in front of the painting: `left`, `width` and `depth` in % of its width
const PRIZES = [
  {
    place: 'first', rank: '1st', title: 'Grand Winner', amount: 25000, stars: 5,
    x: 0, y: 78, z: -70, w: 70, h: 36, yaw: 0, roof: 45, turn: 4.2,
    crew: [
      { src: '/prizes/duo.webp', left: 1, width: 75, ratio: 1360 / 1104, depth: 5 },
      { src: '/prizes/sheep.webp', left: 69, width: 31, ratio: 593 / 900, depth: 10 },
    ],
  },
  {
    place: 'second', rank: '2nd', title: 'First Runner-up', amount: 15000, stars: 4,
    x: 64, y: 47, z: -35, w: 56, h: 29, yaw: -28, roof: 22, turn: 2.55,
    crew: [{ src: '/prizes/girl.webp', left: 47, width: 53, ratio: 945 / 1100, depth: 7 }],
  },
  {
    place: 'third', rank: '3rd', title: 'Second Runner-up', amount: 10000, stars: 3,
    x: -64, y: 28, z: 0, w: 56, h: 29, yaw: 28, roof: 6, turn: 0.9,
    crew: [{ src: '/prizes/sheep.webp', left: 1, width: 41, ratio: 593 / 900, depth: 7 }],
  },
]
// Phones: the billboards stand upright like the screen, on roofs that climb from third to first place
const PHONE_PRIZES: typeof PRIZES = [
  {
    ...PRIZES[0], x: -4, y: 158, w: 60, h: 70, roof: 114,
    crew: [
      { src: '/prizes/duo.webp', left: -13, width: 126, ratio: 1360 / 1104, depth: 5 },
      { src: '/prizes/sheep.webp', left: 60, width: 43, ratio: 593 / 900, depth: 10 },
    ],
  },
  { ...PRIZES[1], x: 70, y: 80, w: 56, h: 72, roof: 36, crew: [{ src: '/prizes/girl.webp', left: -3, width: 114, ratio: 945 / 1100, depth: 7 }] },
  { ...PRIZES[2], x: -68, y: 50, w: 56, h: 72, roof: 6, crew: [{ src: '/prizes/sheep.webp', left: 5, width: 90, ratio: 593 / 900, depth: 7 }] },
]
const LEVEL = 5 // stars on every billboard; `stars` of them light up, like a wanted level

// Banknotes bursting out of a billboard: where each one ends up (% of its width from the middle, towards the visitor
// last) and how far it tumbles on the way, in degrees
const NOTES = [
  [-58, -30, 26, 400, 250], [-34, -44, 40, -300, 420], [6, -46, 22, 520, -200], [44, -38, 46, -420, 300],
  [60, -20, 30, 300, 480], [-64, 10, 48, -500, -260], [70, 24, 52, 380, 340],
]

const NEIGHBOURS = [
  { x: -138, z: -55, w: 50, h: 40, d: 40 },
  { x: 140, z: -75, w: 50, h: 54, d: 40 },
  { x: -72, z: -125, w: 46, h: 60, d: 36 },
  { x: 84, z: -140, w: 50, h: 82, d: 36 },
  { x: -150, z: 25, w: 46, h: 22, d: 44 },
  { x: 152, z: 20, w: 46, h: 30, d: 44 },
]

// The camera, orbiting whatever it looks at: `yaw` degrees to the right of it, `up` degrees below looking up, `dist` away.
// Between two shots of the same thing it drifts, otherwise it flies
interface Shot { at: number; x: number; y: number; z: number; yaw: number; up: number; dist: number }
const CITY_VIEW = { x: -24, y: 50, z: -35 } // left of the middle, which leaves the title room
type Prize = (typeof PRIZES)[number]
const on = (p: Prize, at: number, off: number, up: number, dist: number): Shot =>
  ({ at, x: p.x, y: p.y, z: p.z, yaw: p.yaw + off, up, dist })
const shots = ([FIRST, SECOND, THIRD]: Prize[]): Shot[] => [
  { at: -1, ...CITY_VIEW, yaw: 40, up: -16, dist: 340 },
  { at: 0.15, ...CITY_VIEW, yaw: 14, up: -8, dist: 262 },
  on(THIRD, 0.9, -32, 13, 116),
  on(THIRD, 1.85, 9, 4, 108),
  on(SECOND, 2.55, 32, 13, 116),
  on(SECOND, 3.5, -9, 4, 108),
  on(FIRST, 4.2, -30, 14, 130),
  on(FIRST, 5.3, 9, 4, 118),
  { at: 6.1, ...CITY_VIEW, yaw: -4, up: -6, dist: 268 },
  { at: 6.8, ...CITY_VIEW, yaw: -10, up: -9, dist: 258 },
]
const SHOTS = shots(PRIZES)

// Phones: straight on and a little closer, as the screen has no room at the sides, and lower down, so that the top of the
// tower of billboards stays under the title
const TALL_VIEW = { x: -3, y: 120, z: -35 }
const PHONE_SHOTS: Shot[] = shots(PHONE_PRIZES).map((shot) => {
  if (shot.at < 0) return { ...shot, ...TALL_VIEW, yaw: 34, up: -14, dist: 350 }
  if (shot.at < 0.5) return { ...shot, ...TALL_VIEW, yaw: 12, up: -6, dist: 262 }
  if (shot.at > 6.5) return { ...shot, ...TALL_VIEW, yaw: -8, up: -7, dist: 270 }
  if (shot.at > 6) return { ...shot, ...TALL_VIEW, yaw: -3, up: -5, dist: 272 }
  return { ...shot, y: shot.y - 3, dist: shot.dist * 0.93 }
})
const TURN_VH = 0.4 // scroll distance over which a billboard turns over
const SLATS = 8
const STAGGER = 0.5 // how far behind the first slat the last one runs, as a share of its own turn
const SMOOTHING = 0.1 // 0-1: how much of the gap to the scroll position closes every 1/60 s; lower = heavier
const NARROW = 0.62 // phones: the city is pushed together sideways by this much (--spread in Prizes.css)

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const overshoot = (k: number) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2 // 0 to 1, a little too far and back
const rupees = (n: number) => `${RUPEE}${n.toLocaleString('en-IN')}`

function camera(t: number, spread: number, SHOTS: Shot[]) {
  let i = 1
  while (i < SHOTS.length - 1 && t > SHOTS[i].at) i++
  const [a, b] = [SHOTS[i - 1], SHOTS[i]]
  const share = clamp((t - a.at) / (b.at - a.at))
  const flying = a.x !== b.x || a.y !== b.y
  const k = flying ? share * share * (3 - 2 * share) : share
  const arc = flying ? Math.sin(Math.PI * k) : 0
  const bank = arc * 5 * Math.sign(b.x - a.x) // leans into the turn
  const dist = mix(a.dist, b.dist, k) + arc * 35 // and pulls back on the way
  const at = [mix(a.x, b.x, k) * -spread, mix(a.y, b.y, k), -mix(a.z, b.z, k)].map((v) => `calc(var(--u) * ${v.toFixed(3)})`)
  return (
    `translateZ(calc(var(--u) * ${(110 - dist).toFixed(3)})) rotateZ(${bank.toFixed(3)}deg) ` +
    `rotateX(${mix(a.up, b.up, k).toFixed(3)}deg) rotateY(${(-mix(a.yaw, b.yaw, k)).toFixed(3)}deg) translate3d(${at.join(',')})`
  )
}

const vars = (v: Record<string, number>) =>
  Object.fromEntries(Object.entries(v).map(([k, n]) => [`--${k}`, n])) as CSSProperties

function Building({ x, z, w, h, d, yaw = 0 }: { x: number; z: number; w: number; h: number; d: number; yaw?: number }) {
  return (
    <div className="prizes__building" style={vars({ x, z, w, h, d, yaw })}>
      <i />
      <i />
      <i />
      <i />
    </div>
  )
}

function Billboard({ prize: p }: { prize: Prize }) {
  const legs = p.y - p.h / 2 - p.roof
  const truss = (
    <svg viewBox="0 0 40 20" preserveAspectRatio="none">
      <path d="M1 0V20M39 0V20M1 0L20 20L39 0M1 20L20 0L39 20" />
    </svg>
  )
  return (
    <div className={`prizes__board prizes__board--${p.place}`} style={vars({ x: p.x, y: p.y, z: p.z, w: p.w, h: p.h, yaw: p.yaw, legs })}>
      <div className="prizes__truss">{truss}</div>
      <div className="prizes__truss prizes__truss--rear">{truss}</div>
      <div className="prizes__back" />
      {[...Array(SLATS)].map((_, i) => (
        // three-sided slats, like the turning billboards on a highway: one side has the place, the next one the prize
        <div key={i} className="prizes__slat" style={vars({ i })}>
          <div>
            <div className="prizes__poster prizes__poster--rank">{p.rank}</div>
          </div>
          <div>
            <div className="prizes__poster" />
          </div>
        </div>
      ))}
      <i className="prizes__edge prizes__edge--left" />
      <i className="prizes__edge prizes__edge--right" />
      <i className="prizes__edge prizes__edge--top" />
      <i className="prizes__edge prizes__edge--bottom" />
      <div className="prizes__frame" />

      {/* the ledge the mascots stand behind, with the wanted level on its front */}
      <i className="prizes__ledge prizes__ledge--top" />
      <i className="prizes__ledge prizes__ledge--bottom" />
      <i className="prizes__ledge prizes__ledge--left" />
      <i className="prizes__ledge prizes__ledge--right" />
      <div className="prizes__ledge prizes__ledge--front">
        {[...Array(LEVEL)].map((_, i) => (
          <svg key={i} viewBox="0 0 24 24" className={i < p.stars ? 'is-earned' : undefined} style={vars({ i })}>
            <path d="M12 1.6l3.2 6.9 7.4.9-5.5 5.1 1.5 7.4L12 18.2l-6.6 3.7 1.5-7.4L1.4 9.4l7.4-.9z" />
          </svg>
        ))}
      </div>

      {p.crew.map((m, i) => (
        <div key={m.src} className="prizes__mascot" style={vars({ left: m.left, width: m.width, ratio: m.ratio, depth: m.depth, i })}>
          <img {...picture(m.src, `${Math.round((m.width / 100) * p.w * 1.25)}vw`)} alt="" />
        </div>
      ))}
      <div className="prizes__words">
        <p>
          <b>{p.rank}</b> {p.title}
        </p>
        <strong>{rupees(p.amount)}</strong>
      </div>
      {NOTES.map(([x, y, z, rx, ry], i) => (
        <i key={i} className="prizes__note" style={vars({ x, y, z, rx, ry })} />
      ))}
    </div>
  )
}

// The prizes as turning billboards over Kolkata at night. The whole scene is played by the scroll: the camera flies from
// third place to second to first, each billboard turns over, its mascots rise out of it while the money counts up, and the last shot shows all three
export default function Prizes({ id = 'prizes' }: { id?: string }) {
  const ref = useRef<HTMLElement>(null)
  const phone = usePhone()
  const prizes = phone ? PHONE_PRIZES : PRIZES

  useEffect(() => {
    const section = ref.current
    if (!section) return
    const panel = section.firstElementChild as HTMLElement
    const world = section.querySelector<HTMLElement>('.prizes__world')!
    const header = section.querySelector<HTMLElement>('.prizes__header')!
    const boards = [...section.querySelectorAll<HTMLElement>('.prizes__board')]
    const slats = boards.map((board) => [...board.querySelectorAll<HTMLElement>('.prizes__slat')])
    const amounts = boards.map((board) => board.querySelector('strong')!)
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let last = 0
    let current: number | null = null // scrolled distance in screen heights, trailing behind the real one
    let drawn = ''

    const draw = (t: number) => {
      const view = phone ? camera(t, NARROW, PHONE_SHOTS) : camera(t, 1, SHOTS)
      if (view === drawn) return
      drawn = view
      world.style.transform = view
      header.style.opacity = String(clamp(1 - (t - 0.15) / 0.35) + clamp((t - 5.65) / 0.4))
      PRIZES.forEach((p, b) => {
        const turned = clamp((t - p.turn) / TURN_VH)
        const stage = (from: number, length: number) => clamp((t - p.turn - from) / length)
        const set = (name: string, v: number) => boards[b].style.setProperty(name, v.toFixed(3))
        set('--on', stage(0.1, 0.25))
        set('--rise-0', overshoot(stage(0.2, 0.4)))
        set('--rise-1', overshoot(stage(0.36, 0.4)))
        set('--word', overshoot(stage(0.38, 0.3)))
        set('--level', stage(0.45, 0.35) * LEVEL)
        set('--burst', 1 - (1 - stage(0.3, 1.1)) ** 2)
        amounts[b].textContent = rupees(Math.round((p.amount * stage(0.42, 0.38)) / 50) * 50)
        slats[b].forEach((slat, i) => {
          const k = clamp(turned * (1 + STAGGER) - (i / (SLATS - 1)) * STAGGER)
          slat.style.setProperty('--turn', `${(-120 * k * k * (3 - 2 * k)).toFixed(2)}deg`)
        })
      })
    }

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const frames = Math.min(4, (now - last) / (1000 / 60)) // the same speed on 60 and 120 Hz screens
      last = now
      if (calm.matches) return draw(6.1) // the last shot, standing still
      const target = -section.getBoundingClientRect().top / panel.clientHeight
      const snap = current === null || Math.abs(target - current) < 0.0005
      current = snap ? target : current! + (target - current!) * (1 - (1 - SMOOTHING) ** frames)
      draw(current)
    }

    // Only runs while the section is on or near the screen
    const observer = new IntersectionObserver(
      ([entry]) => {
        cancelAnimationFrame(frame)
        if (entry.isIntersecting) frame = requestAnimationFrame(tick)
      },
      { rootMargin: '20% 0px' },
    )
    observer.observe(section)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [phone])

  return (
    <section ref={ref} id={id} className="prizes">
      <div className="prizes__panel">
        <div className="prizes__view" aria-hidden="true">
          <div className="prizes__world">
            {[-2, -1, 0, 1, 2].map((side) => (
              <div key={side} className="prizes__horizon" style={vars({ side })} />
            ))}
            <div className="prizes__ground" />
            {NEIGHBOURS.map((b) => (
              <Building key={b.x} {...b} />
            ))}
            {prizes.map((p) => (
              <Building key={p.place} x={p.x} z={p.z} w={p.w + 8} h={p.roof} d={34} yaw={p.yaw} />
            ))}
            {prizes.map((p) => (
              <Billboard key={p.place} prize={p} />
            ))}
          </div>
        </div>

        <header className="prizes__header">
          <h2>WIN PRIZES</h2>
          <p>Rewards, goodies and swag for the teams that build the boldest ideas.</p>
        </header>

        {/* the billboards above are cut into slats, so screen readers get this instead */}
        <ul className="prizes__list">
          {PRIZES.map((p) => (
            <li key={p.place}>
              {p.rank}, {p.title}: {rupees(p.amount)}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
