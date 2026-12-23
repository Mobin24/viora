import { useSyncExternalStore } from 'react'

// Light is always the default, whatever the device prefers. The choice is kept
// in this browser. index.html applies it before the first paint.
const KEY = 'viora.theme'
const listeners = new Set()
const isDark = () => document.documentElement.classList.contains('dark')

function apply(dark) {
  document.documentElement.classList.toggle('dark', dark)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#29292F' : '#E8E8E8')
  listeners.forEach((fn) => fn())
}

window.addEventListener('storage', (e) => { if (e.key === KEY) apply(e.newValue === 'dark') })

export function setDark(dark) {
  try {
    localStorage.setItem(KEY, dark ? 'dark' : 'light')
  } catch {
    /* private mode: the choice lasts until the page closes */
  }
  apply(dark)
}

export function useDark() {
  return useSyncExternalStore((fn) => { listeners.add(fn); return () => listeners.delete(fn) }, isDark)
}
