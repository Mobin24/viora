import { useEffect, useState, useSyncExternalStore } from 'react'

const getNow = () => Date.now()

// Current time that re-renders on an interval (clock, countdowns, "2h ago").
export function useNow(interval = 1000) {
  const [now, setNow] = useState(getNow)
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), interval)
    return () => clearInterval(id)
  }, [interval])
  return now
}

export function useMediaQuery(query) {
  return useSyncExternalStore(
    (cb) => {
      const mql = window.matchMedia(query)
      mql.addEventListener('change', cb)
      return () => mql.removeEventListener('change', cb)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

export function useIsDesktop() {
  return useMediaQuery('(min-width: 1024px)')
}

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · Viora` : 'Viora · Unified National Health Record'
  }, [title])
}
