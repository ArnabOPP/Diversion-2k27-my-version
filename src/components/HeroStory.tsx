import { useEffect, useRef, type ReactNode } from 'react'
import { createOpening } from './heroOpening'
import { createStoryScene, SLATS } from './storyScene'
import './HeroStory.css'

// The storyboard, in order. `value` is the big first line; a \n in a title starts a new line. `side` is where the
// line that brings a step comes from: 1 is the right, -1 the left. For the first one it always rises from below.
// The pictures (picture-1.webp and, for bigger screens, a 4K version) are square with a transparent background and the artwork centred. Each step also has a Kolkata skyline
// behind it (story-skyline-1.svg and so on, in the same order): Howrah Bridge; Dakshineswar Temple and
// New Market; Victoria Memorial and St Paul's Cathedral
const STEPS: { value: string; title: string; text: string; picture: string; side: 1 | -1 }[] = [
  { value: '500+', title: 'Hackers', text: 'Building side by side at IEM Gurukul Campus.', picture: '/story-1', side: 1 },
  { value: '6K+', title: 'Registrations', text: 'Everybody wants in on Diversion.', picture: '/story-2', side: 1 },
  { value: 'Endless', title: 'Networking\nOpportunities', text: 'Meet fellow builders and make new connections.', picture: '/story-3', side: -1 },
]

const SMOOTHING = 0.13 // 0-1: how much of the gap to the scroll position closes every 1/60 s
// Scroll distances in viewport heights. Their total sets the section's height in HeroStory.css
const ENTER_VH = 0.8 // cross-fade from the hero to the first picture
const REST_VH = 0.5 // each picture holds still for this long; the change to the next one then takes exactly 1
const FADE_VH = 0.9 // at the very end the storyboard fades out, as About slides over it

const SWAY = 0.27 // radians the picture turns to each side while the page scrolls
const NOD = 0.24 // radians it leans over, and
const STEP_BACK = 0.3 // picture sizes it moves away, halfway through a change
const TILT = 58 // degrees the headings lean back when they are at the edge of the screen
const BAND = 7 // slats behind the line that are flipping at the same time
const GAP = 0.047 // screen widths between a line that moves sideways and the words it carries
const CREEP = 0.1 // how much of the rising line's movement the last heading follows as About slides over it
const PHONE = '(max-width: 800px)' // headings stay in place here, as they would run into the picture

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const ease = (t: number) => t * t * (3 - 2 * t)

interface Props {
  children: ReactNode // the hero, pinned on top until the transition runs
}

