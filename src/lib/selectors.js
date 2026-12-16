import { LAB_TESTS, SPECIALTIES } from '../data/catalog.js'
import { DAY, haversineKm, sortByDateDesc, clamp } from './utils.js'

export const userKey = (kind, id) => `${kind}:${id}`

export const getDoctor = (db, id) => db.doctors.find((d) => d.id === id) || null
export const getFacility = (db, id) => db.facilities.find((f) => f.id === id) || null
export const getPatient = (db, id) => db.patients.find((p) => p.id === id) || null
export const getRecord = (db, id) => db.records.find((r) => r.id === id) || null
export const getOffer = (db, id) => db.offers.find((o) => o.id === id) || null

export const VIORA_DESK = {
  kind: 'viora', id: 'viora',
  name: { en: 'Viora Health Desk', bn: 'ভায়োরা হেলথ ডেস্ক' },
  sub: { en: 'Official · Health tips & updates', bn: 'অফিশিয়াল · স্বাস্থ্য পরামর্শ ও আপডেট' },
}

const FACILITY_TYPE = {
  hospital: { en: 'Hospital', bn: 'হাসপাতাল' },
  diagnostic: { en: 'Diagnostic centre', bn: 'ডায়াগনস্টিক সেন্টার' },
  clinic: { en: 'Clinic', bn: 'ক্লিনিক' },
}
export const facilityTypeLabel = (type) => FACILITY_TYPE[type] || FACILITY_TYPE.clinic
export const specialtyLabel = (key) => SPECIALTIES[key] || { en: key, bn: key }

// A uniform description of whoever is behind a post, comment, review or log line.
export function actorInfo(db, actor) {
  if (!actor) return null
  if (actor.kind === 'viora') return { ...VIORA_DESK, link: null, verified: true }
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
// Ratings, follows, offers, places
// ---------------------------------------------------------------------------
export function reviewsFor(db, kind, id) {
  return db.reviews.filter((r) => r.target.kind === kind && r.target.id === id).sort((a, b) => b.at.localeCompare(a.at))
}

export function ratingOf(db, kind, id) {
  const base = (kind === 'doctor' ? getDoctor(db, id) : getFacility(db, id))?.rating ?? { avg: 0, count: 0 }
  const extra = reviewsFor(db, kind, id).filter((r) => r.added)
  const sum = base.avg * base.count + extra.reduce((s, r) => s + r.rating, 0)
  const count = base.count + extra.length
  return { avg: count ? sum / count : 0, count }
}

export function isFollowing(db, viewerKey, targetKey) {
  return !!db.follows[viewerKey]?.includes(targetKey)
}

export function followerCount(db, kind, id) {
  const base = (kind === 'doctor' ? getDoctor(db, id) : getFacility(db, id))?.followers ?? 0
  const key = `${kind}:${id}`
  const added = Object.values(db.follows).filter((list) => list.includes(key)).length
  return base + added
}

export function offerIsLive(offer, now) {
  if (offer.status !== 'active') return false
  if (!offer.validUntil) return true
  const end = new Date(`${offer.validUntil}T23:59:59`).getTime()
  return end >= now
}

export function liveOffers(db, now) {
  return db.offers.filter((o) => offerIsLive(o, now)).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function discountPct(offer) {
  if (!offer.was) return 0
  return Math.round((1 - offer.price / offer.was) * 100)
}

export function withDistance(list, loc) {
  return list.map((f) => ({ ...f, km: haversineKm(loc, f) })).sort((a, b) => a.km - b.km)
}

export function testPriceList(db, testKey) {
  return db.facilities
    .filter((f) => f.tests[testKey])
    .map((f) => ({ facility: f, price: f.tests[testKey] }))
    .sort((a, b) => a.price - b.price)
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
// Notifications & ads
// ---------------------------------------------------------------------------
export function notificationsFor(db, key) {
  return db.notifications.filter((n) => n.to === key).sort((a, b) => b.at.localeCompare(a.at))
}

export function unreadCount(db, key) {
  return db.notifications.filter((n) => n.to === key && !n.read).length
}

export function campaignStats(c, now) {
  const start = new Date(c.startAt).getTime()
  const stop = c.status === 'paused' && c.pausedAt ? new Date(c.pausedAt).getTime() : now
  const elapsed = clamp((stop - start) / DAY, 0, c.days)
  const reachPerTaka = 7.6 + (c.radiusKm || 3) * 0.35
  const impressions = Math.round(c.budget * elapsed * reachPerTaka)
  const clicks = Math.round(impressions * 0.031)
  const bookings = Math.round(clicks * 0.12)
  const spent = Math.round(c.budget * elapsed)
  const ended = (now - start) / DAY >= c.days
  return { impressions, clicks, bookings, spent, ended, progress: elapsed / c.days }
}

export function estimateReach(budget, days, radiusKm, areas = 1) {
  const reachPerTaka = 7.6 + radiusKm * 0.35
  const base = budget * days * reachPerTaka
  return { low: Math.round(base * 0.82), high: Math.round(base * (1.12 + areas * 0.03)) }
}
