// Every change to the demo data goes through one of these mutators, always
// called inside store.update((db, now) => ...). They mutate the draft and may
// return a result for the caller.

import { HOUR, MIN, isoDate } from './utils.js'
import { getDoctor, getFacility, getPatient, getRecord, grantIsLive, userKey } from './selectors.js'
import { LAB_TESTS } from '../data/catalog.js'

const T = (en, bn) => ({ en, bn })
const iso = (ms) => new Date(ms).toISOString()
const rid = (prefix) => `${prefix}-${Math.random().toString(36).slice(2, 8)}`

export function notify(db, now, to, { icon, title, body, link }) {
  db.notifications.push({ id: rid('n'), to, at: iso(now), icon, title, body: body || null, link: link || null, read: false })
}

export function logAccess(db, now, patientId, actor, action, extra = {}) {
  db.accessLog.push({ id: rid('l'), patientId, actor, action, at: iso(now), ...extra })
}

// ---------------------------------------------------------------------------
// Sharing & access
// ---------------------------------------------------------------------------
export function generateShare(db, now, { patientId, minutes, forDoctorId = null }) {
  for (const s of db.shares) if (s.patientId === patientId && s.status === 'active') s.status = 'replaced'
  const code = db.otpCount === 0 ? '482913' : String(100000 + Math.floor(Math.random() * 900000))
  db.otpCount += 1
  const share = { id: rid('sh'), patientId, code, minutes, forDoctorId, createdAt: iso(now), expiresAt: iso(now + 5 * MIN), status: 'active' }
  db.shares.push(share)
  return share
}

export function cancelShare(db, shareId) {
  const s = db.shares.find((x) => x.id === shareId)
  if (s && s.status === 'active') s.status = 'cancelled'
}

export function redeemShare(db, now, { patientId, code, doctorId }) {
  const patient = getPatient(db, patientId)
  if (!patient) return { ok: false, error: 'no-patient' }
  const candidates = db.shares.filter((s) => s.patientId === patientId && s.code === code)
  if (!candidates.length) return { ok: false, error: 'wrong-code' }
  const share = candidates[candidates.length - 1]
  if (share.status === 'used') return { ok: false, error: 'used' }
  if (share.status !== 'active') return { ok: false, error: 'cancelled' }
  if (new Date(share.expiresAt).getTime() < now) {
    share.status = 'expired'
    return { ok: false, error: 'expired' }
  }
  for (const g of db.grants) {
    if (g.patientId === patientId && g.actor.id === doctorId && grantIsLive(g, now)) {
      g.endedAt = iso(now)
      g.endedBy = 'renewed'
    }
  }
  const grant = { id: rid('g'), patientId, actor: { kind: 'doctor', id: doctorId }, scope: 'full', grantedAt: iso(now), expiresAt: iso(now + share.minutes * MIN), endedAt: null }
  db.grants.push(grant)
  share.status = 'used'
  share.usedBy = doctorId
  share.usedAt = iso(now)
  share.grantId = grant.id
  logAccess(db, now, patientId, { kind: 'doctor', id: doctorId }, 'opened', { grantId: grant.id })
  const doctor = getDoctor(db, doctorId)
  const owner = patient.managedBy || patient.id
  notify(db, now, userKey('patient', owner), {
    icon: 'access',
    title: T(`${doctor.name.en} opened ${patient.managedBy ? `${patient.name.en.split(' ')[0]}’s` : 'your'} record`, `${doctor.name.bn} ${patient.managedBy ? `${patient.name.bn.split(' ')[0]}-এর` : 'আপনার'} রেকর্ড খুলেছেন`),
    body: T(`Access for ${share.minutes >= 60 ? `${share.minutes / 60} h` : `${share.minutes} min`}. You can stop it any time.`, `${share.minutes >= 60 ? `${share.minutes / 60} ঘণ্টা` : `${share.minutes} মিনিট`} অ্যাক্সেস। যেকোনো সময় বন্ধ করতে পারবেন।`),
    link: '/share',
  })
  return { ok: true, grant }
}

export function endGrant(db, now, grantId, by) {
  const g = db.grants.find((x) => x.id === grantId)
  if (!g || g.endedAt) return
  g.endedAt = iso(now)
  g.endedBy = by
  const minutes = Math.max(1, Math.round((now - new Date(g.grantedAt).getTime()) / MIN))
  const opened = db.accessLog.find((l) => l.grantId === g.id && l.action === 'opened')
  if (opened) opened.minutes = minutes
  if (by === 'patient') {
    logAccess(db, now, g.patientId, { kind: 'patient', id: g.patientId }, 'revoked', { grantId: g.id, target: g.actor })
    const p = getPatient(db, g.patientId)
    notify(db, now, userKey('doctor', g.actor.id), {
      icon: 'lock',
      title: T(`${p.name.en} stopped your access`, `${p.name.bn} আপনার অ্যাক্সেস বন্ধ করেছেন`),
      body: T('Ask for a new code if you still need the record.', 'আবার দরকার হলে নতুন কোড চেয়ে নিন।'),
      link: '/doctor',
    })
  }
}

