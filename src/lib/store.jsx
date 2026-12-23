import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createSeed, DB_VERSION } from '../data/seed.js'

// The demo's "server": one JSON document in localStorage. Every tab reads the
// same document and is told about changes through the `storage` event, so a
// patient window and a doctor window stay in sync during a live demo.

const KEY = 'viora.db'

function persist(db) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db))
  } catch (err) {
    console.warn('Viora: could not save demo data', err)
  }
}

function readSaved() {
  try {
    const db = JSON.parse(localStorage.getItem(KEY))
    return db?.version === DB_VERSION ? db : null
  } catch {
    return null
  }
}

function readDb() {
  const saved = readSaved()
  if (saved) return saved
  const fresh = createSeed(Date.now())
  persist(fresh)
  return fresh
}

const DataContext = createContext(null)

export function DataProvider({ children }) {
  const [db, setDb] = useState(readDb)
  const ref = useRef(db)

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== KEY || !e.newValue) return
      try {
        const next = JSON.parse(e.newValue)
        ref.current = next
        setDb(next)
      } catch {
        /* ignore partial writes */
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // update((draft, now) => { ...mutate draft...; return result })
  const update = useCallback((mutator) => {
    // Start from what is saved, not from memory: a background tab may not have
    // heard about another tab's change yet, and must not overwrite it.
    const draft = readSaved() || structuredClone(ref.current)
    const result = mutator(draft, Date.now())
    ref.current = draft
    persist(draft)
    setDb(draft)
    return result
  }, [])

  const reset = useCallback(() => {
    const fresh = createSeed(Date.now())
    ref.current = fresh
    persist(fresh)
    setDb(fresh)
  }, [])

  const value = useMemo(() => ({ db, update, reset }), [db, update, reset])
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData() {
  return useContext(DataContext)
}
