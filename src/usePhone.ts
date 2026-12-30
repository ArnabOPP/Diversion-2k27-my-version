import { useSyncExternalStore } from 'react'

// The same width as in mobile.css
export const PHONE = '(max-width: 800px)'

function subscribe(changed: () => void) {
  const query = window.matchMedia(PHONE)
  query.addEventListener('change', changed)
  return () => query.removeEventListener('change', changed)
}

export const usePhone = () => useSyncExternalStore(subscribe, () => window.matchMedia(PHONE).matches)
