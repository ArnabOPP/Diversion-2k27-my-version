import { useEffect, useRef, type ReactNode } from 'react'
import './HeroStory.css'

// The storyboard, in order. `value` is the big first line; a \n in a title starts a new line.
// The pictures are square with a transparent background and the artwork centred. Each step also has a Kolkata skyline
// behind it (story-skyline-1.svg and so on, in the same order): Howrah Bridge; Dakshineswar Temple and
// New Market; Victoria Memorial and St Paul's Cathedral
const STEPS: { value: string; title: string; text: string; picture: string }[] = [
  { value: '500+', title: 'Hackers', text: 'Building side by side at IEM Gurukul Campus.', picture: '/story-1.webp' },
  { value: '6K+', title: 'Registrations', text: 'Everybody wants in on Diversion.', picture: '/story-2.webp' },
  { value: 'Endless', title: 'Networking\nOpportunities', text: 'Meet fellow builders and make new connections.', picture: '/story-3.webp' },
]

const SMOOTHING = 0.13 // 0-1: how much of the gap to the scroll position closes every 1/60 s
// Scroll distances in viewport heights. Their total sets the section's height in HeroStory.css
const ENTER_VH = 0.8 // cross-fade from the hero to the first picture
const REST_VH = 0.4 // each picture holds still for this long; the change to the next one then takes exactly 1
const FADE_VH = 0.9 // at the very end the storyboard fades out, as About slides over it

const ROWS = 26 // each picture is cut into this many strips
const BAND = 6 // strips below the line that are still changing over
const CREEP = 0.1 // how much of the line's movement the outgoing heading follows
const PHONE = '(max-width: 800px)' // headings stay in place here, as they would run into the picture

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const ease = (t: number) => t * t * (3 - 2 * t)

interface Props {
  children: ReactNode // the hero, pinned on top until the transition runs
}

// Pins the hero and cross-fades it into the storyboard. From there a thin line scrolls up the screen again and
// again, bringing the next heading with it and uncovering the next text, and as it passes over the pinned picture, the picture's strips switch to the
// next one like closing blinds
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
    const ctx = canvas?.getContext('2d')
    if (!section || !hero || !story || !line || !canvas || !ctx) return

    const skylines = [...story.querySelectorAll<HTMLElement>('.hero-story__skyline')]
    const panels = [...story.querySelectorAll<HTMLElement>('.hero-story__panel')]
    const smoothing = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : SMOOTHING

    const images = STEPS.map((step) => {
      const image = new Image()
      image.src = step.picture
      return image
    })
    let fitted: HTMLCanvasElement[] = [] // the images at the size they are shown, so that drawing them is a plain copy
    let fittedFor = ''
    const phone = window.matchMedia(PHONE)
    // The size is known before the whole file has arrived, so check for both
    const isLoaded = (image: HTMLImageElement) => image.complete && image.naturalWidth > 0
    const loaded = () => images.filter(isLoaded).length
    let current: number | null = null
    let drawn = ''
    let frame = 0
    let last = 0

    // Draws picture `from`, with picture `to` coming through below the line. Either can be missing (nothing there)
    const drawPicture = (from: number, to: number, lineY: number) => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const size = Math.round(canvas.clientWidth * dpr)
      if (canvas.width !== size) canvas.width = canvas.height = size
      ctx.clearRect(0, 0, size, size)
      if (fittedFor !== `${size} ${loaded()}`) {
        fittedFor = `${size} ${loaded()}`
        fitted = images.map((image) => {
          const copy = document.createElement('canvas')
          copy.width = copy.height = size
          const to = copy.getContext('2d')
          if (to && isLoaded(image)) {
            to.imageSmoothingQuality = 'high'
            to.drawImage(image, 0, 0, size, size)
          }
          return copy
        })
      }

      const lineAt = (lineY - canvas.offsetTop) * dpr
      const strip = (picture: number, top: number, bottom: number) => {
        if (!fitted[picture] || bottom <= top) return
        ctx.drawImage(fitted[picture], 0, top, size, bottom - top, 0, top, size, bottom - top)
      }

      if (lineAt >= size) return strip(from, 0, size) // nothing switching: draw it in one piece
      for (let row = 0; row < ROWS; row++) {
        // edges on whole pixels, so no seams show between the strips
        const top = Math.round((row * size) / ROWS)
        const bottom = Math.round(((row + 1) * size) / ROWS)
        const next = Math.round((bottom - top) * clamp((top - lineAt) / ((BAND * size) / ROWS))) // how much of this strip has switched, from its bottom
        strip(from, top, bottom - next)
        strip(to, bottom - next, bottom)
      }
    }

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const frames = Math.min(4, (now - last) / (1000 / 60)) // keeps the speed equal on 60 and 120 Hz screens
      last = now
      const vh = story.clientHeight
      const range = section.offsetHeight - vh
      const target = Math.min(range, Math.max(0, -section.getBoundingClientRect().top))
      current = current === null || Math.abs(target - current) < 0.1 ? target : current + (target - current) * (1 - (1 - smoothing) ** frames)
      // Nothing changed since the last frame: skip the work
      const key = `${current} ${target} ${vh} ${canvas.clientWidth} ${phone.matches} ${loaded()}`
      if (key === drawn) return
      drawn = key

      // Hero fades out, storyboard fades in; at the end the storyboard fades away under About
      const at = current / vh
      const t = ease(clamp(at / ENTER_VH))
      const enter = ease(clamp((t - 0.2) / 0.8))
      const leave = ease(clamp((at - (range / vh - FADE_VH)) / FADE_VH))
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
      line.style.transform = `translateY(${lineY}px)`
      line.style.opacity = progress > 0 ? '1' : '0'

      // The line uncovers the next words and covers the old ones. On wide screens the headings also travel with it
      panels.forEach((panel, i) => {
        const leaving = i === from
        const shown = leaving || (i === from + 1 && progress > 0)
        panel.style.visibility = shown ? 'visible' : 'hidden'
        if (!shown) return
        const travel = phone.matches ? 0 : leaving ? -CREEP * (vh - lineY) : lineY
        panel.style.clipPath = leaving ? `inset(0 0 ${vh - lineY}px 0)` : `inset(${lineY}px 0 0 0)`
        panel.style.setProperty('--travel', `${travel}px`)
        panel.style.setProperty('--title', String(leaving && !phone.matches ? 1 - clamp((progress - 0.25) / 0.4) : 1))
      })
      // The skylines switch at the line too, except that the last one stays until it has faded out behind About.
      // The others are cut away rather than hidden, so the browser has them ready before they are needed
      skylines.forEach((skyline, i) => {
        const bottom = skyline.offsetTop + skyline.offsetHeight
        const last = from === STEPS.length - 1
        const cut =
          i === from ? (last ? '0' : `0 0 ${Math.max(0, bottom - lineY)}px 0`)
          : i === from + 1 ? `${Math.max(0, lineY - skyline.offsetTop)}px 0 0 0`
          : '0 0 100% 0'
        skyline.style.clipPath = `inset(${cut})`
      })
      drawPicture(from, from + 1, lineY)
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
            <canvas ref={canvasRef} className="hero-story__picture" />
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
