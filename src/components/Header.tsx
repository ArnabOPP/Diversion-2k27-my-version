import { useCallback, useState } from 'react'
import Menu, { QuickMenu, TopLinks } from './Menu'
import { picture } from '@/images'
import './Header.css'


// Same breakpoint as mobile.css: phones get the full-screen menu, anything wider the small one
const isPhone = () => window.matchMedia('(max-width: 800px)').matches

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [quickOpen, setQuickOpen] = useState(false)
  const closeQuick = useCallback(() => setQuickOpen(false), [])

  return (
    <>
      {/* it appears at the end of the opening of the hero, then scrolls away with it */}
      <div className="site-header">
        <div className="site-header__bar">
          <img className={`site-header__logo${menuOpen ? ' is-hidden' : ''}`} {...picture('/diversion logo.png', '110px')} alt="Diversion 2K27" />

          <div className={`site-header__partners${menuOpen ? ' is-hidden' : ''}`}>
            <img {...picture('/iem-logo.png', '80px')} alt="IEM" />
            <img {...picture('/uem-logo.png', '80px')} alt="UEM" />
            <img className="site-header__acm" {...picture('/acm-logo.png', '120px')} alt="ACM" />
          </div>

          <TopLinks hidden={menuOpen} />

          <div
            onMouseEnter={() => !isPhone() && setQuickOpen(true)}
            onMouseLeave={closeQuick}
            onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && closeQuick()}
          >
            <button
              className={`site-header__menu${menuOpen ? ' is-hidden' : ''}`}
              type="button"
              aria-label="Open menu"
              aria-expanded={menuOpen || quickOpen}
              onClick={() => (isPhone() ? setMenuOpen(true) : setQuickOpen(true))}
            >
              <span />
              <span />
            </button>
            <QuickMenu open={quickOpen} onClose={closeQuick} />
          </div>
        </div>
      </div>

      <Menu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  )
}
