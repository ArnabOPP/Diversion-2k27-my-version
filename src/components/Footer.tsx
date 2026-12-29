import { useEffect, useRef } from 'react'
import type { CSSProperties } from 'react'
import './Footer.css'

const DISCORD_URL = 'https://discord.com/invite/tTvDwrhDdG'

const HEADLINE = ['Get ready', 'for Diversion']

// Social profiles with their logos (Simple Icons). An empty href shows the entry but leaves it unclickable:
// paste the profile's address in to switch it on.
const SOCIALS = [
  { name: 'Instagram', href: '', icon: 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077' },
  { name: 'Discord', href: DISCORD_URL, icon: 'M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z' },
  { name: 'LinkedIn', href: '', icon: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z' },
  { name: 'X', href: '', icon: 'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z' },
]

// "DIVERSION" as Pricedown outlines, so the name spans the screen edge to edge and each letter can rise on its own.
// `delay` (seconds) is deliberately not in strict order: the third letter lands after the fourth and fifth.
const LETTERS = [
  { delay: 0, d: 'M285 -161C285 -160 284 -159 283 -159H234V-479H283C284 -479 285 -478 285 -477ZM389 0C458 0 493 -26 493 -79V-558C493 -612 458 -639 389 -639H26V0Z' },
  { delay: 0.01, d: 'M751 0V-639H543V0Z' },
  { delay: 0.08, d: 'M1195 0 1300 -639H1097L1045 -253L992 -639H781L884 0Z' },
  { delay: 0.025, d: 'M1684 0V-159H1539V-239H1681V-399H1539V-479H1683V-639H1331V0Z' },
  { delay: 0.05, d: 'M2201 0V-267C2201 -298 2184 -315 2149 -320C2183 -324 2200 -341 2200 -372V-558C2200 -612 2166 -639 2097 -639H1734V0H1942V-256H1991C1992 -256 1993 -255 1993 -254V0ZM1993 -385C1993 -384 1992 -383 1991 -383H1942V-479H1991C1992 -479 1993 -478 1993 -477Z' },
  { delay: 0.1, d: 'M2613 0C2682 0 2717 -26 2717 -79V-320C2717 -373 2682 -399 2613 -399H2460C2459 -399 2458 -400 2458 -401V-477C2458 -478 2459 -479 2460 -479H2507C2508 -479 2509 -478 2509 -477V-440H2717V-558C2717 -612 2682 -639 2613 -639H2354C2285 -639 2250 -612 2250 -558V-320C2250 -266 2285 -239 2354 -239H2507C2508 -239 2509 -238 2509 -237V-161C2509 -160 2508 -159 2507 -159H2460C2459 -159 2458 -160 2458 -161V-199H2250V-79C2250 -26 2285 0 2354 0Z' },
  { delay: 0.13, d: 'M2975 0V-639H2767V0Z' },
  { delay: 0.16, d: 'M3284 -161C3284 -160 3283 -159 3282 -159H3235C3234 -159 3233 -160 3233 -161V-477C3233 -478 3234 -479 3235 -479H3282C3283 -479 3284 -478 3284 -477ZM3388 0C3457 0 3492 -26 3492 -79V-558C3492 -612 3457 -639 3388 -639H3129C3060 -639 3025 -612 3025 -558V-79C3025 -26 3060 0 3129 0Z' },
  { delay: 0.19, d: 'M4009 0V-558C4009 -612 3974 -639 3905 -639C3837 -639 3785 -625 3750 -598V-639H3542V0H3750V-477C3750 -478 3751 -479 3752 -479H3799C3800 -479 3801 -478 3801 -477V0Z' },
]

const WORDMARK_VISIBLE = 0.9 // share of the wordmark's box on screen before its letters rise

const external = (href: string) => (href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})
const delay = (seconds: number) => ({ '--delay': `${seconds}s` }) as CSSProperties

export default function Footer() {
  const footerRef = useRef<HTMLElement>(null)
  const actionsRef = useRef<HTMLDivElement>(null)
  const wordmarkRef = useRef<SVGSVGElement>(null)

  // Two cues: the buttons entering the screen start the intro (buttons, headline, links), and the wordmark's
  // box being almost fully on screen sends the big letters up. Both reset once the footer is fully off screen, so it plays again on the next visit.
  useEffect(() => {
    const footer = footerRef.current
    const actions = actionsRef.current
    const wordmark = wordmarkRef.current
    if (!footer || !actions || !wordmark) return

    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting, intersectionRatio } of entries) {
        if (target === footer) {
          if (!isIntersecting) footer.classList.remove('is-intro', 'is-wordmark')
        } else if (target === wordmark) {
          if (intersectionRatio >= WORDMARK_VISIBLE) footer.classList.add('is-wordmark')
        } else if (isIntersecting) {
          footer.classList.add('is-intro')
        }
      }
    }, { threshold: [0, WORDMARK_VISIBLE] })
    observer.observe(footer)
    observer.observe(actions)
    observer.observe(wordmark)
    return () => observer.disconnect()
  }, [])

  return (
    <footer ref={footerRef} className="footer">
      <h2 className="footer__headline" aria-label={HEADLINE.join(' ')}>
        {HEADLINE.map((line, i) => (
          <span key={line} className="footer__mask" aria-hidden="true">
            <span className="footer__line" style={delay(0.33 + i * 0.07)}>
              {line}
            </span>
          </span>
        ))}
      </h2>

      <div className="footer__row">
        <div ref={actionsRef} className="footer__actions">
          <a href={DISCORD_URL} {...external(DISCORD_URL)}>
            Join Discord <span aria-hidden="true">&rarr;</span>
          </a>
          <a href="#contact">
            Contact us <span aria-hidden="true">@</span>
          </a>
        </div>

        <ul className="footer__socials">
          {SOCIALS.map((s) => (
            <li key={s.name}>
              <a {...(s.href ? { href: s.href, ...external(s.href) } : {})}>
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d={s.icon} />
                </svg>
                {s.name}
              </a>
            </li>
          ))}
        </ul>
      </div>

      <svg ref={wordmarkRef} className="footer__wordmark" viewBox="26 -639 3983 639" preserveAspectRatio="none" role="img" aria-label="Diversion">
        {LETTERS.map((letter) => (
          <path key={letter.d} d={letter.d} style={delay(letter.delay)} />
        ))}
      </svg>
    </footer>
  )
}