export function requestAccess(db, now, { doctorId, patientId }) {
  const doctor = getDoctor(db, doctorId)
  const patient = getPatient(db, patientId)
  const owner = patient.managedBy || patient.id
  notify(db, now, userKey('patient', owner), {
    icon: 'request',
    title: T(`${doctor.name.en} is asking to see ${patient.managedBy ? `${patient.name.en.split(' ')[0]}’s` : 'your'} record`, `${doctor.name.bn} ${patient.managedBy ? `${patient.name.bn.split(' ')[0]}-এর` : 'আপনার'} রেকর্ড দেখতে চাইছেন`),
    body: T('Tap to share a one-time code.', 'এককালীন কোড দিতে ট্যাপ করুন।'),
    link: `/share?for=${doctorId}&member=${patientId}`,
  })
}

// ---------------------------------------------------------------------------
// Records
// ---------------------------------------------------------------------------
export function addRecord(db, now, record) {
  const r = { ...record, id: record.id || rid('r'), addedAt: iso(now) }
  db.records.push(r)
  return r
}

export function deleteRecord(db, now, id) {
  const index = db.records.findIndex((r) => r.id === id)
  if (index < 0) return null
  const [removed] = db.records.splice(index, 1)
  logAccess(db, now, removed.patientId, { kind: 'patient', id: removed.patientId }, 'deleted', { title: removed.title || null, recordType: removed.type })
  return { removed, index, logId: db.accessLog[db.accessLog.length - 1].id }
}

export function restoreRecord(db, { removed, index, logId }) {
  if (db.records.some((r) => r.id === removed.id)) return
  db.records.splice(Math.min(index, db.records.length), 0, removed)
  db.accessLog = db.accessLog.filter((l) => l.id !== logId)
}

export function sendPrescription(db, now, { doctorId, patientId, rx, editId = null }) {
  const doctor = getDoctor(db, doctorId)
  const patient = getPatient(db, patientId)
  const owner = patient.managedBy || patient.id
  if (editId) {
    const r = getRecord(db, editId)
    if (!r) return null
    const { history = [], ...prev } = r
    Object.assign(r, rx, { history: [...history, { ...prev, savedAt: r.editedAt || r.addedAt }], editedAt: iso(now) })
    logAccess(db, now, patientId, { kind: 'doctor', id: doctorId }, 'edited', { recordId: r.id })
    notify(db, now, userKey('patient', owner), {
      icon: 'rx',
      title: T(`${doctor.name.en} updated a prescription`, `${doctor.name.bn} একটি প্রেসক্রিপশন হালনাগাদ করেছেন`),
      body: rx.dx, link: `/records/${r.id}`,
    })
    return r
  }
  const record = addRecord(db, now, {
    type: 'prescription', patientId, date: isoDate(now), src: 'doctor', doctorId, facilityId: doctor.facilityId, ...rx,
  })
  logAccess(db, now, patientId, { kind: 'doctor', id: doctorId }, 'prescribed', { recordId: record.id })
  notify(db, now, userKey('patient', owner), {
    icon: 'rx',
    title: T(`New prescription from ${doctor.name.en}`, `${doctor.name.bn}-এর নতুন প্রেসক্রিপশন`),
    body: rx.dx, link: `/records/${record.id}`,
  })
  // The visit is done: tick the patient off the doctor's queue.
  const q = db.queue[doctorId]
  const item = q?.items.find((i) => i.patientId === patientId && i.status !== 'done')
  if (item) item.status = 'done'
  for (const a of db.appointments) if (a.patientId === patientId && a.doctorId === doctorId && a.date === isoDate(now) && a.status === 'booked') a.status = 'done'
  return record
}

