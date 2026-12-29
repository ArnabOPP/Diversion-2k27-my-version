import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import TeamPortrait, { type Look } from './TeamPortrait'
import './Team.css'

interface Member {
  name: string
  role: string
  photo?: string // cut-out with a transparent background, in public/ (black and white until hovered)
  linkedin?: string // full address; the whole column links to it
  look: Look // the drawn stand-in used until there is a photo
}

// The 'Member ...' entries are PLACEHOLDERS: replace their names, roles, photos and links with the real organizers
const MEMBERS: Member[] = [
  { name: 'Ahir', role: 'Lead Organizer', photo: 'team/lead-organizer.webp', look: { hair: 'swept', skin: ['#f0c3a0', '#a86a48'], jacket: ['#2f4a86', '#101c3c'], hairTone: '#5a3a28' } },
  { name: 'Diptomoy', role: 'Lead Organizer', photo: 'team/lead-organizer-2.webp', look: { hair: 'long', skin: ['#f6d0b4', '#bd8160'], jacket: ['#c2456a', '#6a1c3a'], hairTone: '#7a4526', flip: true } },
  { name: 'Swarupa', role: 'Social Media Lead', photo: 'team/swarupa.webp', look: { hair: 'curly', skin: ['#e8b48c', '#96603c'], jacket: ['#1f6b63', '#08302e'], hairTone: '#3f2a1e' } },
  { name: 'Sampurna', role: 'Media', photo: 'team/sampurna.webp', look: { hair: 'bob', skin: ['#d9a077', '#85502f'], jacket: ['#d98a2b', '#7c4310'], hairTone: '#33211a' } },
  { name: 'Parigya', role: 'PR', photo: 'team/parigya.webp', look: { hair: 'buzz', skin: ['#8d5a3c', '#432617'], jacket: ['#5b3a8c', '#22123f'], hairTone: '#241a16', flip: true } },
  { name: 'Ritankar', role: 'Logistics', photo: 'team/ritankar.webp', look: { hair: 'waves', skin: ['#f2c6a6', '#b0765a'], jacket: ['#3f7fb8', '#173c60'], hairTone: '#6b3f22' } },
  { name: 'Member Seven', role: 'Operations Lead', look: { hair: 'short', skin: ['#e2ab82', '#8e5a3a'], jacket: ['#a83232', '#4a0f12'], hairTone: '#38261c', flip: true } },
  { name: 'Adrija', role: 'Documentation', photo: 'team/adrija.webp', look: { hair: 'bun', skin: ['#c08a62', '#6d4229'], jacket: ['#2f7d4a', '#0e3a20'], hairTone: '#3a2620' } },
]

const STRIP_EASE = 9 // how quickly the strip catches up with the drag (per second); lower = heavier
const THROW = 0.22 // seconds of travel added when the strip is let go while moving
const CLICK_SLOP = 6 // px of movement before a press counts as a drag rather than a click

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

