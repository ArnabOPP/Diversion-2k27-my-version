import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { picture } from '@/images'
import './About.css'

const asset = (name: string) => encodeURI(`/${name}`)

// Photos drift at slightly different speeds as the section scrolls past
const PARALLAX = { talk: 0.06, hack: 0.1, team: 0.18 }

const COPY = {
  title: 'HALL OF FAME',
  tagline: 'Proud moments\nfrom past editions.', // the \n line break is kept (white-space: pre)
  items: [
    {
      stat: '500+',
      heading: '500+ In-house hackers',
      text: '500+ in-house hackers showed up ready to make magic happen. With their top-notch skills and boundless creativity, they turned every challenge into an opportunity and every idea into a masterpiece.',
    },
    {
      stat: '1st',
      heading: "India's First AI-powered Hackathon",
      text: "We made history with India's first-ever AI-powered hackathon! Cutting-edge technology met inventive minds, sparking breakthroughs and excitement that set the stage for the future of tech.",
    },
    {
      stat: '1st',
      heading: "Eastern India's 1st MLH In-Person Hackathon",
      text: 'We also achieved a major milestone by hosting the first-ever in-person MLH hackathon in Eastern India. The live coding sessions and electric atmosphere made it an unforgettable experience.',
    },
    {
      stat: '100%',
      heading: 'A timeless emotional treasure',
      text: "Every moment of our event was brimming with creativity, teamwork, and pure fun. From thrilling coding sprints to buzzing interactions, we're still riding the wave of excitement and can't wait for more!",
    },
    {
      stat: '21',
      heading: 'Nation-wide expansion',
      text: 'Our event spanned 21 cities and over 30+ communities, bringing together a dazzling mix of talent and innovation. The collaboration was off the charts, creating a truly dynamic experience.',
    },
    {
      stat: '7000+',
      heading: 'Whopping 7000+ registrations',
      text: 'We blew everyone away with over 7,000+ registrations! The hype was real, and the energy in the air was absolutely electric. Our event set a new standard for excitement!',
    },
  ],
  photos: {
    talk: { file: 'Untitled design (47).png', alt: 'Hall of fame moment' },
    hack: { file: 'Untitled design (48).png', alt: 'Hall of fame moment' },
    team: { file: 'Untitled design (46).png', alt: 'Hall of fame moment' },
  },
}

type PhotoName = keyof typeof PARALLAX
type OpenPhoto = { src: string; alt: string }

interface AboutProps {
  id?: string
}

export default function About({ id = 'hall-of-fame' }: AboutProps) {
  const ref = useRef<HTMLElement>(null)
  const copy = COPY
  const [lightbox, setLightbox] = useState<OpenPhoto | null>(null)

  useEffect(() => {
    const section = ref.current
    if (!section) return
    const photos = section.querySelectorAll<HTMLElement>('.about__photo')
    let frame = 0

    const tick = () => {
      const rect = section.getBoundingClientRect()
      if (rect.bottom > 0 && rect.top < window.innerHeight) {
        const offset = rect.top + rect.height / 2 - window.innerHeight / 2
        photos.forEach((photo) => {
          const key = (photo.dataset.parallax ?? '') as PhotoName
          photo.style.transform = `translateY(${offset * (PARALLAX[key] ?? 0)}px)`
        })
      }
      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <section ref={ref} id={id} className="about about--last about--hall">
      {/* Hall of fame: a left column (photo + two cards) beside a 2 x 2 grid of cards with two photos under it */}
      <div className="about__hall">
        <h2 className="about__title">{copy.title}</h2>
        <h3 className="about__tagline">{copy.tagline}</h3>

        <div className="about__hall-layout">
          <div className="about__hall-left">
            <Photo name="hack" src={asset(copy.photos.hack.file)} alt={copy.photos.hack.alt} onOpen={setLightbox} />
            <ul className="about__stats about__stats--col">
              {[2, 5].map((i) => (
                <StatCard key={i} item={copy.items[i]} />
              ))}
            </ul>
          </div>

          <div className="about__hall-right">
            <ul className="about__stats about__stats--grid">
              {[0, 1, 3, 4].map((i) => (
                <StatCard key={i} item={copy.items[i]} />
              ))}
            </ul>
            <div className="about__hall-photos">
              <Photo name="team" src={asset(copy.photos.team.file)} alt={copy.photos.team.alt} onOpen={setLightbox} />
              <Photo name="talk" src={asset(copy.photos.talk.file)} alt={copy.photos.talk.alt} onOpen={setLightbox} />
            </div>
          </div>
        </div>
      </div>

      {lightbox && <Lightbox {...lightbox} onClose={() => setLightbox(null)} />}
    </section>
  )
}

function StatCard({ item }: { item: { stat: string; heading: string; text: string } }) {
  return (
    <li>
      <span className="about__stat">{item.stat}</span>
      <h4>{item.heading}</h4>
      <p>{item.text}</p>
    </li>
  )
}

interface PhotoProps extends OpenPhoto {
  name: PhotoName
  onOpen: (photo: OpenPhoto) => void
}

function Photo({ name, src, alt, onOpen }: PhotoProps) {
  return (
    // Clicking anywhere on the photo opens it; the button's click bubbles up here too (keeps keyboard access)
    <div className={`about__photo about__photo--${name}`} data-parallax={name} onClick={() => onOpen({ src, alt })}>
      <img src={src} alt={alt} />
      <button className="about__open" type="button" aria-label={`Open photo: ${alt}`}>
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
          <path
            d="M10.5 2H16v5.5M7.5 16H2v-5.5M16 2l-5.5 5.5M2 16l5.5-5.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  )
}

interface LightboxProps extends OpenPhoto {
  onClose: () => void
}

// Full-screen viewer; rendered in a portal so it sits above the fixed header and menu
export function Lightbox({ src, alt, onClose }: LightboxProps) {
  useEffect(() => {
    document.documentElement.classList.add('no-scroll')
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      document.documentElement.classList.remove('no-scroll')
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  return createPortal(
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={alt} onClick={onClose}>
      <img className="lightbox__img" {...picture(src, '95vw')} alt={alt} onClick={(e) => e.stopPropagation()} />
      <button className="lightbox__close" type="button" aria-label="Close photo" onClick={onClose}>
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
          <path d="M1.5 1.5l11 11M12.5 1.5l-11 11" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </button>
    </div>,
    document.body,
  )
}
