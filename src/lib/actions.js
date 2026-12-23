// Every change to the demo data goes through one of these mutators, always
// called inside store.update((db, now) => ...). They mutate the draft and may
// return a result for the caller.

import { HOUR, MIN, isoDate } from './utils.js'
import { getDoctor, getFacility, getPatient, getRecord, grantIsLive, isSelfAdded, rxCode, userKey } from './selectors.js'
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

const MAX_TRIES = 5

export function redeemShare(db, now, { patientId, code, doctorId }) {
  const patient = getPatient(db, patientId)
  if (!patient) return { ok: false, error: 'no-patient' }
  // Five wrong codes lock this doctor out of this patient for 15 minutes.
  const key = `${doctorId}:${patientId}`
  const tries = db.codeAttempts[key]
  if (tries?.until > now) return { ok: false, error: 'locked' }
  const candidates = db.shares.filter((s) => s.patientId === patientId && s.code === code)
  if (!candidates.length) {
    const count = (tries && !tries.until ? tries.count : 0) + 1
    db.codeAttempts[key] = { count, until: count >= MAX_TRIES ? now + 15 * MIN : 0 }
    return count >= MAX_TRIES ? { ok: false, error: 'locked' } : { ok: false, error: 'wrong-code', left: MAX_TRIES - count }
  }
  delete db.codeAttempts[key]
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

// Patients can remove only what they added themselves. Doctor and lab records
// stay; a patient can hide them or report a mistake instead.
export function deleteRecord(db, now, id) {
  const index = db.records.findIndex((r) => r.id === id)
  if (index < 0 || !isSelfAdded(db.records[index])) return null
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
// Bookings
// ---------------------------------------------------------------------------
export function bookAppointment(db, now, { patientId, doctorId = null, facilityId = null, date, time, reason }) {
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
  const appt = { id: rid('ap'), patientId, kind: doctorId ? 'doctor' : 'test', doctorId, facilityId, date, time, serial, reason, status: 'booked', createdAt: iso(now) }
  db.appointments.push(appt)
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
      languages: ['Bangla', 'English'], bio: { en: '', bn: '' }, interests: ['general'], isNew: true, password: data.password,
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
    services: [], tests: { cbc: 400, rbs: 150, lipid: 1400 }, isNew: true, license: data.license, password: data.password,
  })
  return { kind: 'facility', id }
}

// ---------------------------------------------------------------------------
// SMS (demo): messages show up on the on-screen phone instead of a real SIM
// ---------------------------------------------------------------------------
export function sendSms(db, now, { phone, text, signup = false }) {
  const sms = { id: rid('sms'), phone, text, signup, at: iso(now) }
  db.sms.push(sms)
  if (db.sms.length > 30) db.sms.shift()
  return sms
}

export function sendOtp(db, now, phone) {
  const code = String(100000 + Math.floor(Math.random() * 900000))
  sendSms(db, now, { phone, signup: true, text: T(`Viora: your code is ${code}. Never tell it to anyone who calls you.`, `ভায়োরা: আপনার কোড ${code}। ফোন করে কেউ চাইলে বলবেন না।`) })
  return code
}

// ---------------------------------------------------------------------------
// Patient control: hide a record, report a mistake
// ---------------------------------------------------------------------------
export function setHidden(db, now, recordId, hidden) {
  const r = getRecord(db, recordId)
  if (!r) return
  r.hidden = hidden
  logAccess(db, now, r.patientId, { kind: 'patient', id: r.patientId }, hidden ? 'hidden' : 'unhidden', { recordId })
}

export function reportMistake(db, now, { recordId, text }) {
  const r = getRecord(db, recordId)
  const to = r.doctorId && r.type === 'prescription' ? { kind: 'doctor', id: r.doctorId } : r.facilityId ? { kind: 'facility', id: r.facilityId } : r.doctorId ? { kind: 'doctor', id: r.doctorId } : null
  const c = { id: rid('cor'), patientId: r.patientId, recordId, to, text, at: iso(now), status: 'open', reply: null }
  db.corrections.push(c)
  if (to) {
    const p = getPatient(db, r.patientId)
    notify(db, now, userKey(to.kind, to.id), {
      icon: 'request', title: T(`${p.name.en} reported a mistake`, `${p.name.bn} একটি ভুল জানিয়েছেন`), body: { en: text, bn: text }, link: to.kind === 'doctor' ? '/prescriptions?tab=mistakes' : '/lab',
    })
  }
  return c
}