export function deliverReport(db, now, { facilityId, patientId, panels, imaging, reportedBy, uploadId, attachment }) {
  const facility = getFacility(db, facilityId)
  const patient = getPatient(db, patientId)
  const base = { patientId, date: isoDate(now), src: 'lab', facilityId, reportedBy, labNo: `${facility.short}-${String(now).slice(-6)}`, attachment: attachment || null }
  const record = imaging
    ? addRecord(db, now, { ...base, type: 'imaging', test: imaging.test, title: LAB_TESTS[imaging.test].name, findings: imaging.findings, impression: imaging.impression, ecg: imaging.ecg || null })
    : addRecord(db, now, { ...base, type: 'lab', panels, title: null })
  let row = uploadId ? db.uploads.find((u) => u.id === uploadId) : null
  if (!row) {
    row = { id: rid('up'), facilityId, patientId, tests: imaging ? [imaging.test] : panels.map((p) => p.test), sampleAt: iso(now - 2 * HOUR) }
    db.uploads.push(row)
  }
  row.status = 'delivered'
  row.deliveredAt = iso(now)
  row.recordId = record.id
  logAccess(db, now, patientId, { kind: 'facility', id: facilityId }, 'uploaded', { recordId: record.id })
  const names = (imaging ? [imaging.test] : panels.map((p) => p.test)).map((k) => LAB_TESTS[k].name)
  notify(db, now, userKey('patient', patient.managedBy || patient.id), {
    icon: 'lab',
    title: T(`New report from ${facility.name.en}`, `${facility.name.bn} থেকে নতুন রিপোর্ট`),
    body: T(names.map((n) => n.en).join(', '), names.map((n) => n.bn).join(', ')),
    link: `/records/${record.id}`,
  })
  return record
}

export function registerSample(db, now, { facilityId, patientId, tests }) {
  const row = { id: rid('up'), facilityId, patientId, tests, status: 'waiting', sampleAt: iso(now) }
  db.uploads.push(row)
  return row
}

// ---------------------------------------------------------------------------
// Feed
// ---------------------------------------------------------------------------
export function toggleLike(db, postId, key) {
  const p = db.posts.find((x) => x.id === postId)
  if (!p) return
  if (p.likedBy.includes(key)) p.likedBy = p.likedBy.filter((k) => k !== key)
  else p.likedBy.push(key)
}

export function addComment(db, now, postId, author, text) {
  const p = db.posts.find((x) => x.id === postId)
  if (!p) return
  p.comments.push({ id: rid('cm'), author, text, at: iso(now) })
  if (p.author.kind !== 'viora' && !(p.author.kind === author.kind && p.author.id === author.id)) {
    notify(db, now, userKey(p.author.kind, p.author.id), {
      icon: 'comment', title: T('New comment on your post', 'আপনার পোস্টে নতুন মন্তব্য'), body: { en: text, bn: text }, link: '/',
    })
  }
}

export function createPost(db, now, { author, text, image = null, kind = 'post', offerId = null, tags = [] }) {
  const post = { id: rid('p'), author, at: iso(now), kind, text, image, offerId, tags, likes: 0, likedBy: [], reposts: 0, comments: [] }
  db.posts.push(post)
  return post
}

export function deletePost(db, postId) {
  db.posts = db.posts.filter((p) => p.id !== postId)
  for (const c of db.campaigns) if (c.postId === postId) c.status = 'ended'
}

export function toggleSave(db, key, postId) {
  const list = db.saved[key] || (db.saved[key] = [])
  const i = list.indexOf(postId)
  if (i >= 0) list.splice(i, 1)
  else list.push(postId)
}

export function repost(db, postId) {
  const p = db.posts.find((x) => x.id === postId)
  if (p) p.reposts += 1
}

export function toggleFollow(db, key, targetKey) {
  const list = db.follows[key] || (db.follows[key] = [])
  const i = list.indexOf(targetKey)
  if (i >= 0) list.splice(i, 1)
  else list.push(targetKey)
}

export function addReview(db, now, { target, patientId, rating, text, share }) {
  const patient = getPatient(db, patientId)
  const verified = db.records.some((r) => r.patientId === patientId && (target.kind === 'doctor' ? r.doctorId === target.id : r.facilityId === target.id))
  const [first, ...rest] = patient.name.en.split(' ')
  const [firstBn, ...restBn] = patient.name.bn.split(' ')
  const review = {
    id: rid('rv'), target, patientId, rating, text: { en: text, bn: text }, at: iso(now), verified, added: true,
    name: { en: `${first} ${rest.length ? rest[rest.length - 1][0] + '.' : ''}`.trim(), bn: `${firstBn} ${restBn.length ? [...restBn[restBn.length - 1]][0] + '.' : ''}`.trim() },
  }
  db.reviews.push(review)
  if (share) createPost(db, now, { author: { kind: 'patient', id: patientId }, text: { en: text, bn: text }, kind: 'review', tags: [] }).reviewId = review.id
  notify(db, now, userKey(target.kind, target.id), {
    icon: 'review', title: T(`New ${rating}★ review from ${review.name.en}`, `${review.name.bn} ${rating}★ রিভিউ দিয়েছেন`), body: { en: `“${text}”`, bn: `“${text}”` },
    link: target.kind === 'doctor' ? `/doctor/${target.id}` : `/facility/${target.id}`,
  })
  return review
}

