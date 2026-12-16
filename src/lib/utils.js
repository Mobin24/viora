import { parseDate } from './i18n.jsx'

export function cn(...parts) {
  return parts.filter(Boolean).join(' ')
}

// Only call from event handlers (never during render).
export function uid(prefix = 'id') {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`
}

export const DAY = 86400000
export const HOUR = 3600000
export const MIN = 60000

export function isoDate(ms) {
  const d = new Date(ms)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function addDays(date, days) {
  const d = parseDate(date)
  d.setDate(d.getDate() + days)
  return isoDate(d.getTime())
}

export function daysBetween(a, b) {
  const da = parseDate(a)
  const db = parseDate(b)
  const ua = Date.UTC(da.getFullYear(), da.getMonth(), da.getDate())
  const ub = Date.UTC(db.getFullYear(), db.getMonth(), db.getDate())
  return Math.round((ub - ua) / DAY)
}

export function ageFrom(dob, now) {
  const b = parseDate(dob)
  const n = new Date(now)
  let age = n.getFullYear() - b.getFullYear()
  const m = n.getMonth() - b.getMonth()
  if (m < 0 || (m === 0 && n.getDate() < b.getDate())) age -= 1
  return age
}

export function haversineKm(a, b) {
  const R = 6371
  const toRad = (x) => (x * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(s))
}

export function initials(name) {
  const clean = String(name || '')
    .replace(/^(Dr\.?|ডা\.?)\s+/i, '')
    .trim()
  const parts = clean.split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function maskName(name) {
  return String(name || '')
    .split(/\s+/)
    .map((w) => (w.length <= 1 ? w : w[0] + '•'.repeat(Math.min(5, w.length - 1))))
    .join(' ')
}

const AVATAR_TONES = [
  'bg-brand-100 text-brand-800',
  'bg-azure-100 text-azure-800',
  'bg-mint-100 text-mint-800',
  'bg-honey-100 text-honey-800',
  'bg-iris-100 text-iris-700',
  'bg-coral-100 text-coral-700',
]

export function toneFor(key) {
  let h = 0
  for (const ch of String(key)) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return AVATAR_TONES[h % AVATAR_TONES.length]
}

// "vr 2049 1187", "VR20491187", "2049-1187" → "VR-2049-1187"
export function normalizePid(input) {
  const digits = String(input || '').replace(/\D/g, '')
  if (digits.length !== 8) return null
  return `VR-${digits.slice(0, 4)}-${digits.slice(4)}`
}

export function digitsOnly(input) {
  return String(input || '').replace(/\D/g, '')
}

export function groupBy(list, keyFn) {
  const out = new Map()
  for (const item of list) {
    const k = keyFn(item)
    if (!out.has(k)) out.set(k, [])
    out.get(k).push(item)
  }
  return out
}

export function sortByDateDesc(list, key = 'date') {
  return [...list].sort((a, b) => {
    const d = String(b[key]).localeCompare(String(a[key]))
    return d !== 0 ? d : String(b.id).localeCompare(String(a.id))
  })
}

export function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v))
}

// Facility opening state at a given time. hours: { open: '07:00', close: '22:00' } or open24
export function openState(facility, now) {
  if (facility.open24) return { open: true, closes: null, always: true }
  const d = new Date(now)
  const mins = d.getHours() * 60 + d.getMinutes()
  const [oh, om] = facility.hours.open.split(':').map(Number)
  const [ch, cm] = facility.hours.close.split(':').map(Number)
  const o = oh * 60 + om
  const c = ch * 60 + cm
  const closedDay = facility.hours.closedDay
  if (closedDay !== undefined && d.getDay() === closedDay) return { open: false, opens: facility.hours.open, closedToday: true }
  if (mins >= o && mins < c) return { open: true, closes: facility.hours.close }
  return { open: false, opens: facility.hours.open }
}

export function googleDirections(lat, lng) {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
}

// Downscale a picked image so it fits comfortably in localStorage.
export function fileToDataUrl(file, maxSide = 1100, quality = 0.72) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      resolve(null)
      return
    }
    const reader = new FileReader()
    reader.onerror = reject
    reader.onload = () => {
      const img = new Image()
      img.onerror = reject
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

export function copyText(text) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text).then(() => true, () => false)
  return Promise.resolve(false)
}
