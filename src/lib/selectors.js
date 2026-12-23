import { HOME_LOCATION, LAB_TESTS, SPECIALTIES } from '../data/catalog.js'
import { haversineKm, sortByDateDesc } from './utils.js'

export const userKey = (kind, id) => `${kind}:${id}`

export const getDoctor = (db, id) => db.doctors.find((d) => d.id === id) || null
export const getFacility = (db, id) => db.facilities.find((f) => f.id === id) || null
export const getPatient = (db, id) => db.patients.find((p) => p.id === id) || null
export const getRecord = (db, id) => db.records.find((r) => r.id === id) || null

const FACILITY_TYPE = {
  hospital: { en: 'Hospital', bn: 'হাসপাতাল' },
  diagnostic: { en: 'Diagnostic centre', bn: 'ডায়াগনস্টিক সেন্টার' },
  clinic: { en: 'Clinic', bn: 'ক্লিনিক' },
}
export const facilityTypeLabel = (type) => FACILITY_TYPE[type] || FACILITY_TYPE.clinic
export const specialtyLabel = (key) => SPECIALTIES[key] || { en: key, bn: key }

// A uniform description of whoever is behind a log line or the signed-in user.
export function actorInfo(db, actor) {
  if (!actor) return null
  if (actor.kind === 'doctor') {
    const d = getDoctor(db, actor.id)
    if (!d) return null
    const f = getFacility(db, d.facilityId)
    return {
      kind: 'doctor', id: d.id, name: d.name, photo: d.photo, verified: true,
      sub: { en: `${specialtyLabel(d.specialty).en} · ${f?.name.en ?? ''}`, bn: `${specialtyLabel(d.specialty).bn} · ${f?.name.bn ?? ''}` },
      link: `/doctor/${d.id}`,
    }
  }
  if (actor.kind === 'facility') {
    const f = getFacility(db, actor.id)
    if (!f) return null
    const type = facilityTypeLabel(f.type)
    return {
      kind: 'facility', id: f.id, name: f.name, color: f.color, short: f.short, verified: true,
      sub: { en: `${type.en} · ${f.address.en.split(',').slice(-2, -1)[0]?.trim() ?? ''}`, bn: `${type.bn} · ${f.address.bn.split(',').slice(-2, -1)[0]?.trim() ?? ''}` },
      link: `/facility/${f.id}`,
    }
  }
  if (actor.kind === 'assistant') {
    const a = db.assistants.find((x) => x.id === actor.id)
    const d = a && getDoctor(db, a.doctorId)
    return a ? { kind: 'assistant', id: a.id, name: a.name, photo: null, sub: { en: `Assistant to ${d?.name.en}`, bn: `${d?.name.bn}-এর সহকারী` }, link: null } : null
  }
  if (actor.kind === 'admin') {
    const a = db.admins.find((x) => x.id === actor.id)
    return a ? { kind: 'admin', id: a.id, name: a.name, photo: null, sub: { en: 'Platform admin', bn: 'প্ল্যাটফর্ম অ্যাডমিন' }, link: null } : null
  }
  if (actor.kind === 'patient') {
    const p = getPatient(db, actor.id)
    if (!p) return null
    const [fe, ...re] = p.name.en.split(' ')
    const [fb, ...rb] = p.name.bn.split(' ')
    return {
      kind: 'patient', id: p.id,
      name: { en: `${fe} ${re.length ? re[re.length - 1][0] + '.' : ''}`.trim(), bn: `${fb} ${rb.length ? [...rb[rb.length - 1]][0] + '.' : ''}`.trim() },
      fullName: p.name, photo: p.photo || null,
      sub: { en: 'Patient · Viora member', bn: 'রোগী · ভায়োরা সদস্য' }, link: null,
    }
  }
  return null
}

// ---------------------------------------------------------------------------
// Records
// ---------------------------------------------------------------------------
export function recordsOf(db, patientId) {
  return sortByDateDesc(db.records.filter((r) => r.patientId === patientId), 'date')
}

export function recordTitle(record) {
  if (record.title) return record.title
  if (record.type === 'lab') {
    const names = record.panels.map((p) => LAB_TESTS[p.test]?.name ?? { en: p.test, bn: p.test })
    if (names.length === 1) return names[0]
    return { en: names.map((n) => n.en).join(', '), bn: names.map((n) => n.bn).join(', ') }
  }
  return { en: 'Record', bn: 'রেকর্ড' }
}

export const RECORD_TYPES = {
  prescription: { en: 'Prescription', bn: 'প্রেসক্রিপশন', tone: 'azure' },
  lab: { en: 'Lab report', bn: 'ল্যাব রিপোর্ট', tone: 'honey' },
  imaging: { en: 'Imaging', bn: 'ইমেজিং', tone: 'iris' },
  scan: { en: 'Scanned paper', bn: 'স্ক্যান করা কাগজ', tone: 'brand' },
  note: { en: 'Hospital note', bn: 'হাসপাতালের নোট', tone: 'coral' },
  vaccine: { en: 'Vaccine', bn: 'টিকা', tone: 'mint' },
}

export const SOURCE_LABEL = {
  doctor: { en: 'Signed by the doctor', bn: 'ডাক্তারের স্বাক্ষরিত', verified: true },
  lab: { en: 'Sent by the lab', bn: 'ল্যাব থেকে পাঠানো', verified: true },
  hospital: { en: 'From the hospital', bn: 'হাসপাতাল থেকে', verified: true },
  import: { en: 'Imported from hospital records', bn: 'হাসপাতালের রেকর্ড থেকে আনা', verified: true },
  scan: { en: 'Scanned paper, read by AI', bn: 'স্ক্যান করা কাগজ, এআই পড়েছে', verified: false },
  self: { en: 'Added by the patient', bn: 'রোগী নিজে যোগ করেছেন', verified: false },
}

