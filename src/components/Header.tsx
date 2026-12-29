import { useCallback, useState } from 'react'
import Menu, { QuickMenu, TopLinks } from './Menu'
import './Header.css'

const asset = (name: string) => encodeURI(`/${name}`)

// Same breakpoint as mobile.css: phones get the full-screen menu, anything wider the small one
const isPhone = () => window.matchMedia('(max-width: 800px)').matches

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [quickOpen, setQuickOpen] = useState(false)
  const closeQuick = useCallback(() => setQuickOpen(false), [])

  return (
    <>
      <img className={`site-header__logo${menuOpen ? ' is-hidden' : ''}`} src={asset('diversion logo.png')} alt="Diversion 2K27" />

      <div className={`site-header__partners${menuOpen ? ' is-hidden' : ''}`}>
        <img src={asset('iem-logo.png')} alt="IEM" />
        <img src={asset('uem-logo.png')} alt="UEM" />
        <img className="site-header__acm" src={asset('acm-logo.png')} alt="ACM" />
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

      <Menu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  )
}
