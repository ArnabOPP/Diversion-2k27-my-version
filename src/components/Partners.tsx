import './About.css' // shares the section background, the slide-over and the heading styles
import './Partners.css'

// Sponsorship tiers: the higher the tier, the fewer and bigger the boxes (swap in logos later)
const TIERS: { name: string; className: string; boxes: number; logos?: string[] }[] = [
  { name: 'TITLE PARTNER', className: 'title', boxes: 1 },
  { name: 'ELITE PARTNERS', className: 'elite', boxes: 2 },
  { name: 'GOLD PARTNERS', className: 'gold', boxes: 3, logos: ['1399882-white.png'] }, // logos fill the first boxes
  { name: 'SILVER PARTNERS', className: 'silver', boxes: 4 },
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

const SECONDS_PER_LOGO = 4 // time the ticker takes to move on by one logo

interface PartnersProps {
  id?: string
  fromNavy?: boolean // it follows the navy team section: fade from its colour
}

export default function Partners({ id = 'partners', fromNavy = false }: PartnersProps) {
  return (
    <section id={id} className={`about about--last about--hall partners${fromNavy ? ' about--from-navy' : ''}`}>
      <div className="about__hall">
        <h2 className="about__title">OUR PARTNERS</h2>
        <h3 className="about__tagline">Backed by the best in the business, powering every idea.</h3>

        <div className="partners__tiers">
          {TIERS.map((tier) => (
            <div key={tier.className} className={`partners__tier partners__tier--${tier.className}`}>
              <h4 className="partners__tier-name">{tier.name}</h4>
              <ul className="partners__grid" style={{ gridTemplateColumns: `repeat(${tier.boxes}, minmax(0, 1fr))` }}>
                {Array.from({ length: tier.boxes }, (_, i) => (
                  <li key={i} className={`partners__box${tier.logos?.[i] ? ' partners__box--logo' : ''}`}>
                    {tier.logos?.[i] ? (
                      <img src={`/${tier.logos[i]}`} alt="Gold partner" />
                    ) : (
                      <span className="partners__label">Partner logo</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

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
                  <img src={`/partners/${partner.file}.webp`} alt={copy ? '' : partner.name} loading="lazy" />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>

      <div className="about__hall">
        <button className="partners__apply" type="button">
          Apply as a Community Partner
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
            <path d="M3 9h12M10 4l5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </section>
  )
}
