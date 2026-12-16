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

function readDb() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const db = JSON.parse(raw)
      if (db && db.version === DB_VERSION) return db
    }
  } catch {
    /* corrupted: re-seed below */
  }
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
    const draft = structuredClone(ref.current)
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
