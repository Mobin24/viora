import { createContext, useContext, useEffect, useMemo, useState } from 'react'

// English is the default; every screen can switch to Bangla. Text lives inline
// as L('English', 'বাংলা') or in data objects shaped { en, bn }.

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯']
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTHS_EN_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const MONTHS_BN = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর']
const DAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const DAYS_EN_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const DAYS_BN = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার']
const DAYS_BN_SHORT = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি']

export function toBnDigits(value) {
  return String(value).replace(/[0-9]/g, (d) => BN_DIGITS[d])
}

// 'YYYY-MM-DD' is read as a local calendar date; anything else goes to Date.
export function parseDate(value) {
  if (value instanceof Date) return value
  if (typeof value === 'number') return new Date(value)
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number)
    return new Date(y, m - 1, d)
  }
  return new Date(value)
}

function groupThousands(num, decimals) {
  const fixed = decimals === undefined ? String(num) : Number(num).toFixed(decimals)
  const [int, frac] = fixed.split('.')
  const sign = int.startsWith('-') ? '-' : ''
  const digits = int.replace('-', '')
  // South Asian grouping (1,00,000) reads naturally in Bangladesh for both languages.
  let out = digits
  if (digits.length > 3) {
    const last3 = digits.slice(-3)
    const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',')
    out = `${rest},${last3}`
  }
  return sign + out + (frac ? `.${frac}` : '')
}

function dayPartBn(h) {
  if (h >= 4 && h < 6) return 'ভোর'
  if (h >= 6 && h < 12) return 'সকাল'
  if (h >= 12 && h < 15) return 'দুপুর'
  if (h >= 15 && h < 18) return 'বিকাল'
  if (h >= 18 && h < 20) return 'সন্ধ্যা'
  return 'রাত'
}

export function makeI18n(lang, setLang) {
  const bn = lang === 'bn'
  const digits = (s) => (bn ? toBnDigits(s) : String(s))

  const L = (en, bnText) => (bn && bnText != null ? bnText : en)
  const t = (v) => {
    if (v == null) return ''
    if (typeof v === 'string' || typeof v === 'number') return String(v)
    return (bn ? v.bn ?? v.en : v.en ?? v.bn) ?? ''
  }
  const n = (x, decimals) => (x == null || x === '' ? '' : digits(groupThousands(x, decimals)))
  const money = (x) => `৳${n(Math.round(x))}`

  const date = (value, style = 'long') => {
    if (!value) return ''
    const d = parseDate(value)
    const day = d.getDate()
    const m = d.getMonth()
    const y = d.getFullYear()
    const wd = d.getDay()
    if (style === 'numeric') {
      const s = `${String(day).padStart(2, '0')}/${String(m + 1).padStart(2, '0')}/${y}`
      return digits(s)
    }
    if (bn) {
      if (style === 'short') return `${toBnDigits(day)} ${MONTHS_BN[m]}`
      if (style === 'month') return `${MONTHS_BN[m]} ${toBnDigits(y)}`
      if (style === 'weekday') return `${DAYS_BN[wd]}, ${toBnDigits(day)} ${MONTHS_BN[m]}`
      if (style === 'wd') return DAYS_BN_SHORT[wd]
      if (style === 'full') return `${DAYS_BN[wd]}, ${toBnDigits(day)} ${MONTHS_BN[m]} ${toBnDigits(y)}`
      return `${toBnDigits(day)} ${MONTHS_BN[m]} ${toBnDigits(y)}`
    }
    if (style === 'short') return `${day} ${MONTHS_EN[m]}`
    if (style === 'month') return `${MONTHS_EN[m]} ${y}`
    if (style === 'weekday') return `${DAYS_EN[wd]}, ${day} ${MONTHS_EN[m]}`
    if (style === 'wd') return DAYS_EN[wd]
    if (style === 'full') return `${DAYS_EN_LONG[wd]}, ${day} ${MONTHS_EN_LONG[m]} ${y}`
    return `${day} ${MONTHS_EN[m]} ${y}`
  }

  const time = (value) => {
    if (!value) return ''
    let h
    let min
    if (typeof value === 'string' && /^\d{1,2}:\d{2}$/.test(value)) {
      ;[h, min] = value.split(':').map(Number)
    } else {
      const d = parseDate(value)
      h = d.getHours()
      min = d.getMinutes()
    }
    const h12 = h % 12 === 0 ? 12 : h % 12
    const mm = String(min).padStart(2, '0')
    if (bn) return `${dayPartBn(h)} ${toBnDigits(h12)}:${toBnDigits(mm)}`
    return `${h12}:${mm} ${h < 12 ? 'AM' : 'PM'}`
  }

  const dateTime = (value) => `${date(value, 'short')}, ${time(value)}`

  const rel = (value, now) => {
    const diff = Math.max(0, now - parseDate(value).getTime())
    const min = Math.floor(diff / 60000)
    if (min < 1) return L('just now', 'এইমাত্র')
    if (min < 60) return L(`${min}m`, `${toBnDigits(min)} মিনিট আগে`)
    const h = Math.floor(min / 60)
    if (h < 24) return L(`${h}h`, `${toBnDigits(h)} ঘণ্টা আগে`)
    const d = Math.floor(h / 24)
    if (d < 7) return L(`${d}d`, `${toBnDigits(d)} দিন আগে`)
    if (d < 30) return L(`${Math.floor(d / 7)}w`, `${toBnDigits(Math.floor(d / 7))} সপ্তাহ আগে`)
    return date(value, 'short')
  }

  const dur = (minutes) => {
    const m = Math.max(0, Math.round(minutes))
    if (m < 60) return L(`${m} min`, `${toBnDigits(m)} মিনিট`)
    const h = Math.floor(m / 60)
    const r = m % 60
    if (!r) return L(`${h} h`, `${toBnDigits(h)} ঘণ্টা`)
    return L(`${h} h ${r} min`, `${toBnDigits(h)} ঘণ্টা ${toBnDigits(r)} মিনিট`)
  }

  // mm:ss or h:mm:ss for countdowns
  const clock = (ms) => {
    const total = Math.max(0, Math.ceil(ms / 1000))
    const h = Math.floor(total / 3600)
    const m = Math.floor((total % 3600) / 60)
    const s = total % 60
    const core = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    return digits(h ? `${h}:${core}` : core)
  }

  const plural = (count, one, many, bnWord) =>
    bn ? `${toBnDigits(count)} ${bnWord}` : `${groupThousands(count)} ${count === 1 ? one : many}`

  return { lang, bn, setLang, L, t, n, money, date, time, dateTime, rel, dur, clock, digits, plural }
}

const LangContext = createContext(null)

function initialLang() {
  try {
    return localStorage.getItem('viora.lang') === 'bn' ? 'bn' : 'en'
  } catch {
    return 'en'
  }
}

export function LangProvider({ children }) {
  const [lang, setLang] = useState(initialLang)

  useEffect(() => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem('viora.lang', lang)
    } catch {
      /* private mode */
    }
  }, [lang])

  const value = useMemo(() => makeI18n(lang, setLang), [lang])
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}

export function useLang() {
  return useContext(LangContext)
}
