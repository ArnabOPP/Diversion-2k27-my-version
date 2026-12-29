import { useEffect, useRef } from 'react'
import './Prizes.css'

const RUPEE = '₹'

// One rooftop billboard each. `on` is where its lights start coming up, in screen heights scrolled since the scene was
// pinned (negative: while it is still sliding in). Where they stand is set in Prizes.css and, for the scaffolding, in CITY below
const PRIZES = [
  { place: 'first', on: 1.2, rank: '1st', title: 'Grand Winner', amount: `${RUPEE}25,000`, trophy: '/trophy-gold.png' },
  { place: 'second', on: 0.4, rank: '2nd', title: 'First Runner-up', amount: `${RUPEE}15,000`, trophy: '/trophy-silver.png' },
  { place: 'third', on: -0.4, rank: '3rd', title: 'Second Runner-up', amount: `${RUPEE}10,000`, trophy: '/trophy-bronze.png' },
]

// The buildings under the billboards, on the stage's 100 x 56 grid. Heights are measured up from the street
const CITY = [
  { from: 1, to: 33, roof: 7, legs: [8, 25], board: 14, wall: '#1a1440' },
  { from: 59, to: 99, roof: 15, legs: [67, 90], board: 32, wall: '#1a1440' },
  { from: 31, to: 62, roof: 11, legs: [38, 54], board: 23, wall: '#130e30' },
]
const STAGE_H = 56
const FADE_VH = 0.5 // scroll distance, in screen heights, over which a billboard lights up
const SMOOTHING = 0.12 // 0-1: how much of the gap to the scroll position closes every 1/60 s; lower = heavier

function City() {
  const y = (up: number) => STAGE_H - up
  return (
    <svg className="prizes__city" viewBox={`0 0 100 ${STAGE_H}`} aria-hidden="true">
      {CITY.map(({ from, to, roof, legs: [a, b], board, wall }) => {
        const middle = (roof + board) / 2
        const columns = Math.floor((to - from - 2) / 3.2)
        const start = (from + to - (columns - 1) * 3.2) / 2
        return (
          <g key={from}>
            {/* scaffolding */}
            <g stroke="#0b0820" strokeWidth="0.32" fill="none">
              <path d={`M${a} ${y(board)}L${b} ${y(middle)}L${a} ${y(roof)}M${b} ${y(board)}L${a} ${y(middle)}L${b} ${y(roof)}M${a} ${y(middle)}H${b}`} />
              <path strokeWidth="0.8" d={`M${a} ${y(board)}V${y(roof)}M${b} ${y(board)}V${y(roof)}`} />
            </g>
            {/* the building: cornice, wall and arched windows, a few of them lit */}
            <path fill={wall} d={`M${from} ${STAGE_H}V${y(roof)}H${to}V${STAGE_H}Z`} />
            <path fill="#2a2160" d={`M${from - 0.7} ${y(roof)}H${to + 0.7}V${y(roof) + 0.7}H${from - 0.7}Z`} />
            {[...Array(Math.floor((roof - 1.4) / 4.4))].map((_, row) =>
              [...Array(columns)].map((_, i) => {
                const x = start + i * 3.2
                const top = y(roof) + 2.2 + row * 4.4
                const lit = (i * 7 + row * 5 + from) % 6 === 0
                return <path key={`${row}-${i}`} fill={lit ? '#ffc978' : '#0c0922'} d={`M${x - 0.6} ${top + 2.6}V${top + 0.6}a0.6 0.6 0 0 1 1.2 0V${top + 2.6}Z`} />
              }),
            )}
          </g>
        )
      })}
      {/* the water tanks every Kolkata roof has */}
      <g fill="#0b0820">
        <path d={`M57.4 ${y(11)}v-2.3q0-.7 1.4-.7t1.4.7v2.3z`} />
        <path d={`M28 ${y(7)}v-2q0-.6 1.2-.6t1.2.6v2z`} />
      </g>
    </svg>
  )
}

export default function Prizes({ id = 'prizes' }: { id?: string }) {
  const ref = useRef<HTMLElement>(null)

  // The scroll lights the billboards one after another, third place first, and puts them out again on the way back up
  useEffect(() => {
    const section = ref.current
    if (!section) return
    const panel = section.firstElementChild as HTMLElement
    const boards = [...section.querySelectorAll<HTMLElement>('.prizes__board')]
    let frame = 0
    let last = 0
    let current: number | null = null // scrolled distance in screen heights, trailing behind the real one

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const frames = Math.min(4, (now - last) / (1000 / 60)) // the same speed on 60 and 120 Hz screens
      last = now
      const target = -section.getBoundingClientRect().top / panel.clientHeight
      if (target === current) return
      const snap = current === null || Math.abs(target - current) < 0.0005
      current = snap ? target : current! + (target - current!) * (1 - (1 - SMOOTHING) ** frames)
      boards.forEach((board, i) => {
        const on = Math.min(1, Math.max(0, (current! - PRIZES[i].on) / FADE_VH))
        board.style.setProperty('--on', on.toFixed(3))
      })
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
  }, [])

  return (
    <section ref={ref} id={id} className="prizes">
      <div className="prizes__panel">
        <div className="prizes__scene">
          <img className="prizes__skyline" src="/story-skyline-5.svg" alt="" />

          <div className="prizes__stage">
            <City />

            <header className="prizes__header">
              <h2>WIN PRIZES</h2>
              <p>Rewards, goodies and swag for the teams that build the boldest ideas.</p>
            </header>

            <ul className="prizes__boards">
              {PRIZES.map((p) => (
                <li key={p.place} className={`prizes__board prizes__board--${p.place}`}>
                  <div className="prizes__face">
                    <img src={p.trophy} alt="" />
                    <div>
                      <p>
                        <b>{p.rank}</b> {p.title}
                      </p>
                      <strong>{p.amount}</strong>
                    </div>
                  </div>
                  <span className="prizes__lamps" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
