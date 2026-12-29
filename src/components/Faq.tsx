import { useState } from 'react'
import './About.css' // shares the section background and the heading styles
import './Faq.css'

const QUESTIONS = [
  {
    q: 'What is Diversion?',
    a: 'Diversion, the annual flagship hackathon organized by the ACM Student Chapter of IEM Kolkata, has been a prestigious event since its inception in 2017.',
  },
  {
    q: 'How can I register?',
    a: 'Click on the Apply with Devfolio button at the top to register for Diversion.',
  },
  {
    q: 'Is Diversion 2K27 offline or online?',
    a: 'Diversion 2K27 is an offline 36-hour long hackathon.',
  },
  {
    q: 'How many members can participate in one team?',
    a: 'A maximum of 4 members are allowed in a team. Solo participation is also allowed.',
  },
]

interface FaqProps {
  id?: string
}

// Four lines of a fixed height, so the list does not move under the mouse when an answer shows.
// The answer shows on hover, on keyboard focus, or with a tap on touch screens.
export default function Faq({ id = 'faq' }: FaqProps) {
  const [open, setOpen] = useState<number | null>(null)

  return (
    <section id={id} className="about about--last faq">
      <div className="faq__inner">
        <div className="faq__intro">
          <h2 className="about__title faq__title">FAQ</h2>
          <h3 className="about__tagline">{'Got questions?\nWe have answers.'}</h3>
        </div>

        <div className="faq__list" onPointerLeave={(e) => e.pointerType === 'mouse' && setOpen(null)}>
          {QUESTIONS.map((item, i) => (
            <button
              key={item.q}
              type="button"
              className={`faq__row${open === i ? ' is-open' : ''}`}
              aria-expanded={open === i}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(i)}
              onPointerUp={(e) => e.pointerType !== 'mouse' && setOpen(open === i ? null : i)}
              onFocus={(e) => e.currentTarget.matches(':focus-visible') && setOpen(i)}
              onBlur={() => setOpen((now) => (now === i ? null : now))}
            >
              <span className="faq__q">{item.q}</span>
              <span className="faq__a" aria-hidden={open !== i}>
                <span>{item.a}</span>
              </span>
              <span className="faq__icon" aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