// Pins the hero and cross-fades it into the storyboard. A thin line sweeps over the pinned scene again and again: up
// the screen for the first step, then in from the right or the left. It carries the next words with it, wipes away the
// old ones, and flips the slats of the picture over to the next one as it passes. The picture is a thick sticker that
// turns in space (storyScene.ts), and the skylines fold away and stand up like the pages of a pop-up book
export default function HeroStory({ children }: Props) {
  const sectionRef = useRef<HTMLElement>(null)
  const heroRef = useRef<HTMLDivElement>(null)
  const storyRef = useRef<HTMLDivElement>(null)
  const lineRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    const hero = heroRef.current
    const story = storyRef.current
    const line = lineRef.current
    const canvas = canvasRef.current
    if (!section || !hero || !story || !line || !canvas) return

    const skylines = [...story.querySelectorAll<HTMLElement>('.hero-story__skyline')]
    const panels = [...story.querySelectorAll<HTMLElement>('.hero-story__panel')]
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches // no turning, flipping or folding
    const smoothing = calm ? 1 : SMOOTHING
    const phone = window.matchMedia(PHONE)
    const scene = createStoryScene(canvas, STEPS.map((step) => `${step.picture}${phone.matches ? '' : '-4k'}.webp`))
    // Without WebGL the pictures stand there as they are and the line wipes from one to the next
    const flats = [...story.querySelectorAll<HTMLImageElement>('.hero-story__flat')]
    if (!scene)
      flats.forEach((flat, i) => {
        flat.src = `${STEPS[i].picture}.webp`
        flat.style.visibility = 'visible'
      })
    const box = flats[0]
    const opening = createOpening(hero)
    let current: number | null = null
    let drawn = ''
    let frame = 0
    let last = 0

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const frames = Math.min(4, (now - last) / (1000 / 60)) // keeps the speed equal on 60 and 120 Hz screens
      last = now
      const vh = story.clientHeight
      const range = section.offsetHeight - vh
      const target = Math.min(range, Math.max(0, -section.getBoundingClientRect().top))
      current = current === null || Math.abs(target - current) < 0.1 ? target : current + (target - current) * (1 - (1 - smoothing) ** frames)
      // Nothing changed since the last frame: skip the work
      const key = `${current} ${target} ${vh} ${hero.querySelector('img')?.complete} ${hero.querySelector<HTMLImageElement>('.hero__chars')?.offsetHeight} ${story.clientWidth} ${phone.matches} ${scene?.version}`
      if (key === drawn) return
      drawn = key

      // Hero fades out, storyboard fades in; at the end the storyboard fades away under About
      const start = parseFloat(getComputedStyle(section).getPropertyValue('--opening')) || 0
      opening.draw(start ? current / vh / start : 1, story.clientWidth, vh)
      const at = Math.max(0, current / vh - start)
      const t = ease(clamp(at / ENTER_VH))
      const enter = ease(clamp((t - 0.2) / 0.8))
      const leave = ease(clamp((at - (range / vh - start - FADE_VH)) / FADE_VH))
      hero.style.opacity = String(1 - t)
      hero.style.pointerEvents = t > 0.5 ? 'none' : 'auto'
      story.style.opacity = String(enter * (1 - leave))

      // Position in the story: -1 is before the first picture, whole numbers are at rest, STEPS.length is gone.
      // The last change follows the real scroll position, because its line is the top edge of About
      const exit = Math.max(0, target - (range - vh)) / vh
      let position = enter - 1
      for (let i = 1; i < STEPS.length; i++) position += clamp(at - ENTER_VH - i * REST_VH - (i - 1))
      if (exit > 0) position = STEPS.length - 1 + exit

      const from = Math.floor(position)
      const progress = position - from
      const lineY = (1 - progress) * vh
      const width = story.clientWidth
      // Between two steps the line moves sideways; the first step rises, and About covers the last one from below
      const sideways = from >= 0 && from < STEPS.length - 1
      const side = sideways ? STEPS[from + 1].side : 0
      const near = progress < 0.5 ? from : from + 1 // with reduced motion, this step simply takes over
      const lineX = (side > 0 ? 1 - progress : progress) * width
      // What is left of step i when the line, at this place in a box, has uncovered the next step up to there
      const wipe = (i: number, place: number, size: number) => {
        const edge = Math.min(size, Math.max(0, place))
        return (i === from) === side > 0 ? `inset(0 ${size - edge}px 0 0)` : `inset(0 0 0 ${edge}px)`
      }

      line.classList.toggle('hero-story__line--upright', sideways)
      line.style.transform = sideways ? `translateX(${lineX}px)` : `translateY(${lineY}px)`
      line.style.opacity = progress > 0 && !(sideways && calm) ? '1' : '0'

      panels.forEach((panel, i) => {
        const leaving = i === from
        const shown = sideways && calm ? i === near : leaving || (i === from + 1 && progress > 0)
        panel.style.visibility = shown ? 'visible' : 'hidden'
        if (!shown) return
        const set = (name: string, value: string) => panel.style.setProperty(name, value)
        for (const words of panel.children as HTMLCollectionOf<HTMLElement>) {
          // The next words hang on to the line until they are in their place
          const [left, right] = [words.offsetLeft, words.offsetLeft + words.offsetWidth]
          const across =
            !sideways || calm || leaving ? 0
            : side > 0 ? Math.max(0, lineX + GAP * width - left)
            : Math.min(0, lineX - GAP * width - right)
          words.style.setProperty('--across', `${across}px`)
          words.style.setProperty('--swing', `${(-across / width) * TILT}deg`)
        }
        if (sideways) {
          panel.style.clipPath = calm ? 'none' : wipe(i, lineX, width)
          set('--travel', '0px')
          set('--lean', '0deg')
          set('--title', '1')
          return
        }
        // The rising line uncovers the first words and covers the last ones. On wide screens the heading travels with it
        const travel = phone.matches ? 0 : leaving ? -CREEP * (vh - lineY) : lineY
        const lean = calm ? 0 : leaving ? -progress * TILT * 0.6 : ease(1 - progress) * TILT
        panel.style.clipPath = leaving ? `inset(0 0 ${vh - lineY}px 0)` : `inset(${lineY}px 0 0 0)`
        set('--travel', `${travel}px`)
        set('--lean', `${lean}deg`)
        set('--title', String(leaving && !phone.matches ? 1 - clamp((progress - 0.25) / 0.4) : 1))
      })

      // The picture sways as the page scrolls: straight in the middle of a rest, leaning back halfway through a change
      const phase = calm ? 0 : ((at - ENTER_VH - REST_VH / 2) / (1 + REST_VH)) * Math.PI * 2
      const away = (1 - Math.cos(phase)) / 2

      // The old skyline folds back onto the ground while the line wipes it away, and the next one stands up behind the
      // line. The last one stays until it has faded out behind About
      skylines.forEach((skyline, i) => {
        const leaving = i === from
        let up = 0
        if (leaving) up = sideways ? 1 - ease(clamp((progress - 0.35) / 0.6)) : 1
        else if (i === from + 1) up = sideways ? clamp((progress - 0.05) / 0.6) : clamp((progress - 0.35) / 0.55)
        if (calm) up = i === (sideways ? near : Math.max(0, from)) ? 1 : 0
        else if (i === from + 1) up = ease(up) + Math.sin(up * Math.PI) * 0.1 * up // a little too far, and back
        skyline.style.visibility = up > 0.001 ? 'visible' : 'hidden'
        const wide = skyline.offsetWidth
        const drift = -Math.sin(phase) * 0.011 * wide
        skyline.style.clipPath = sideways && !calm ? wipe(i, (lineX - drift - wide / 2) / 1.03 + wide / 2, wide) : 'none'
        skyline.style.transform = `translateX(${drift}px) perspective(110vh) rotateX(${(1 - up) * 90}deg) scale(1.03)`
      })

      const size = box.offsetWidth
      const [x, y] = [box.offsetLeft + size / 2, box.offsetTop + size / 2]
      const still = calm ? (sideways || from < 0 ? near : from) : null
      // The slats the line has passed flip over from one picture to the next (or from and to nothing, at both ends)
      const band = Math.min((BAND * size) / SLATS, sideways ? box.offsetLeft * 0.9 : size)
      const slat = (place: number) => {
        const passed = sideways ? (x + (place - 0.5) * size - lineX) * side : y + (place - 0.5) * size - lineY
        return ease(clamp(passed / band)) * Math.PI * (side || 1)
      }
      scene?.draw({
        width, height: vh, size,
        travel: calm ? 0 : at,
        sticker: {
          picture: still ?? from,
          behind: still ?? from + 1,
          x, y,
          yaw: Math.sin(phase) * SWAY,
          pitch: -away * NOD,
          back: away * STEP_BACK,
          upright: sideways,
          slat: calm ? () => 0 : slat,
        },
      })
      if (!scene)
        flats.forEach((flat, i) => {
          const edge = Math.min(size, Math.max(0, lineY - box.offsetTop))
          const shown = sideways && calm ? i === near : i === from || i === from + 1
          flat.style.clipPath = !shown ? 'inset(100% 0 0 0)' : sideways ? (calm ? 'none' : wipe(i, lineX - box.offsetLeft, size)) : i === from ? `inset(0 0 ${size - edge}px 0)` : `inset(${edge}px 0 0 0)`
        })
    }

    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      opening.close()
      scene?.close()
    }
  }, [])

  return (
    <section ref={sectionRef} className="hero-story">
      <div className="hero-story__sticky">
        <div ref={heroRef} className="hero-story__layer">
          {children}
        </div>

        <div ref={storyRef} className="hero-story__layer hero-story__layer--story">
          {/* the animated parts overlap, so screen readers get this plain list instead */}
          <ul className="hero-story__sr">
            {STEPS.map((s) => (
              <li key={s.title}>{`${s.value} ${s.title}. ${s.text}`}</li>
            ))}
          </ul>

          <div aria-hidden="true">
            {STEPS.map((s, i) => (
              <img key={s.title} className="hero-story__skyline" src={`/story-skyline-${i + 1}.svg`} alt="" />
            ))}
            {/* they mark the picture's place, and only show a picture themselves without WebGL */}
            {STEPS.map((s) => (
              <img key={s.title} className="hero-story__flat" alt="" />
            ))}
            <canvas ref={canvasRef} className="hero-story__scene" />
            {STEPS.map((s) => (
              <div key={s.title} className="hero-story__panel">
                <div className="hero-story__heading">
                  <b>{s.value}</b>
                  <strong>{s.title}</strong>
                </div>
                <p>{s.text}</p>
              </div>
            ))}
            <div ref={lineRef} className="hero-story__line" />
          </div>
        </div>
      </div>
    </section>
  )
}
