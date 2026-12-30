import { useEffect, useRef, type CSSProperties } from 'react'
import { picture } from '@/images'
import './PartnerTower.css'

export interface Tier {
  name: string
  className: string
  slots: number
  logos?: { file: string; name: string }[] // they open the first shutters; the rest stay "to be revealed"
}

// Scroll distances in screen heights. Their total sets the section's height
const REST_VH = 0.75 // a side of the building faces the visitor for this long
const TURN_VH = 0.55 // and the turn to the next one takes this long
const DRIFT = 9 // degrees the building keeps turning, to each side, while it rests
const SMOOTHING = 0.11 // 0-1: how much of the gap to the scroll position closes every 1/60 s; lower = heavier
const AHEAD_VH = 0.22 // the shutters start moving this long before their side is all the way round
const STAGGER = 0.07 // and one after another

// How far a shutter is up (0 to 1) over the stay of its side: it rattles up, slips, catches, and shuts again at the end
const PEEK: [number, number][] = [[0, 0.05], [0.16, 0.2], [0.21, 0.13], [0.36, 0.34], [0.41, 0.28], [0.52, 0.44], [0.84, 0.42], [0.95, 0.06], [1, 0.05]]
const OPEN: [number, number][] = [[0, 0.05], [0.14, 0.2], [0.19, 0.14], [0.42, 1.02], [0.47, 1]]

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const ease = (k: number) => k * k * (3 - 2 * k)

function along(track: [number, number][], p: number) {
  const next = track.findIndex(([at]) => at >= p)
  if (next < 0) return track[track.length - 1][1]
  if (next === 0) return track[0][1]
  const [[a, from], [b, to]] = [track[next - 1], track[next]]
  return from + (to - from) * ease((p - a) / (b - a))
}

// Something under a cloth on a plinth, waiting to be unveiled. Low enough to be seen whole under a half-open shutter
function Draped() {
  return (
    <svg className="tower__draped" viewBox="0 0 200 200" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <path fill="#0c0922" d="M50 158h100v42H50z" />
      <path fill="#3a3078" d="M42 150h116v10H42z" />
      <path fill="currentColor" d="M100 8c17 0 27 11 28 26 1 13 5 20 16 27 12 8 15 20 17 38 2 22 5 40 13 57-8 8-16 5-22-1-6 9-16 9-24 1-7 9-19 9-27 0-8 9-20 9-27 0-8 8-18 8-24-1-6 6-15 9-23 1 8-17 11-35 13-57 2-18 5-30 17-38 11-7 15-14 16-27C73 19 83 8 100 8z" />
      <path fill="#0c0922" opacity=".32" d="M76 50c-4 40-10 74-26 105 8 9 18 8 24 0 6-34 7-68 2-105zM112 40c10 36 10 78 16 116 8 7 17 7 23-1-16-32-22-78-39-115zM96 70c-4 32-3 58 5 85 5 6 13 6 18 1-12-26-18-56-23-86z" />
      <path fill="#fff" opacity=".32" d="M88 18c-7 6-8 14-7 23 4-9 9-14 17-20-2-5-6-6-10-3zM84 62c0 34-4 64-10 92 5-1 8-4 10-8 5-28 5-57 0-84z" />
      <text x="100" y="192" textAnchor="middle" fill="currentColor" fontSize="34" fontFamily="Pricedown, Impact, sans-serif">?</text>
    </svg>
  )
}