// Who wrote / sent a record, for list rows and headers.
export function recordAuthor(db, r) {
  const d = r.doctorId ? getDoctor(db, r.doctorId) : null
  const f = r.facilityId ? getFacility(db, r.facilityId) : null
  if (d) return { name: d.name, sub: f ? f.name : specialtyLabel(d.specialty), photo: d.photo, doctor: d, facility: f }
  if (r.ext) return { name: r.ext.name, sub: r.ext.place || r.ext.title || (f ? f.name : null), facility: f }
  if (f) return { name: f.name, sub: facilityTypeLabel(f.type), facility: f, color: f.color, short: f.short }
  return { name: { en: 'Added by you', bn: 'আপনি যোগ করেছেন' }, sub: null }
}

export function labFlags(record) {
  if (record.type !== 'lab') return 0
  let n = 0
  for (const panel of record.panels) {
    const def = LAB_TESTS[panel.test]
    if (!def?.params) continue
    for (const p of def.params) {
      const v = panel.results[p.key]
      if (v === undefined) continue
      if (p.qual) {
        if (String(v).toLowerCase() !== String(p.normal).toLowerCase()) n++
      } else if ((p.hi !== undefined && v > p.hi) || (p.lo !== undefined && v < p.lo)) n++
    }
  }
  return n
}

// ---------------------------------------------------------------------------
// Places & prices
// ---------------------------------------------------------------------------
export function withDistance(list, loc) {
  return list.map((f) => ({ ...f, km: haversineKm(loc, f) })).sort((a, b) => a.km - b.km)
}

// What a lab charges for a test after its own discount, if it has one.
export function testPrice(facility, testKey) {
  const list = facility.tests[testKey]
  if (list == null) return null
  const off = facility.offerPct?.[testKey] || 0
  return { price: off ? Math.round((list * (100 - off)) / 100 / 5) * 5 : list, was: off ? list : null, off }
}

// Sorted by final price or by distance only: a discount never lifts a lab.
export function testPriceList(db, testKey, { sort = 'price', loc = HOME_LOCATION } = {}) {
  return db.facilities
    .filter((f) => f.tests[testKey] != null)
    .map((f) => ({ facility: f, km: haversineKm(loc, f), ...testPrice(f, testKey) }))
    .sort((a, b) => (sort === 'distance' ? a.km - b.km : a.price - b.price || a.km - b.km))
}

// Next day the doctor sits in a chamber, starting today.
export function nextChamber(doctor, now) {
  if (!doctor.chambers?.length) return null
  const d = new Date(now)
  for (let i = 0; i < 8; i++) {
    const day = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i)
    for (const ch of doctor.chambers) {
      if (!ch.days.includes(day.getDay())) continue
      if (i === 0) {
        const [h, mm] = ch.to.split(':').map(Number)
        if (d.getHours() * 60 + d.getMinutes() >= h * 60 + mm - 30) continue
      }
      return { date: day, chamber: ch, offset: i }
    }
  }
  return null
}

// ---------------------------------------------------------------------------
// Access
// ---------------------------------------------------------------------------
export function grantIsLive(g, now) {
  return !g.endedAt && new Date(g.expiresAt).getTime() > now
}

export function liveGrantFor(db, doctorId, patientId, now) {
  return db.grants.find((g) => g.actor.kind === 'doctor' && g.actor.id === doctorId && g.patientId === patientId && grantIsLive(g, now)) || null
}

export function liveGrantsOfPatient(db, patientIds, now) {
  return db.grants.filter((g) => patientIds.includes(g.patientId) && grantIsLive(g, now))
}

export function liveGrantsOfDoctor(db, doctorId, now) {
  return db.grants.filter((g) => g.actor.kind === 'doctor' && g.actor.id === doctorId && grantIsLive(g, now))
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------
export function notificationsFor(db, key) {
  return db.notifications.filter((n) => n.to === key).sort((a, b) => b.at.localeCompare(a.at))
}

export function unreadCount(db, key) {
  return db.notifications.filter((n) => n.to === key && !n.read).length
}

// ---------------------------------------------------------------------------
// Care: prescriptions, referrals, corrections
// ---------------------------------------------------------------------------
export const prescriptionsBy = (db, doctorId) => sortByDateDesc(db.records.filter((r) => r.type === 'prescription' && r.src === 'doctor' && r.doctorId === doctorId), 'date')

// Short code printed under the QR of every signed prescription.
export function rxCode(record) {
  let h = 7
  for (const ch of record.id + record.patientId) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return `RX-${h.toString(36).toUpperCase().padStart(7, '0').slice(-7)}`
}
export const findRxByCode = (db, code) => {
  const c = String(code || '').trim().toUpperCase().replace(/^RX-?/, 'RX-')
  return db.records.find((r) => r.type === 'prescription' && r.src === 'doctor' && r.doctorId && rxCode(r) === c) || null
}

export const REFERRAL_STEPS = ['sent', 'accepted', 'arrived', 'done']
export const REFERRAL_LABEL = {
  sent: { en: 'Sent', bn: 'পাঠানো হয়েছে' },
  accepted: { en: 'Accepted', bn: 'গ্রহণ করেছে' },
  arrived: { en: 'Patient arrived', bn: 'রোগী পৌঁছেছেন' },
  done: { en: 'Seen', bn: 'দেখা হয়েছে' },
}

// Records only the author, not the patient, may remove.
export const isSelfAdded = (r) => ['self', 'scan'].includes(r.src)
