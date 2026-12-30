import { useEffect, useRef, useState } from 'react'
import { picture } from '@/images'
import './HallOfFame.css'

const TITLE = 'HALL OF FAME'
const TAGLINE = 'Proud moments from past editions.'

// Each achievement is a completed mission. `result` is the big headline; `focus` is the part of the photo kept in view when the screen crops it
const MISSIONS = [
  {
    result: 'Crew assembled!',
    stat: '500+',
    heading: '500+ In-house hackers',
    text: '500+ in-house hackers showed up ready to make magic happen. With their top-notch skills and boundless creativity, they turned every challenge into an opportunity and every idea into a masterpiece.',
    photo: '/about/builders.webp',
    focus: '45% 60%',
  },
  {
    result: 'History made!',
    stat: '1st',
    heading: "India's First AI-powered Hackathon",
    text: "We made history with India's first-ever AI-powered hackathon! Cutting-edge technology met inventive minds, sparking breakthroughs and excitement that set the stage for the future of tech.",
    photo: '/about/focus.webp',
    focus: '48% 50%',
  },
  {
    result: 'Level unlocked!',
    stat: '1st',
    heading: "Eastern India's 1st MLH In-Person Hackathon",
    text: 'We also achieved a major milestone by hosting the first-ever in-person MLH hackathon in Eastern India. The live coding sessions and electric atmosphere made it an unforgettable experience.',
    photo: '/about/talk.webp',
    focus: '72% 30%',
  },
  {
    result: 'Respect earned!',
    stat: '100%',
    heading: 'A timeless emotional treasure',
    text: "Every moment of our event was brimming with creativity, teamwork, and pure fun. From thrilling coding sprints to buzzing interactions, we're still riding the wave of excitement and can't wait for more!",
    photo: '/about/laughs.webp',
    focus: '52% 40%',
  },
  {
    result: 'Map expanded!',
    stat: '21',
    heading: 'Nation-wide expansion',
    text: 'Our event spanned 21 cities and over 30+ communities, bringing together a dazzling mix of talent and innovation. The collaboration was off the charts, creating a truly dynamic experience.',
    photo: '/about/mentors.webp',
    focus: '50% 40%',
  },
  {
    result: 'New high score!',
    stat: '7000+',
    heading: 'Whopping 7000+ registrations',
    text: 'We blew everyone away with over 7,000+ registrations! The hype was real, and the energy in the air was absolutely electric. Our event set a new standard for excitement!',
    photo: '/about/lab.webp',
    focus: '40% 60%',
  },
]

// Scroll distances in screen heights. Their total sets the section's height in HallOfFame.css
const REST_VH = 0.6 // each mission holds still for this long
const WIPE_VH = 0.6 // and the next photo takes this long to wipe across
const ENTER_VH = 0.35 // the first result lands when the section is this close to filling the screen
const SMOOTHING = 0.1 // 0-1: how much of the gap to the scroll position closes every 1/60 s; lower = heavier

const clamp = (v: number) => Math.min(1, Math.max(0, v))

// The missions of past editions, shown like the end of a mission in the game: pinned while the scroll wipes from one
// photo to the next, with a menu to jump between them
export default function HallOfFame({ id = 'hall-of-fame' }: { id?: string }) {
  const ref = useRef<HTMLElement>(null)
  const snapRef = useRef(false) // set by the menu: go straight there instead of gliding past the missions between
  const [active, setActive] = useState(-1) // -1: nothing yet

  useEffect(() => {
    const section = ref.current
    if (!section) return
    const panel = section.firstElementChild as HTMLElement
    const photos = [...section.querySelectorAll<HTMLElement>('.hall__photos img')]
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let last = 0
    let current: number | null = null // scrolled distance in screen heights, trailing behind the real one
    let drawn = -1

    // Decoded before they are needed, so the first change to each photo does not stutter
    photos.forEach((photo) => (photo as HTMLImageElement).decode().catch(() => {}))

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const frames = Math.min(4, (now - last) / (1000 / 60)) // the same speed on 60 and 120 Hz screens
      last = now
      const vh = panel.clientHeight
      const top = section.getBoundingClientRect().top / vh
      const target = Math.min(section.offsetHeight / vh - 1, Math.max(0, -top))
      const snap = current === null || snapRef.current || calm.matches || Math.abs(target - current) < 0.0005
      snapRef.current = false
      current = snap ? target : current! + (target - current!) * (1 - (1 - SMOOTHING) ** frames)

      // Whole numbers are missions at rest, anything between is a wipe
      let position = 0
      for (let i = 1; i < MISSIONS.length; i++) {
        position += clamp((current - i * REST_VH - (i - 1) * WIPE_VH) / WIPE_VH)
      }
      if (calm.matches) position = Math.round(position)
      setActive(top > ENTER_VH ? -1 : Math.round(position))
      if (position === drawn) return
      drawn = position

      photos.forEach((photo, i) => {
        const shown = clamp(position - i + 1) // how far this photo has wiped in over the one before
        const covered = position >= i + 1
        photo.style.opacity = shown > 0 && !covered ? '1' : '0'
        photo.style.clipPath = shown < 1 ? `inset(0 ${(1 - shown) * 100}% 0 0)` : 'none'
        photo.style.transform = `scale(${1.08 - 0.08 * shown})`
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

  // The scroll position decides which mission shows, so picking one moves the page to the middle of its rest
  const pick = (i: number) => {
    const section = ref.current
    if (!section) return
    const vh = (section.firstElementChild as HTMLElement).clientHeight
    const top = section.getBoundingClientRect().top + window.scrollY
    snapRef.current = true
    window.scrollTo({ top: top + ((i + 0.5) * REST_VH + i * WIPE_VH) * vh, behavior: 'instant' })
  }

  const mission = MISSIONS[active]

  return (
    <section ref={ref} id={id} className="hall">
      <div className="hall__panel">
        <div className="hall__photos">
          {MISSIONS.map((m) => (
            <img
              key={m.photo}
              {...picture(m.photo, '(max-width: 800px) 480px, max(100vw, 150vh)')}
              alt=""
              style={{ objectPosition: m.focus }}
            />
          ))}
        </div>

        <div className="hall__menu">
          <h2>{TITLE}</h2>
          <p>{TAGLINE}</p>
          <ol>
            {MISSIONS.map((m, i) => (
              <li key={m.heading}>
                <button type="button" aria-current={i === active || undefined} onClick={() => pick(i)}>
                  <span>{m.heading}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>

        <div className="hall__result" aria-live="polite">
          {mission && (
            // the key restarts the entrance for every mission
            <div key={active}>
              <strong className="hall__passed">{mission.result}</strong>
              <div className="hall__report">
                <span className="hall__stat">{mission.stat}</span>
                <div>
                  <h3>{mission.heading}</h3>
                  <p>{mission.text}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