export default function Team({ id = 'team' }: { id?: string }) {
  const [active, setActive] = useState(0)
  const trackRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const stripRef = useRef<HTMLUListElement>(null)
  const revealRef = useRef<(index: number) => void>(() => {})

  // The strip trails behind the scroll and the pointer, so it is moved outside React, one frame at a time
  useEffect(() => {
    const track = trackRef.current!
    const stage = stageRef.current!
    const strip = stripRef.current!
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

    let x = 0 // where the strip is
    let goal = 0 // where it is heading
    let mouse: { x: number; y: number } | null = null // relative to the stage; null while it is elsewhere
    let drag: { startX: number; from: number; lastX: number; lastT: number; speed: number } | null = null
    let moved = false
    let picked = false // the active column was chosen by keyboard, so the strip's progress leaves it alone
    let synced = -1 // the page position the strip itself asked for
    let frame = 0
    let last = 0

    const minX = () => Math.min(0, stage.clientWidth - strip.scrollWidth)

    // The panel stays pinned for as many pixels of page scroll as the strip has to travel sideways
    const pinStart = () => track.getBoundingClientRect().top + window.scrollY
    const isPinned = () => {
      const down = window.scrollY - pinStart()
      return down >= -1 && down <= 1 - minX()
    }

    // After a drag, a key press or a sideways swipe: move the page to the spot that matches the strip
    const syncPage = () => {
      const top = Math.round(pinStart() - goal)
      const pinned = isPinned()
      if (pinned) synced = top
      window.scrollTo({ top, behavior: pinned ? 'instant' : 'smooth' })
    }

    // The column under a point of the stage becomes the active one; it stays active when the pointer leaves
    const activateAt = (stageX: number) => {
      const columns = strip.children as HTMLCollectionOf<HTMLElement>
      for (let i = 0; i < columns.length; i++) {
        const left = columns[i].offsetLeft + x
        if (stageX >= left && stageX < left + columns[i].offsetWidth) return setActive(i)
      }
    }

    // With no mouse over the strip, its own progress picks the column, so the first and last get a turn
    const activateByProgress = () => {
      const progress = minX() ? clamp(x / minX(), 0, 1) : 0
      setActive(Math.round(progress * (MEMBERS.length - 1)))
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const follow = (rate: number) => (calm.matches ? 1 : 1 - Math.exp(-rate * dt))
      x += (goal - x) * follow(STRIP_EASE)

      const stripMoving = Math.abs(goal - x) > 0.1
      if (!stripMoving) x = goal
      strip.style.transform = `translate3d(${x}px, 0, 0)`
      if (mouse) activateAt(mouse.x)
      else if (stripMoving && !picked) activateByProgress()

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

    const onEnter = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      mouse = place(e)
      stage.classList.add('has-cursor')
      wake()
    }
    const onLeave = () => {
      if (drag) return // keep the colour while dragging past the edge
      mouse = null
      stage.classList.remove('has-cursor')
    }

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || !e.isPrimary) return
      picked = false
      if (e.pointerType !== 'mouse') {
        mouse = null
        stage.classList.remove('has-cursor')
      }
      moved = false
      goal = x // catch the strip if it is still gliding
      drag = { startX: e.clientX, from: x, lastX: e.clientX, lastT: e.timeStamp, speed: 0 }
      stage.classList.add('is-dragging')
    }
    const onMove = (e: PointerEvent) => {
      if (!e.isPrimary) return
      if (e.pointerType === 'mouse' && (drag || stage.contains(e.target as Node))) {
        mouse = place(e)
        wake()
      }
      if (!drag) return
      const dx = e.clientX - drag.startX
      if (Math.abs(dx) > CLICK_SLOP) moved = true
      const dt = Math.max(1, e.timeStamp - drag.lastT)
      drag.speed = 0.7 * ((e.clientX - drag.lastX) / dt) + 0.3 * drag.speed
      drag.lastX = e.clientX
      drag.lastT = e.timeStamp
      // past either end the strip resists
      const wanted = drag.from + dx
      const inside = clamp(wanted, minX(), 0)
      goal = inside + (wanted - inside) * 0.25
      wake()
    }
    const onUp = (e: PointerEvent) => {
      if (!drag || !e.isPrimary) return
      const paused = e.timeStamp - drag.lastT > 80
      const thrown = moved && !paused ? drag.speed * 1000 * THROW : 0
      goal = clamp(goal + thrown, minX(), 0)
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

    // Scrolling the page is what moves the strip
    const onScroll = () => {
      if (drag || Math.abs(window.scrollY - synced) < 2) return
      synced = -1
      picked = false
      goal = clamp(pinStart() - window.scrollY, minX(), 0)
      wake()
    }

    // Trackpads: a sideways swipe moves the strip too
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      if (!isPinned()) return
      goal = clamp(goal - e.deltaX, minX(), 0)
      syncPage()
      wake()
    }

    const onResize = () => {
      track.style.setProperty('--travel', `${-minX()}px`)
      synced = -1
      onScroll()
    }
    onResize()

    revealRef.current = (index) => {
      const column = strip.children[index] as HTMLElement
      mouse = null
      picked = true
      setActive(index)
      goal = clamp((stage.clientWidth - column.offsetWidth) / 2 - column.offsetLeft, minX(), 0)
      syncPage()
      wake()
    }

    stage.addEventListener('pointerenter', onEnter)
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
      stage.removeEventListener('pointerenter', onEnter)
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
    revealRef.current(clamp(active + step, 0, MEMBERS.length - 1))
  }

  return (
    <section id={id} className="team">
      <div className="team__track" ref={trackRef}>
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
                      <img className="team__portrait team__portrait--photo" src={encodeURI(`/${member.photo}`)} alt="" draggable={false} />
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
