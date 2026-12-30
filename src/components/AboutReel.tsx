import { useCallback, useEffect, useRef, useState } from 'react'
import { Lightbox } from './About'
import { createReel, TRAIL } from './reelRenderer'
import { picture, pictureFor } from '@/images'
import './AboutReel.css'

const PHOTOS = [
  { name: 'The Prizes', file: 'prizes', focus: 0.45, alt: 'A participant receiving a prize on stage' },
  { name: 'The Talks', file: 'talk', focus: 0.5, alt: 'A speaker at the podium, pointing to the audience' },
  { name: 'The Lab', file: 'lab', focus: 0.8, alt: 'A row of participants working behind their laptops' },
  { name: 'The Ideas', file: 'ideas', focus: 0.5, alt: 'Two teammates talking over a laptop' },
  { name: 'The Mentors', file: 'mentors', focus: 0.5, alt: 'Mentors talking a team through their project' },
  { name: 'The Focus', file: 'focus', focus: 0.7, alt: 'A team of four busy at their laptops' },
  { name: 'The Crew', file: 'crew', focus: 0.4, alt: 'Three organizers around a laptop at the podium' },
  { name: 'The Coordinators', file: 'coordinators', focus: 0.2, alt: 'Five event coordinators in white Diversion shirts and hoodies' },
  { name: 'The Builders', file: 'builders', focus: 0.7, alt: 'Participants looking up from their laptops' },
  { name: 'The Laughs', file: 'laughs', focus: 0.4, alt: 'Three organizers laughing at something on a laptop' },
  { name: 'The Deep Work', file: 'deep-work', focus: 0.6, alt: 'Participants concentrating on their screens' },
  { name: 'The Winners', file: 'winners', focus: 0.4, alt: 'A winning team holding up their certificates' },
].map((photo) => ({ ...photo, file: `/about/${photo.file}.webp` }))

const SCROLL_SHARE = 0.65 // page scroll needed for each pixel the column moves
const MARGIN = 0.11 // space above the first photo and below the last (of the screen height), level with the heading
const COLUMN_EASE = 7 // how quickly the column catches up with the scroll (per second)
const MAX_BEND = 0.42 // how far the ends widen or narrow at full speed
const POINTER_EASE = 16 // how quickly the liquid follows the pointer
const TRAIL_LIFE = 1.15 // seconds before the end of the trail has dried up
const MAX_DPR = 1.5 // sharp enough, and light on the graphics card

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

