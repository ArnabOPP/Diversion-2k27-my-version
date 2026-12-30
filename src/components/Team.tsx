import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import TeamPortrait, { type Look } from './TeamPortrait'
import { picture } from '@/images'
import { PHONE } from '@/usePhone'
import './Team.css'

interface Member {
  name: string
  role: string
  photo?: string // cut-out with a transparent background, in public/ (black and white until hovered)
  linkedin?: string // full address; the whole column links to it
  look: Look // the drawn stand-in used until there is a photo
}

const MEMBERS: Member[] = [
  { name: 'Ahir', role: 'Lead Organizer', photo: 'team/lead-organizer.webp', look: { hair: 'swept', skin: ['#f0c3a0', '#a86a48'], jacket: ['#2f4a86', '#101c3c'], hairTone: '#5a3a28' } },
  { name: 'Diptomoy', role: 'Lead Organizer', photo: 'team/diptomoy.webp', look: { hair: 'long', skin: ['#f6d0b4', '#bd8160'], jacket: ['#c2456a', '#6a1c3a'], hairTone: '#7a4526', flip: true } },
  { name: 'Swarupa', role: 'Social Media', photo: 'team/swarupa.webp', look: { hair: 'curly', skin: ['#e8b48c', '#96603c'], jacket: ['#1f6b63', '#08302e'], hairTone: '#3f2a1e' } },
  { name: 'Sampurnaa', role: 'Media', photo: 'team/sampurna.webp', look: { hair: 'bob', skin: ['#d9a077', '#85502f'], jacket: ['#d98a2b', '#7c4310'], hairTone: '#33211a' } },
  { name: 'Parigya', role: 'PR', photo: 'team/parigya.webp', look: { hair: 'buzz', skin: ['#8d5a3c', '#432617'], jacket: ['#5b3a8c', '#22123f'], hairTone: '#241a16', flip: true } },
  { name: 'Ritankar', role: 'Logistics', photo: 'team/ritankar.webp', look: { hair: 'waves', skin: ['#f2c6a6', '#b0765a'], jacket: ['#3f7fb8', '#173c60'], hairTone: '#6b3f22' } },
  { name: 'Subhamita', role: 'Graphics', photo: 'team/subhamita.webp', look: { hair: 'short', skin: ['#e2ab82', '#8e5a3a'], jacket: ['#a83232', '#4a0f12'], hairTone: '#38261c', flip: true } },
  { name: 'Adrija', role: 'Documentation', photo: 'team/adrija.webp', look: { hair: 'bun', skin: ['#c08a62', '#6d4229'], jacket: ['#2f7d4a', '#0e3a20'], hairTone: '#3a2620' } },
]

const STRIP_EASE = 9 // how quickly the strip catches up with the drag (per second); lower = heavier
const THROW = 0.22 // seconds of travel added when the strip is let go while moving
const CLICK_SLOP = 6 // px of movement before a press counts as a drag rather than a click
const HOVER_SLOP = 12 // px the mouse has to move after a scroll before it picks the member again
const SCROLL_REST = 200 // ms without scrolling before the mouse may pick

const LAST = MEMBERS.length - 1

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