// The sponsors as a corner building that the scroll turns round: every side is a tier, every slot a shop front
export default function PartnerTower({ tiers, title, tagline }: { tiers: Tier[]; title: string; tagline: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const pinned = tiers.length * REST_VH + (tiers.length - 1) * TURN_VH

  useEffect(() => {
    const track = ref.current
    if (!track) return
    const panel = track.firstElementChild as HTMLElement
    const world = track.querySelector<HTMLElement>('.tower__world')!
    const sides = [...track.querySelectorAll<HTMLElement>('.tower__side')]
    const shops = sides.map((side) => [...side.querySelectorAll<HTMLElement>('.tower__shop')])
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const stay = REST_VH + TURN_VH
    const end = pinned
    let frame = 0
    let last = 0
    let current: number | null = null // scrolled distance in screen heights, trailing behind the real one
    let drawn: number | null = null

    const draw = (t: number) => {
      // whole numbers: a side faces the visitor; between them the building turns
      const i = Math.min(sides.length - 1, Math.max(0, Math.floor(t / stay)))
      const rest = clamp((t - i * stay) / REST_VH)
      const turn = i < sides.length - 1 ? ease(clamp((t - i * stay - REST_VH) / TURN_VH)) : 0
      const drift = (rest * 2 - 1) * DRIFT * (1 - turn) - turn * DRIFT
      const angle = (i + turn) * 90 + drift
      const back = Math.sin(Math.PI * turn) * 0.3 // steps back so the corner has room to come round
      world.style.transform = `translateZ(calc(var(--w) * ${(-0.5 - back).toFixed(4)})) rotateX(-6deg) rotateY(${(-angle).toFixed(3)}deg)`

      sides.forEach((side, s) => {
        const facing = Math.cos(((angle - s * 90) * Math.PI) / 180)
        side.style.opacity = facing > -0.35 ? '1' : '0' // not visibility: screen readers should find every tier
        if (facing <= -0.35) return
        side.style.setProperty('--lit', clamp((facing - 0.55) / 0.35).toFixed(3))
        let light = 0
        shops[s].forEach((shop, n) => {
          let p = clamp((t - s * stay + AHEAD_VH - n * STAGGER) / (REST_VH + AHEAD_VH * 1.6))
          if (s === sides.length - 1) p = Math.min(p, 0.8) // the last side is still open when the page moves on
          const up = along(shop.dataset.open ? OPEN : PEEK, p)
          shop.style.setProperty('--up', up.toFixed(4))
          light += Math.min(1, up * 1.8) / shops[s].length
        })
        side.style.setProperty('--light', light.toFixed(3))
      })
    }

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const frames = Math.min(4, (now - last) / (1000 / 60)) // the same speed on 60 and 120 Hz screens
      last = now
      if (calm.matches) return // PartnerTower.css lays the sides out one below the other
      const target = Math.min(end, Math.max(-0.5, -track.getBoundingClientRect().top / panel.clientHeight))
      const snap = current === null || Math.abs(target - current) < 0.0005
      current = snap ? target : current! + (target - current!) * (1 - (1 - SMOOTHING) ** frames)
      if (current === drawn) return
      drawn = current
      draw(current)
    }

    // Only runs while the building is on or near the screen
    const observer = new IntersectionObserver(
      ([entry]) => {
        cancelAnimationFrame(frame)
        if (entry.isIntersecting) frame = requestAnimationFrame(tick)
      },
      { rootMargin: '20% 0px' },
    )
    observer.observe(track)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [pinned])

  return (
    <div ref={ref} className="tower" style={{ '--pinned': pinned } as CSSProperties}>
      <div className="tower__panel">
        <h2 className="about__title">{title}</h2>
        <h3 className="about__tagline">{tagline}</h3>

        <div className="tower__view">
          <div className="tower__world">
            <i className="tower__pavement" />
            <i className="tower__roof" />
            {tiers.map((tier, s) => (
              <section key={tier.className} className={`tower__side tower__side--${tier.className}`} style={{ '--s': s } as CSSProperties}>
                <i className="tower__spill" />
                <ul className="tower__shops">
                  {Array.from({ length: tier.slots }, (_, n) => {
                    const logo = tier.logos?.[n]
                    return (
                      <li key={n} className="tower__shop" data-open={logo ? true : undefined}>
                        <div className="tower__room">
                          <i className="tower__wall tower__wall--left" />
                          <i className="tower__wall tower__wall--right" />
                          <i className="tower__wall tower__wall--floor" />
                          <i className="tower__wall tower__wall--ceiling" />
                          <div className="tower__wall tower__wall--back">
                            {logo ? <img className="tower__logo" {...picture(`/${logo.file}`, '250px')} alt={logo.name} /> : <Draped />}
                          </div>
                          <div className="tower__opening">
                            <div className="tower__shutter">
                              {!logo && <span>To be revealed</span>}
                            </div>
                          </div>
                        </div>
                        <i className="tower__frame" />
                      </li>
                    )
                  })}
                </ul>
                <div className="tower__facade">
                  <h4>{tier.name}</h4>
                </div>
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