// ---------------------------------------------------------------------------
// Bookings
// ---------------------------------------------------------------------------
export function bookAppointment(db, now, { patientId, doctorId = null, facilityId = null, offerId = null, date, time, reason }) {
  const patient = getPatient(db, patientId)
  let serial = null
  if (doctorId) {
    const sameDay = db.appointments.filter((a) => a.doctorId === doctorId && a.date === date && a.status !== 'cancelled')
    const q = db.queue[doctorId]
    serial = q && q.date === date ? Math.max(...q.items.map((i) => i.serial)) + 1 : 3 + sameDay.length + (Number(date.slice(-2)) % 5)
    if (q && q.date === date) {
      q.items.push({ serial, name: patient.name, age: new Date(now).getFullYear() - Number(patient.dob.slice(0, 4)), sex: patient.sex, reason, status: 'waiting', patientId, booked: time })
    }
  }
  const appt = { id: rid('ap'), patientId, kind: doctorId ? 'doctor' : 'test', doctorId, facilityId, offerId, date, time, serial, reason, status: 'booked', createdAt: iso(now) }
  db.appointments.push(appt)
  if (offerId) {
    const o = db.offers.find((x) => x.id === offerId)
    if (o) o.bookings += 1
  }
  const to = doctorId ? userKey('doctor', doctorId) : userKey('facility', facilityId)
  notify(db, now, to, {
    icon: 'booking',
    title: doctorId ? T(`${patient.name.en} booked serial #${serial}`, `${patient.name.bn} #${serial} সিরিয়াল নিয়েছেন`) : T(`${patient.name.en} booked a test`, `${patient.name.bn} টেস্ট বুক করেছেন`),
    body: reason, link: doctorId ? '/doctor' : '/lab',
  })
  return appt
}

export function cancelAppointment(db, id) {
  const a = db.appointments.find((x) => x.id === id)
  if (!a) return
  a.status = 'cancelled'
  const q = a.doctorId ? db.queue[a.doctorId] : null
  if (q && q.date === a.date) q.items = q.items.filter((i) => !(i.patientId === a.patientId && i.serial === a.serial))
}

export function callNext(db, doctorId) {
  const q = db.queue[doctorId]
  if (!q) return null
  const serving = q.items.find((i) => i.status === 'serving')
  if (serving) serving.status = 'done'
  const next = q.items.find((i) => i.status === 'waiting')
  if (next) {
    next.status = 'serving'
    q.serving = next.serial
  }
  return next || null
}

// ---------------------------------------------------------------------------
// Offers & ads
// ---------------------------------------------------------------------------
export function createOffer(db, now, { facilityId, offer, text, boost }) {
  const o = { ...offer, id: rid('off'), facilityId, createdAt: iso(now), bookings: 0, views: 0, status: 'active' }
  db.offers.push(o)
  const post = createPost(db, now, { author: { kind: 'facility', id: facilityId }, text, kind: 'offer', offerId: o.id, tags: offer.tags || ['tests'] })
  if (boost) createCampaign(db, now, { owner: { kind: 'facility', id: facilityId }, postId: post.id, ...boost, headline: offer.title })
  return o
}

export function endOffer(db, offerId) {
  const o = db.offers.find((x) => x.id === offerId)
  if (o) o.status = 'ended'
}

export function createCampaign(db, now, { owner, postId, headline, budget, days, areas, radiusKm, interests, cta }) {
  const c = { id: rid('camp'), owner, postId, headline, budget, days, startAt: iso(now), areas, radiusKm, interests, cta, status: 'active' }
  db.campaigns.push(c)
  const p = db.posts.find((x) => x.id === postId)
  if (p) p.sponsored = c.id
  return c
}

export function setCampaignStatus(db, now, id, status) {
  const c = db.campaigns.find((x) => x.id === id)
  if (!c) return
  if (status === 'paused') c.pausedAt = iso(now)
  if (status === 'active' && c.pausedAt) {
    const pausedFor = now - new Date(c.pausedAt).getTime()
    c.startAt = iso(new Date(c.startAt).getTime() + pausedFor)
    c.pausedAt = null
  }
  c.status = status
  const p = db.posts.find((x) => x.id === c.postId)
  if (p) p.sponsored = status === 'ended' ? null : c.id
}