export default function Team({ id = 'team' }: { id?: string }) {
  const [active, setActive] = useState(0)
  const trackRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const stripRef = useRef<HTMLUListElement>(null)
  const revealRef = useRef<(index: number) => void>(() => {})

  // The strip trails behind the scroll and the pointer, so it is moved outside React, one frame at a time.
  // Its place is kept as progress from 0 (first member at the left edge) to 1 (last member at the right edge), so
  // member i is at its best at i / LAST. The page scroll rests half a turn at both ends, which makes all turns equal
  useEffect(() => {
    const track = trackRef.current!
    const stage = stageRef.current!
    const strip = stripRef.current!
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const phone = window.matchMedia(PHONE)
    const columns = [...strip.children] as HTMLElement[]

    let at = 0 // where the strip is
    let goal = 0 // where it is heading
    let mouse: { x: number; y: number } | null = null // relative to the stage; null while it is elsewhere or the page scrolls
    let pointer = { x: 0, y: 0 } // the mouse's last place on the screen
    let hold: { x: number; y: number } | null = null // where it was when the page last scrolled
    let scrolledAt = 0
    let drag: { startX: number; from: number; lastX: number; lastT: number; speed: number } | null = null
    let moved = false
    let picked = false // the active column was chosen by keyboard, so the strip's progress leaves it alone
    let synced = -1 // the page position the strip itself asked for
    let frame = 0
    let last = 0

    const travel = () => Math.max(0, strip.scrollWidth - stage.clientWidth)
    const reach = () => travel() || stage.clientWidth // px of dragging from the first member to the last

    // The panel stays pinned while the page scrolls this far (set by the track's height in Team.css)
    const pinStart = () => track.getBoundingClientRect().top + window.scrollY
    const pinLength = () => track.offsetHeight - (track.firstElementChild as HTMLElement).offsetHeight
    const isPinned = () => {
      const down = window.scrollY - pinStart()
      return down >= -1 && down <= 1 + pinLength()
    }

    // After a drag, a key press or a sideways swipe: move the page to the spot that matches the strip
    const syncPage = () => {
      const top = Math.round(pinStart() + ((goal * LAST + 0.5) / MEMBERS.length) * pinLength())
      const pinned = isPinned()
      if (pinned) synced = top
      window.scrollTo({ top, behavior: pinned ? 'instant' : 'smooth' })
    }

    // The column under a point of the stage becomes the active one; it stays active when the pointer leaves
    const activateAt = (stageX: number) => {
      for (let i = 0; i < columns.length; i++) {
        const left = columns[i].offsetLeft - at * travel()
        if (stageX >= left && stageX < left + columns[i].offsetWidth) return setActive(i)
      }
    }

    const activateByProgress = () => setActive(clamp(Math.round(at * LAST), 0, LAST))

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const follow = (rate: number) => (calm.matches ? 1 : 1 - Math.exp(-rate * dt))
      at += (goal - at) * follow(STRIP_EASE)

      const stripMoving = Math.abs(goal - at) * reach() > 0.1
      if (!stripMoving) at = goal
      strip.style.transform = `translate3d(${-at * travel()}px, 0, 0)`
      // Phones: the cards beside the one in the middle turn away from it, like a carousel
      columns.forEach((column, i) => {
        const off = clamp(i - at * LAST, -1.3, 1.3)
        column.style.transform =
          phone.matches && !calm.matches ? `perspective(900px) translate3d(${-off * 20}%, 0, ${-Math.abs(off) * 130}px) rotateY(${-off * 38}deg)` : ''
      })
      if (mouse) activateAt(mouse.x)
      else if (!picked) activateByProgress()

      frame = stripMoving ? requestAnimationFrame(tick) : 0
    }
    const wake = () => {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }

    const place = (e: PointerEvent) => {
      const box = stage.getBoundingClientRect()
      return { x: e.clientX - box.left, y: e.clientY - box.top }
    }

    const onLeave = () => {
      if (!drag) mouse = null // dragging may go past the edge
    }

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || !e.isPrimary) return
      picked = false
      if (e.pointerType !== 'mouse') mouse = null
      moved = false
      goal = at // catch the strip if it is still gliding
      drag = { startX: e.clientX, from: at, lastX: e.clientX, lastT: e.timeStamp, speed: 0 }
      stage.classList.add('is-dragging')
    }
    const onMove = (e: PointerEvent) => {
      if (!e.isPrimary) return
      if (e.pointerType === 'mouse') {
        pointer = { x: e.clientX, y: e.clientY }
        // A hand resting on the mouse while scrolling must not take over from the scroll
        if (performance.now() - scrolledAt < SCROLL_REST) hold = pointer
        const resting = hold && Math.hypot(pointer.x - hold.x, pointer.y - hold.y) < HOVER_SLOP
        if (drag || (!resting && stage.contains(e.target as Node))) {
          hold = null
          picked = false
          mouse = place(e)
          wake()
        }
      }
      if (!drag) return
      const dx = e.clientX - drag.startX
      if (Math.abs(dx) > CLICK_SLOP) moved = true
      const dt = Math.max(1, e.timeStamp - drag.lastT)
      drag.speed = 0.7 * ((e.clientX - drag.lastX) / dt) + 0.3 * drag.speed
      drag.lastX = e.clientX
      drag.lastT = e.timeStamp
      // past either end the strip resists
      const wanted = drag.from - dx / reach()
      const inside = clamp(wanted, 0, 1)
      goal = inside + (wanted - inside) * 0.25
      wake()
    }
    const onUp = (e: PointerEvent) => {
      if (!drag || !e.isPrimary) return
      const paused = e.timeStamp - drag.lastT > 80
      const thrown = moved && !paused ? drag.speed * 1000 * THROW : 0
      goal = clamp(goal - thrown / reach(), 0, 1)
      drag = null
      if (moved) syncPage()
      stage.classList.remove('is-dragging')
      if (!stage.contains(document.elementFromPoint(e.clientX, e.clientY))) onLeave()
      wake()
    }

    // Letting go after a drag must not open the profile under the cursor
    const onClick = (e: MouseEvent) => {
      if (moved) e.preventDefault()
      moved = false
    }
    const onNativeDrag = (e: Event) => e.preventDefault()

    // Scrolling the page is what moves the strip, and it picks the member even with the mouse resting on another one
    const onScroll = () => {
      if (drag || Math.abs(window.scrollY - synced) < 2) return
      synced = -1
      picked = false
      mouse = null
      hold = pointer
      scrolledAt = performance.now()
      const turns = ((window.scrollY - pinStart()) / pinLength()) * MEMBERS.length
      goal = clamp((turns - 0.5) / LAST, 0, 1)
      wake()
    }

    // Trackpads: a sideways swipe moves the strip too
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      if (!isPinned()) return
      mouse = null
      hold = pointer
      scrolledAt = performance.now()
      picked = false
      goal = clamp(goal + e.deltaX / reach(), 0, 1)
      syncPage()
      wake()
    }

    const onResize = () => {
      synced = -1
      onScroll()
    }
    onResize()

    revealRef.current = (index) => {
      mouse = null
      picked = true
      setActive(index)
      goal = index / LAST
      syncPage()
      wake()
    }

    stage.addEventListener('pointerleave', onLeave)
    stage.addEventListener('pointerdown', onDown)
    stage.addEventListener('click', onClick, true)
    stage.addEventListener('dragstart', onNativeDrag)
    stage.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    return () => {
      cancelAnimationFrame(frame)
      stage.removeEventListener('pointerleave', onLeave)
      stage.removeEventListener('pointerdown', onDown)
      stage.removeEventListener('click', onClick, true)
      stage.removeEventListener('dragstart', onNativeDrag)
      stage.removeEventListener('wheel', onWheel)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    revealRef.current(clamp(active + step, 0, LAST))
  }

  return (
    <section id={id} className="team">
      <div className="team__track" ref={trackRef} style={{ '--members': MEMBERS.length } as CSSProperties}>
        <div className="team__panel">
          <h2 className="team__heading">Team Diversion</h2>

          <div
            className="team__stage"
            ref={stageRef}
            role="group"
            aria-label="Organizers: use the left and right arrow keys to browse"
            tabIndex={0}
            onKeyDown={onKeyDown}
          >
            <ul className="team__strip" ref={stripRef}>
              {MEMBERS.map((member, i) => {
                const inner = (
                  <>
                    <span className="team__label">
                      <span className="team__role">{member.role}</span>
                      <span className="team__name">{member.name}</span>
                    </span>
                    {member.photo ? (
                      <img className="team__portrait team__portrait--photo" {...picture(`/${member.photo}`, '(max-width: 800px) 84vw, 26vw')} alt="" draggable={false} />
                    ) : (
                      <TeamPortrait look={member.look} />
                    )}
                  </>
                )
                return (
                  <li key={member.name} className={`team__column${i === active ? ' is-active' : ''}`}>
                    {member.linkedin ? (
                      <a
                        className="team__link"
                        href={member.linkedin}
                        target="_blank"
                        rel="noreferrer"
                        title="LinkedIn"
                        onFocus={(e) => e.currentTarget.matches(':focus-visible') && revealRef.current(i)}
                      >
                        {inner}
                      </a>
                    ) : (
                      <div className="team__link">{inner}</div>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
