import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { useData } from './store.jsx'
import { getDoctor, getFacility, getPatient, userKey } from './selectors.js'
import { digitsOnly, normalizePid } from './utils.js'
import { DEMO_ACCOUNTS } from '../data/seed.js'

// The session lives in sessionStorage, so each browser tab can be signed in as
// a different role: open a patient window and a doctor window side by side.
const SESSION_KEY = 'viora.session'

function readSession() {
  try {
    // Demo deep link: ?demo=patient | doctor | facility | assistant | admin signs in that demo account.
    const demo = new URLSearchParams(window.location.search).get('demo')
    if (DEMO_ACCOUNTS[demo]) {
      const s = { role: demo, id: DEMO_ACCOUNTS[demo].id, active: DEMO_ACCOUNTS[demo].id }
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(s))
      return s
    }
    return JSON.parse(sessionStorage.getItem(SESSION_KEY)) || null
  } catch {
    return null
  }
}

function writeSession(s) {
  try {
    if (s) sessionStorage.setItem(SESSION_KEY, JSON.stringify(s))
    else sessionStorage.removeItem(SESSION_KEY)
  } catch {
    /* private mode */
  }
}

function findByRole(db, role, raw) {
  const text = String(raw || '').trim().toUpperCase()
  const digits = digitsOnly(text)
  if (role === 'patient') {
    const pid = normalizePid(text)
    return (
      db.patients.find((p) => p.id === pid) ||
      (digits.length >= 10 && db.patients.find((p) => p.nid === digits || (p.phone && digitsOnly(p.phone).endsWith(digits.slice(-10))))) ||
      null
    )
  }
  if (role === 'doctor') {
    return db.doctors.find((d) => d.id === text || d.id === `DR-${digits}` || d.bmdc === text || (digits.length === 5 && d.bmdc.endsWith(digits))) || null
  }
  if (role === 'assistant') return db.assistants.find((a) => a.id === text || a.id === `AS-${digits}`) || null
  if (role === 'admin') return db.admins.find((a) => a.id === text || a.id === `AD-${digits}`) || null
  return db.facilities.find((f) => f.id === text || f.id === `HS-${digits}`) || null
}

export function checkLogin(db, role, rawId, password) {
  if (!String(rawId || '').trim()) return { ok: false, error: 'empty-id' }
  const account = findByRole(db, role, rawId)
  if (!account) {
    const other = ['patient', 'doctor', 'facility', 'assistant'].find((r) => r !== role && findByRole(db, r, rawId))
    return { ok: false, error: other ? 'wrong-role' : 'not-found', otherRole: other }
  }
  if (account.managedBy) return { ok: false, error: 'managed' }
  const expected = account.password ?? db.passwords[role]
  if (password !== expected) return { ok: false, error: 'password' }
  return { ok: true, id: account.id, account }
}

function resolveUser(db, session) {
  if (!session) return null
  if (session.role === 'patient') {
    const account = getPatient(db, session.id)
    if (!account) return null
    const members = [account, ...account.family.map((f) => getPatient(db, f.id)).filter(Boolean)]
    const patient = members.find((p) => p.id === session.active) || account
    return { role: 'patient', id: account.id, key: userKey('patient', account.id), account, patient, members, name: account.name, isFamily: patient.id !== account.id }
  }
  if (session.role === 'doctor') {
    const doctor = getDoctor(db, session.id)
    return doctor ? { role: 'doctor', id: doctor.id, key: userKey('doctor', doctor.id), doctor, name: doctor.name } : null
  }
  if (session.role === 'facility') {
    const facility = getFacility(db, session.id)
    return facility ? { role: 'facility', id: facility.id, key: userKey('facility', facility.id), facility, name: facility.name } : null
  }
  if (session.role === 'assistant') {
    const assistant = db.assistants.find((a) => a.id === session.id)
    return assistant ? { role: 'assistant', id: assistant.id, key: userKey('assistant', assistant.id), assistant, doctor: getDoctor(db, assistant.doctorId), name: assistant.name } : null
  }
  if (session.role === 'admin') {
    const admin = db.admins.find((a) => a.id === session.id)
    return admin ? { role: 'admin', id: admin.id, key: userKey('admin', admin.id), admin, name: admin.name } : null
  }
  return null
}

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const { db } = useData()
  const [session, setSession] = useState(readSession)
  const [sheet, setSheet] = useState(null)

  const user = useMemo(() => resolveUser(db, session), [db, session])

  const save = useCallback((s) => {
    writeSession(s)
    setSession(s)
  }, [])

  const login = useCallback(
    (role, rawId, password) => {
      const res = checkLogin(db, role, rawId, password)
      if (res.ok) save({ role, id: res.id, active: res.id })
      return res
    },
    [db, save],
  )

  const loginAs = useCallback((role, id) => save({ role, id, active: id }), [save])
  const logout = useCallback(() => save(null), [save])
  const switchMember = useCallback((id) => save({ ...session, active: id }), [save, session])

  // Returns true when the visitor may go ahead; otherwise opens the login
  // sheet (role picker first) and returns false.
  const requireAuth = useCallback(
    (opts = {}) => {
      const roles = opts.role ? [].concat(opts.role) : null
      if (user && (!roles || roles.includes(user.role))) return true
      setSheet({ ...opts, roles })
      return false
    },
    [user],
  )

  const openLogin = useCallback((opts = {}) => setSheet({ ...opts, roles: opts.role ? [].concat(opts.role) : null }), [])
  const closeLogin = useCallback(() => setSheet(null), [])

  const value = useMemo(
    () => ({ user, login, loginAs, logout, switchMember, requireAuth, openLogin, closeLogin, sheet }),
    [user, login, loginAs, logout, switchMember, requireAuth, openLogin, closeLogin, sheet],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
