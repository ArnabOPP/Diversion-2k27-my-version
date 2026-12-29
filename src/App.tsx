import { useEffect, useState } from 'react'
import AboutReel from '@/components/AboutReel'
import Faq from '@/components/Faq'
import Footer from '@/components/Footer'
import HallOfFame from '@/components/HallOfFame'
import Header from '@/components/Header'
import Hero from '@/components/Hero'
import Partners from '@/components/Partners'
import Prizes from '@/components/Prizes'
import Team from '@/components/Team'
import HeroStory from '@/components/HeroStory'
import Start from '@/components/Start'

const START_HOLD_MS = 5000
const FADE_MS = 2000

type Screen = 'start' | 'startOut' | 'hero'

// After each timed screen: how long it stays, then which screen follows
const NEXT: Partial<Record<Screen, [number, Screen]>> = {
  start: [START_HOLD_MS, 'startOut'],
  startOut: [FADE_MS, 'hero'],
}

// Dev shortcut: /?screen=hero jumps straight to a screen
const startScreen = (): Screen => {
  const requested = import.meta.env.DEV && new URLSearchParams(location.search).get('screen')
  return requested && ['hero'].includes(requested) ? (requested as Screen) : 'start'
}

export default function App() {
  const [screen, setScreen] = useState<Screen>(startScreen)

  useEffect(() => {
    const step = NEXT[screen]
    if (!step) return
    const id = setTimeout(() => setScreen(step[1]), step[0])
    return () => clearTimeout(id)
  }, [screen])

  // The incoming screen starts scaled up, which would add scrollbars mid-transition; lock scrolling until it ends
  useEffect(() => {
    if (screen !== 'startOut') return
    document.documentElement.classList.add('no-scroll')
    const id = setTimeout(() => document.documentElement.classList.remove('no-scroll'), FADE_MS)
    return () => {
      clearTimeout(id)
      document.documentElement.classList.remove('no-scroll')
    }
  }, [screen])

  // Hero stays mounted (hidden) behind the start page so its images are loaded before the transition
  const isStart = screen === 'start'
  return (
    <>
      <div className={isStart ? 'hero-wait' : 'zoom-in'}>
        <HeroStory>
          <Hero />
        </HeroStory>
        {/* 2 About */}
        <AboutReel />
        {/* 3 Achievements */}
        <HallOfFame id="about-3" />
        {/* 4 Prizes */}
        <Prizes />
        {/* 5 Organizers */}
        <Team id="visit-3" />
        {/* 6 Community partners */}
        <Partners id="about-4" fromNavy />
        {/* 7 FAQ */}
        <Faq id="faq" />
        {/* 8 Footer */}
        <section className="about about--last closing">
          <Footer />
        </section>
        <Header />
      </div>
      {isStart ? (
        <Start />
      ) : screen === 'startOut' ? (
        <div className="zoom-out">
          <Start />
        </div>
      ) : null}
    </>
  )
}
