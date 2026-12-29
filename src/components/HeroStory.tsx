import { useEffect, useRef, type ReactNode } from 'react'
import './HeroStory.css'

// The storyboard: one step per number, in order
const STEPS = [
  { value: '500+', title: 'Hackers', text: 'Building side by side at IEM Gurukul Campus.' },
  { value: '6K+', title: 'Registrations', text: 'Everybody wants in on Diversion.' },
  { value: '550$', title: 'Prize pool', text: 'Up for grabs for the boldest builds.' },
]

const SMOOTHING = 0.12 // 0-1: how quickly everything catches up with the scroll position
const TRANSITION_VH = 0.8 // scroll distance (in viewport heights) spent cross-fading hero -> storyboard
const STEP_VH = 1.1 // scroll distance from one number to the next
const HOLD = 0.4 // share of each step during which the number rests before rolling on
const FADE_VH = 0.6 // the storyboard fades out over this much scrolling at the very end, as About slides over it
const SPACING = 64 // distance between two numbers on the drum, in % of the pill's height

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const ease = (t: number) => t * t * (3 - 2 * t)

interface Props {
  children: ReactNode // the hero, pinned on top until the transition runs
}

// Pins the hero, cross-fades it into the storyboard, then rolls through the numbers as the page is scrolled
export default function HeroStory({ children }: Props) {
  const sectionRef = useRef<HTMLElement>(null)
  const heroRef = useRef<HTMLDivElement>(null)
  const storyRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    const hero = heroRef.current
    const story = storyRef.current
    if (!section || !hero || !story) return

    const all = (selector: string) => [...story.querySelectorAll<HTMLElement>(selector)]
    const smoothing = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : SMOOTHING

    let current: number | null = null
    let drawn = NaN
    let styled: Element | null = null
    let frame = 0

    const tick = () => {
      frame = requestAnimationFrame(tick)
      const vh = window.innerHeight
      const range = section.offsetHeight - vh
      const target = Math.min(range, Math.max(0, -section.getBoundingClientRect().top))
      current = current === null || Math.abs(target - current) < 0.1 ? target : current + (target - current) * smoothing
      // Nothing moved since the last frame: skip the work (in viewports, so a resize still redraws).
      // The elements are looked up again each time, and new ones (a live code update can swap them) force a redraw
      const at = current / vh
      const first = story.querySelector('[data-part="value"]')
      if (at === drawn && first === styled) return
      drawn = at
      styled = first

      const pill = all('[data-part="pill"]')[0]
      const lifted = all('[data-lift]')
      const values = all('[data-part="value"]')
      const captions = all('[data-part="caption"]')

      // Hero fades out, storyboard fades in; at the end the storyboard fades away under About
      const t = ease(clamp(at / TRANSITION_VH))
      const enter = ease(clamp((t - 0.2) / 0.8))
      const leave = ease(clamp((at - (range / vh - FADE_VH)) / FADE_VH))
      hero.style.opacity = String(1 - t)
      hero.style.pointerEvents = t > 0.5 ? 'none' : 'auto'
      story.style.opacity = String(enter * (1 - leave))
      // During the last viewport the pill and texts scroll up and away, just ahead of the About heading
      const lift = Math.max(0, current - (range - vh))
      for (const el of lifted) el.style.translate = `0 ${-lift}px`

      // Position on the drum: -1 before the first number, then 0, 1, 2 with a rest at each one
      const steps = Math.min(STEPS.length - 1, Math.max(0, (at - TRANSITION_VH) / STEP_VH))
      const step = Math.floor(steps)
      const position = step + ease(clamp((steps - step - HOLD) / (1 - HOLD))) - (1 - enter)

      values.forEach((el, i) => {
        const d = i - position
        const far = Math.min(1, Math.abs(d))
        el.style.transform = `translateY(${d * SPACING}%) rotateX(${Math.max(-80, Math.min(80, d * -48))}deg) scale(${1 - far * 0.18})`
        el.style.opacity = String(Math.abs(d) >= 1.5 ? 0 : 1 - far * 0.72)
      })
      captions.forEach((el, i) => {
        const d = i - position
        el.style.transform = `translateY(${d * 3.5}rem)`
        el.style.opacity = String(clamp(1 - Math.abs(d) * 2))
      })

      // The pill opens up on entry and stretches a little while a number is rolling through it
      const rolling = Math.sin(Math.PI * (Math.max(0, position) % 1))
      pill.style.transform = `scale(${(0.6 + 0.4 * enter) * (1 + 0.05 * rolling)}, ${(0.6 + 0.4 * enter) * (1 - 0.05 * rolling)})`
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <section ref={sectionRef} className="hero-story">
      <div className="hero-story__sticky">
        <div ref={heroRef} className="hero-story__layer">
          {children}
        </div>

        <div ref={storyRef} className="hero-story__layer hero-story__layer--story">
          {/* the animated parts repeat and overlap, so screen readers get this plain list instead */}
          <ul className="hero-story__sr">
            {STEPS.map((s) => (
              <li key={s.value}>{`${s.value} ${s.title}. ${s.text}`}</li>
            ))}
          </ul>

          <div className="hero-story__visual" aria-hidden="true">
            <div data-lift className="hero-story__stack hero-story__captions">
              {STEPS.map((s) => (
                <div key={s.value} data-part="caption" className="hero-story__caption">
                  <strong>{s.title}</strong>
                  <p>{s.text}</p>
                </div>
              ))}
            </div>

            <div data-lift data-part="pill" className="hero-story__pill">
              <div className="hero-story__drum">
                {STEPS.map((s) => (
                  <span key={s.value} data-part="value" className="hero-story__value">
                    {s.value}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
