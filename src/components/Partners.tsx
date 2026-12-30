import { picture } from '@/images'
import './About.css' // shares the section background, the slide-over and the heading styles
import './Partners.css'
import PartnerTower, { type Tier } from './PartnerTower'

// Sponsorship tiers, one side of the building each. Add a logo (a file in public/) and its shutter opens
const TIERS: Tier[] = [
  { name: 'TITLE PARTNER', className: 'title', slots: 1 },
  { name: 'ELITE PARTNERS', className: 'elite', slots: 2 },
  { name: 'GOLD PARTNERS', className: 'gold', slots: 3, logos: [{ file: '1399882-white.png', name: 'Devfolio' }] },
  { name: 'SILVER PARTNERS', className: 'silver', slots: 4 },
]

// They run past in a ticker. on: the background the logo was drawn for ('full': the picture brings its own)
const COMMUNITY: { name: string; file: string; on: 'dark' | 'light' | 'full' }[] = [
  { name: 'IgniteX', file: 'ignitex', on: 'dark' },
  { name: 'RCCTechZ', file: 'rcctechz', on: 'light' },
  { name: 'Debuggers United', file: 'debuggers-united', on: 'dark' },
  { name: 'Titanium Robotics', file: 'titanium-robotics', on: 'light' },
  { name: 'Google Developer Student Clubs, RCC Institute of Information Technology', file: 'gdsc-rcciit', on: 'light' },
  { name: 'The Code Bird', file: 'the-code-bird', on: 'dark' },
  { name: 'ETH Kolkata', file: 'eth-kolkata', on: 'full' },
  { name: 'ENGImitra', file: 'engimitra', on: 'dark' },
  { name: 'NEX', file: 'nex', on: 'dark' },
  { name: 'Builder Base', file: 'builder-base', on: 'full' },
]

const APPLY_URL = 'https://luma.com/ro5j93bo'
const SECONDS_PER_LOGO = 4 // time the ticker takes to move on by one logo

interface PartnersProps {
  id?: string
  fromNavy?: boolean // it follows the navy team section: fade from its colour
}

export default function Partners({ id = 'partners', fromNavy = false }: PartnersProps) {
  return (
    <section id={id} className={`about about--last about--hall partners${fromNavy ? ' about--from-navy' : ''}`}>
      <PartnerTower tiers={TIERS} title="OUR PARTNERS" tagline="Backed by the best in the business, powering every idea." />

      <div className="about__hall">
        <h2 className="about__title partners__community-title">COMMUNITY PARTNERS</h2>
        <h3 className="about__tagline">{'The communities\nbuilding with us.'}</h3>

      </div>

      {/* The list is there twice: when the first copy has moved out of view, the second one is exactly in its place */}
      <div className="partners__ticker">
        <div className="partners__ticker-track" style={{ animationDuration: `${COMMUNITY.length * SECONDS_PER_LOGO}s` }}>
          {[false, true].map((copy) => (
            <ul key={String(copy)} className="partners__ticker-list" aria-hidden={copy}>
              {COMMUNITY.map((partner) => (
                <li key={partner.file} className={`partners__box partners__box--logo partners__box--${partner.on}`}>
                  <img {...picture(`/partners/${partner.file}.webp`, '230px')} alt={copy ? '' : partner.name} loading="lazy" />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>

      <div className="about__hall">
        <a className="partners__apply" href={APPLY_URL} target="_blank" rel="noopener noreferrer">
          Apply as a Community Partner
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
            <path d="M3 9h12M10 4l5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      </div>
    </section>
  )
}