export function resolveMistake(db, now, id, { status, reply }) {
  const c = db.corrections.find((x) => x.id === id)
  if (!c) return
  Object.assign(c, { status, reply: reply || null, resolvedAt: iso(now) })
  const p = getPatient(db, c.patientId)
  notify(db, now, userKey('patient', p.managedBy || p.id), {
    icon: status === 'fixed' ? 'rx' : 'system',
    title: status === 'fixed' ? T('Your correction was accepted', 'আপনার সংশোধন গ্রহণ করা হয়েছে') : T('Your correction was reviewed: no change needed', 'আপনার সংশোধন দেখা হয়েছে: পরিবর্তন লাগবে না'),
    body: reply ? { en: reply, bn: reply } : null, link: `/records/${c.recordId}`,
  })
}

// ---------------------------------------------------------------------------
// Emergency access: a written reason opens only the life-saving facts
// ---------------------------------------------------------------------------
export function openEmergency(db, now, { doctorId, patientId, reason }) {
  const e = { id: rid('em'), doctorId, patientId, reason, at: iso(now), review: 'pending' }
  db.emergencies.push(e)
  const doctor = getDoctor(db, doctorId)
  const p = getPatient(db, patientId)
  logAccess(db, now, patientId, { kind: 'doctor', id: doctorId }, 'emergency', { reason })
  notify(db, now, userKey('patient', p.managedBy || p.id), {
    icon: 'lock', title: T(`${doctor.name.en} used emergency access`, `${doctor.name.bn} জরুরি অ্যাক্সেস ব্যবহার করেছেন`),
    body: T(`Reason: ${reason}. An admin will review it.`, `কারণ: ${reason}। অ্যাডমিন যাচাই করবেন।`), link: '/share',
  })
  const contact = p.emergency?.phone || p.phone
  if (contact) sendSms(db, now, { phone: contact, text: T(`Viora: ${doctor.name.en} opened the emergency card of ${p.name.en}.`, `ভায়োরা: ${doctor.name.bn} ${p.name.bn}-এর জরুরি কার্ড খুলেছেন।`) })
  return e
}

export function reviewEmergency(db, now, id, review) {
  const e = db.emergencies.find((x) => x.id === id)
  if (e) Object.assign(e, { review, reviewedAt: iso(now) })
}

// ---------------------------------------------------------------------------
// Referrals: hospital A to hospital B, tracked until the patient is seen
// ---------------------------------------------------------------------------
export function createReferral(db, now, { patientId, fromDoctorId, toFacilityId, reason }) {
  const doctor = getDoctor(db, fromDoctorId)
  const to = getFacility(db, toFacilityId)
  const p = getPatient(db, patientId)
  const id = `RF-${Math.max(2040, ...db.referrals.map((r) => Number(r.id.slice(3)) || 0)) + 1}`
  const ref = { id, patientId, fromDoctorId, fromFacilityId: doctor.facilityId, toFacilityId, reason: { en: reason, bn: reason }, status: 'sent', steps: [{ status: 'sent', at: iso(now) }] }
  db.referrals.push(ref)
  notify(db, now, userKey('patient', p.managedBy || p.id), { icon: 'booking', title: T(`Referred to ${to.name.en}`, `${to.name.bn}-এ রেফার করা হয়েছে`), body: ref.reason, link: '/referrals' })
  notify(db, now, userKey('facility', toFacilityId), { icon: 'booking', title: T(`New referral ${id}`, `নতুন রেফারেল ${id}`), body: T(`From ${doctor.name.en}`, `${doctor.name.bn} পাঠিয়েছেন`), link: '/lab?tab=referrals' })
  return ref
}