export default function AboutReel({ id = 'about' }: { id?: string }) {
  const [active, setActive] = useState(0)
  const [open, setOpen] = useState<number | null>(null)
  const [flat, setFlat] = useState(false) // no WebGL: plain photos instead
  const trackRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const goToRef = useRef<(index: number) => void>(() => {})
  const close = useCallback(() => setOpen(null), [])

  useEffect(() => {
    const track = trackRef.current!
    const stage = stageRef.current!
    const canvas = canvasRef.current!
    const reel = createReel(canvas, PHOTOS.map((photo) => ({ ...photo, file: pictureFor(photo.file, 0) })))
    if (!reel) return setFlat(true)

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const noHover = window.matchMedia('(hover: none)')

    // Sizes in CSS pixels, read from the marker element that CSS lays out
    const frame = stage.querySelector<HTMLElement>('.reel__frame')!
    let box = { width: 0, height: 0, centerX: 0, halfWidth: 0, photoHeight: 0, pitch: 1, start: 0, end: 0 }
    const measure = () => {
      const height = stage.clientHeight
      const pitch = frame.offsetHeight + Math.max(10, frame.offsetWidth * 0.045)
      // from the first photo whole at the top to the last one whole at the bottom
      const inset = height / 2 - frame.offsetHeight / 2 - height * MARGIN
      box = {
        width: stage.clientWidth,
        height,
        centerX: frame.offsetLeft + frame.offsetWidth / 2,
        halfWidth: frame.offsetWidth / 2,
        photoHeight: frame.offsetHeight,
        pitch,
        start: inset,
        end: pitch * (PHOTOS.length - 1) - inset,
      }
      track.style.setProperty('--travel', `${(box.end - box.start) * SCROLL_SHARE}px`)
    }
    measure()

    let position = box.start
    let current = 0 // the photo whose turn it is
    let bend = 0
    let pointer: { x: number; y: number } | null = null
    let head: { x: number; y: number } | null = null // follows the pointer with a little delay
    let presence = 0 // 0 to 1: the liquid grows in and dries up instead of popping
    let past: { x: number; y: number; r: number; t: number }[] = []
    const trail = new Float32Array(TRAIL * 3)
    let raf = 0
    let last = 0

    // The photo at a height of the stage
    const photoAt = (y: number) =>
      clamp(Math.round((y - box.height / 2 + position) / box.pitch), 0, PHOTOS.length - 1)
    const overPhoto = (p: { x: number; y: number }) => {
      const along = (p.y - box.height / 2 + position) / box.pitch
      const inRow = Math.abs(along - photoAt(p.y)) * box.pitch < box.photoHeight / 2
      return inRow && Math.abs(p.x - box.centerX) < box.halfWidth
    }

    const updateTrail = (now: number, dt: number) => {
      // no mouse on touch screens: a larger pool of colour wanders over the current photo by itself
      const t = now / 1000
      const target = noHover.matches && !calm.matches
        ? { x: box.centerX + Math.sin(t * 0.9) * box.halfWidth * 0.5, y: box.height / 2 - position + current * box.pitch + Math.sin(t * 1.35) * box.photoHeight * 0.2 }
        : pointer
      if (target) {
        head ??= { ...target }
        const k = calm.matches ? 1 : 1 - Math.exp(-POINTER_EASE * dt)
        head.x += (target.x - head.x) * k
        head.y += (target.y - head.y) * k
      }
      presence += ((target ? 1 : 0) - presence) * (1 - Math.exp(-6 * dt))
      if (!target && presence < 0.02) head = null

      const radius = (noHover.matches ? box.photoHeight * 0.34 : clamp(box.height * 0.085, 42, 95)) * presence
      if (head) past.unshift({ ...head, r: radius, t })
      past = past.filter((p) => t - p.t < TRAIL_LIFE)

      let from = 0
      for (let i = 0; i < TRAIL; i++) {
        const age = (i / (TRAIL - 1)) * TRAIL_LIFE
        while (from < past.length - 1 && t - past[from].t < age) from++
        const p = past[from]
        const fresh = p && t - p.t >= age - 0.06
        trail[i * 3] = p ? p.x : -9999
        trail[i * 3 + 1] = p ? p.y : -9999
        trail[i * 3 + 2] = p && fresh ? p.r * Math.pow(1 - age / TRAIL_LIFE, 0.6) : 0
      }
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now

      const goal = clamp(box.start - track.getBoundingClientRect().top / SCROLL_SHARE, box.start, box.end)
      const behind = goal - position
      position = calm.matches || Math.abs(behind) < 0.1 ? goal : position + behind * (1 - Math.exp(-COLUMN_EASE * dt))
      const wanted = calm.matches ? 0 : clamp(behind / (box.height * 0.45), -1, 1) * MAX_BEND
      bend += (wanted - bend) * (1 - Math.exp(-10 * dt))
      current = clamp(Math.round(((position - box.start) / (box.end - box.start)) * (PHOTOS.length - 1)), 0, PHOTOS.length - 1)
      updateTrail(now, dt)

      const onPhoto = pointer !== null && overPhoto(pointer)
      setActive(onPhoto ? photoAt(pointer!.y) : current)
      stage.style.cursor = onPhoto ? 'pointer' : ''

      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
      reel.draw({
        width: Math.round(box.width * dpr),
        height: Math.round(box.height * dpr),
        centerX: box.centerX * dpr,
        halfWidth: box.halfWidth * dpr,
        photoHeight: box.photoHeight * dpr,
        pitch: box.pitch * dpr,
        position: position * dpr,
        bend,
        time: (now / 1000) % 1000,
        trail: trail.map((n) => n * dpr),
      })
      raf = requestAnimationFrame(tick)
    }

    // Only draws while it can be seen
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf)
      if (!entry.isIntersecting) return
      last = performance.now()
      raf = requestAnimationFrame(tick)
    })
    seen.observe(stage)
    // The photos are fetched a little before they are needed
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        near.disconnect()
        reel.load()
      },
      { rootMargin: '200% 0px' },
    )
    near.observe(stage)
    const resized = new ResizeObserver(measure)
    resized.observe(stage)

    const place = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect()
      return { x: e.clientX - rect.left, y: e.clientY - rect.top }
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') pointer = place(e)
    }
    const onLeave = () => (pointer = null)
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element).closest('button')) return
      const at = place(e as PointerEvent)
      if (overPhoto(at)) setOpen(photoAt(at.y))
    }
    goToRef.current = (index) => {
      const top = track.getBoundingClientRect().top + window.scrollY + (index / (PHOTOS.length - 1)) * (box.end - box.start) * SCROLL_SHARE
      window.scrollTo({ top, behavior: calm.matches ? 'instant' : 'smooth' })
    }

    stage.addEventListener('pointermove', onMove)
    stage.addEventListener('pointerleave', onLeave)
    stage.addEventListener('click', onClick)
    return () => {
      cancelAnimationFrame(raf)
      seen.disconnect()
      near.disconnect()
      resized.disconnect()
      stage.removeEventListener('pointermove', onMove)
      stage.removeEventListener('pointerleave', onLeave)
      stage.removeEventListener('click', onClick)
    }
  }, [])

  return (
    <section id={id} className={`reel${flat ? ' reel--flat' : ''}`}>
      <div className="reel__side">
        <div className="reel__text">
          <h2>
            ABOUT
            <br />
            DIVERSION
          </h2>
          <h3>Where ideas turn into something real.</h3>
          <p>
            Diversion is IEM's annual flagship hackathon, a space where builders, designers and problem-solvers come
            together to create, learn and compete. Across every edition, students spend intense hours turning bold ideas
            into working projects.
          </p>
          <p>
            Organised by the IEM-ACM Student Chapter, Diversion brings together technology, collaboration and mentorship
            across fields like AI, web development, app development, IoT, cloud and more.
          </p>
        </div>
      </div>

      <div className="reel__track" ref={trackRef}>
        <div className="reel__stage" ref={stageRef}>
          <canvas className="reel__canvas" ref={canvasRef} aria-hidden="true" />
          <div className="reel__frame" />

          {/* what the canvas shows, for screen readers; also shown as it is when there is no WebGL */}
          <ul className="reel__photos">
            {PHOTOS.map((photo) => (
              <li key={photo.name}>
                <img {...picture(photo.file, '(max-width: 800px) 90vw, 31vw')} alt={photo.alt} loading="lazy" />
              </li>
            ))}
          </ul>

          <dl className="reel__facts">
            <div>
              <dt>Dates</dt>
              <dd>6-7 March 2027</dd>
            </div>
            <div>
              <dt>Venue</dt>
              <dd>IEM Gurukul Campus</dd>
            </div>
          </dl>

          <div className="reel__index">
            <span className="reel__index-title">Inside Diversion</span>
            {PHOTOS.map((photo, i) => (
              <button
                key={photo.name}
                type="button"
                className={i === active ? 'is-active' : undefined}
                aria-current={i === active}
                onClick={() => goToRef.current(i)}
              >
                {photo.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {open !== null && <Lightbox src={PHOTOS[open].file} alt={PHOTOS[open].alt} onClose={close} />}
    </section>
  )
}