// ---------------------------------------------------------------------------
// Accounts & settings
// ---------------------------------------------------------------------------
export function markAllRead(db, key) {
  for (const n of db.notifications) if (n.to === key) n.read = true
}

export function markRead(db, id) {
  const n = db.notifications.find((x) => x.id === id)
  if (n) n.read = true
}

export function toggleMedTaken(db, patientId, date, drug) {
  const byDate = db.medLog[patientId] || (db.medLog[patientId] = {})
  const list = byDate[date] || (byDate[date] = [])
  const i = list.indexOf(drug)
  if (i >= 0) list.splice(i, 1)
  else list.push(drug)
}

export function updatePatient(db, id, patch) {
  const p = getPatient(db, id)
  if (p) Object.assign(p, patch)
}

export function updateDoctor(db, id, patch) {
  const d = getDoctor(db, id)
  if (d) Object.assign(d, patch)
}

export function updateFacility(db, id, patch) {
  const f = getFacility(db, id)
  if (f) Object.assign(f, patch)
}

function freshId(prefix, taken, pattern) {
  for (;;) {
    const id = pattern(prefix)
    if (!taken.has(id)) return id
  }
}

export function registerPatient(db, now, data) {
  const taken = new Set(db.patients.map((p) => p.id))
  const id = freshId('VR', taken, () => `VR-${1000 + Math.floor(Math.random() * 9000)}-${1000 + Math.floor(Math.random() * 9000)}`)
  const patient = {
    id, nid: data.nid, phone: data.phone, password: data.password, name: data.name, sex: data.sex, dob: data.dob, blood: data.blood || null,
    area: data.area || 'mirpur', address: data.address || { en: 'Dhaka', bn: 'ঢাকা' }, heightCm: null, weightKg: null, createdAt: isoDate(now),
    allergies: data.allergies || [], conditions: data.conditions || [], emergency: data.emergency || null, family: [], isNew: true,
  }
  db.patients.push(patient)
  notify(db, now, userKey('patient', id), {
    icon: 'system',
    title: T('Welcome to Viora. Your Health ID is ready.', 'ভায়োরায় স্বাগতম। আপনার হেলথ আইডি তৈরি।'),
    body: T('Add your old prescriptions and reports: scan the paper and Viora reads it for you.', 'পুরনো প্রেসক্রিপশন ও রিপোর্ট যোগ করুন: কাগজ স্ক্যান করলে ভায়োরা পড়ে নেবে।'),
    link: '/records/new',
  })
  return patient
}

export function registerProfessional(db, now, data) {
  if (data.kind === 'doctor') {
    const taken = new Set(db.doctors.map((d) => d.id))
    const id = freshId('DR', taken, () => `DR-${10000 + Math.floor(Math.random() * 89999)}`)
    db.doctors.push({
      id, bmdc: data.license, gender: data.gender || 'F', photo: null, name: data.name, specialty: data.specialty,
      title: { en: 'Consultant', bn: 'কনসালট্যান্ট' }, degrees: data.degrees || 'MBBS', facilityId: data.facilityId,
      chambers: [{ facilityId: data.facilityId, days: [6, 0, 1, 2, 3, 4], from: '17:00', to: '21:00', room: '—' }],
      fee: { new: Number(data.fee) || 800, followUp: Math.round((Number(data.fee) || 800) * 0.6) }, experience: Number(data.experience) || 1,
      languages: ['Bangla', 'English'], bio: { en: '', bn: '' }, interests: ['general'], rating: { avg: 0, count: 0 }, followers: 0, isNew: true,
    })
    return { kind: 'doctor', id }
  }
  const taken = new Set(db.facilities.map((f) => f.id))
  const id = freshId('HS', taken, () => `HS-${30000 + Math.floor(Math.random() * 9999)}`)
  const words = data.name.en.split(/\s+/).filter(Boolean)
  db.facilities.push({
    id, type: data.type, short: (words[0][0] + (words[1]?.[0] || words[0][1] || '')).toUpperCase(), color: '#0c7182', name: data.name,
    area: data.area, lat: data.lat, lng: data.lng, address: data.address, phone: data.phone, hours: { open: '08:00', close: '22:00' },
    established: new Date(now).getFullYear(), cover: '/images/photos/lab-sample.jpg', tagline: { en: '', bn: '' }, about: { en: '', bn: '' },
    services: [], tests: { cbc: 400, rbs: 150, lipid: 1400 }, rating: { avg: 0, count: 0 }, followers: 0, isNew: true, license: data.license,
  })
  return { kind: 'facility', id }
}