export function moveReferral(db, now, id, status) {
  const r = db.referrals.find((x) => x.id === id)
  if (!r) return
  r.status = status
  r.steps.push({ status, at: iso(now) })
  const p = getPatient(db, r.patientId)
  const to = getFacility(db, r.toFacilityId)
  const word = { accepted: T('accepted the referral', 'রেফারেল গ্রহণ করেছে'), arrived: T('marked the patient as arrived', 'রোগী পৌঁছেছেন বলে জানিয়েছে'), done: T('has seen the patient', 'রোগী দেখেছে') }[status]
  const msg = { icon: 'booking', title: T(`${to.name.en} ${word.en}`, `${to.name.bn} ${word.bn}`), body: T(`Referral ${id}: ${p.name.en}`, `রেফারেল ${id}: ${p.name.bn}`) }
  notify(db, now, userKey('doctor', r.fromDoctorId), { ...msg, link: '/prescriptions?tab=referrals' })
  notify(db, now, userKey('patient', p.managedBy || p.id), { ...msg, link: '/referrals' })
}

// ---------------------------------------------------------------------------
// Pharmacy: mark a genuine prescription as dispensed (once)
// ---------------------------------------------------------------------------
export function dispense(db, now, recordId, pharmacy) {
  const r = getRecord(db, recordId)
  if (!r || r.dispensed) return false
  r.dispensed = { at: iso(now), pharmacy }
  const p = getPatient(db, r.patientId)
  notify(db, now, userKey('patient', p.managedBy || p.id), { icon: 'rx', title: T('Medicines given by the pharmacy', 'ফার্মেসি ওষুধ দিয়েছে'), body: T(`${pharmacy} · ${rxCode(r)}`, `${pharmacy} · ${rxCode(r)}`), link: `/records/${r.id}` })
  return true
}

// ---------------------------------------------------------------------------
// Chamber assistant
// ---------------------------------------------------------------------------
export function addToQueue(db, now, { doctorId, patient = null, walkIn = null, reason }) {
  const today = isoDate(now)
  if (!db.queue[doctorId] || db.queue[doctorId].date !== today) db.queue[doctorId] = { date: today, serving: 0, items: [] }
  const q = db.queue[doctorId]
  const serial = Math.max(0, ...q.items.map((i) => i.serial)) + 1
  const at = new Date(now)
  const item = {
    serial, name: patient ? patient.name : walkIn.name, age: patient ? new Date(now).getFullYear() - Number(patient.dob.slice(0, 4)) : walkIn.age, sex: patient ? patient.sex : walkIn.sex,
    reason: { en: reason || 'Consultation', bn: reason || 'পরামর্শ' }, status: 'waiting', patientId: patient?.id || null,
    booked: `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`,
  }
  q.items.push(item)
  return item
}

export function saveVitals(db, doctorId, serial, vitals) {
  const item = db.queue[doctorId]?.items.find((i) => i.serial === serial)
  if (item) item.vitals = vitals
}

// ---------------------------------------------------------------------------
// Admin: professional accounts open only after approval
// ---------------------------------------------------------------------------
export function applyProfessional(db, now, data) {
  const app = { ...data, id: `app-${String(now).slice(-6)}`, at: iso(now), status: 'pending' }
  db.applications.push(app)
  for (const a of db.admins) notify(db, now, userKey('admin', a.id), { icon: 'request', title: T(`New application: ${data.name.en}`, `নতুন আবেদন: ${data.name.bn}`), body: null, link: '/admin' })
  return app
}

export function decideApplication(db, now, id, ok) {
  const app = db.applications.find((x) => x.id === id)
  if (!app || app.status !== 'pending') return null
  app.status = ok ? 'approved' : 'rejected'
  app.decidedAt = iso(now)
  if (ok) app.accountId = registerProfessional(db, now, app).id
  return app
}

export function setTestPrice(db, facilityId, testKey, { price, off }) {
  const f = getFacility(db, facilityId)
  if (!f) return
  if (price == null) {
    delete f.tests[testKey]
    if (f.offerPct) delete f.offerPct[testKey]
    return
  }
  f.tests[testKey] = price
  f.offerPct = { ...f.offerPct, [testKey]: off || 0 }
}

// ---------------------------------------------------------------------------
// Admin: health notices
// ---------------------------------------------------------------------------
export function addNotice(db, now, { title, body, image, audience, facilityId, date }) {
  db.notices.unshift({ id: rid('nt'), at: iso(now), title: T(title.trim(), title.trim()), body: T(body.trim(), body.trim()), image, audience, facilityId: facilityId || null, date: date || null })
}

export function removeNotice(db, id) {
  db.notices = db.notices.filter((x) => x.id !== id)
}
