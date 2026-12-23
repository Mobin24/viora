// Viora's "AI" for the demo: a deterministic engine over the structured record.
// It summarises, answers questions (English or Bangla) and checks a draft
// prescription. Every statement carries the record ids it came from, so the UI
// can show sources. Nothing leaves the browser.

import { DRUGS, BRAND_ALIASES, LAB_TESTS, TIMINGS } from '../data/catalog.js'
import { getDoctor, getFacility, getPatient, recordsOf } from './selectors.js'
import { addDays, daysBetween, isoDate } from './utils.js'

// ---------------------------------------------------------------------------
// Drugs
// ---------------------------------------------------------------------------
export function drugInfo(name) {
  if (!name) return null
  const key = String(name).trim().toLowerCase()
  const generic = BRAND_ALIASES[key]
  const target = (generic || key).toLowerCase()
  return (
    DRUGS.find((d) => d.name.toLowerCase() === target) ||
    DRUGS.find((d) => target.startsWith(d.name.toLowerCase())) ||
    null
  )
}

export function hasClass(name, cls) {
  return !!drugInfo(name)?.cls.includes(cls)
}

const CLASS_LABEL = {
  penicillin: { en: 'a penicillin', bn: 'পেনিসিলিন গ্রুপের' },
  cephalosporin: { en: 'a cephalosporin', bn: 'সেফালোস্পোরিন গ্রুপের' },
  nsaid: { en: 'an NSAID painkiller', bn: 'এনএসএআইডি ব্যথানাশক' },
  sulfa: { en: 'a sulfa drug', bn: 'সালফা গ্রুপের' },
  macrolide: { en: 'a macrolide antibiotic', bn: 'ম্যাক্রোলাইড অ্যান্টিবায়োটিক' },
  arb: { en: 'an ARB', bn: 'এআরবি' },
  acei: { en: 'an ACE inhibitor', bn: 'এসিই ইনহিবিটর' },
  statin: { en: 'a statin', bn: 'স্ট্যাটিন' },
  ppi: { en: 'a PPI', bn: 'পিপিআই' },
  ccb: { en: 'a calcium-channel blocker', bn: 'ক্যালসিয়াম চ্যানেল ব্লকার' },
}

// ---------------------------------------------------------------------------
// Snapshot: everything derived from one patient's record
// ---------------------------------------------------------------------------
const KEY_PARAMS = ['ldl', 'tc', 'hdl', 'tg', 'hba1c', 'fbs', 'rbs', 'creatinine', 'egfr', 'k', 'na', 'tsh', 'vitd', 'hb', 'plt', 'wbc', 'alt']

export function paramDef(key) {
  for (const [test, def] of Object.entries(LAB_TESTS)) {
    const p = def.params?.find((x) => x.key === key)
    if (p) return { ...p, test }
  }
  return null
}

export function flagOf(key, value) {
  const p = paramDef(key)
  if (!p || p.qual) return ''
  if (p.hi !== undefined && value > p.hi) return 'H'
  if (p.lo !== undefined && value < p.lo) return 'L'
  return ''
}

export function snapshot(db, patientId, now) {
  const patient = getPatient(db, patientId)
  if (!patient) return null
  const today = isoDate(now)
  const records = recordsOf(db, patientId)
  const asc = [...records].reverse()

  const medEvents = []
  for (const r of asc) {
    for (const m of r.meds || []) {
      medEvents.push({ ...m, date: r.date, recordId: r.id, recordType: r.type, doctorId: r.doctorId, ext: r.ext, dx: r.dx, end: addDays(r.date, m.days || 0) })
    }
  }

  // Chronic regimen = ongoing medicines from the most recent record that has any.
  const chronicSrc = records.find((r) => (r.meds || []).some((m) => m.ongoing))
  const chronic = chronicSrc ? chronicSrc.meds.filter((m) => m.ongoing) : []
  const acute = medEvents.filter((m) => !m.ongoing && m.date <= today && m.end >= today)
  const currentMeds = [
    ...chronic.map((m) => {
      const first = medEvents.find((e) => e.drug === m.drug && e.ongoing)
      return { ...m, since: first?.date || chronicSrc.date, recordId: chronicSrc.id, refillOn: addDays(chronicSrc.date, m.days || 30), chronic: true }
    }),
    ...acute.map((m) => ({ ...m, since: m.date, refillOn: m.end, chronic: false })),
  ]

  const labs = {}
  for (const r of asc) {
    if (r.type !== 'lab') continue
    for (const panel of r.panels) {
      for (const [key, value] of Object.entries(panel.results)) {
        ;(labs[key] ||= []).push({ date: r.date, value, recordId: r.id, facilityId: r.facilityId, flag: typeof value === 'number' ? flagOf(key, value) : '' })
      }
    }
  }

  const bp = []
  const weight = []
  for (const r of asc) {
    if (r.vitals?.bp) {
      const [sys, dia] = r.vitals.bp.split('/').map(Number)
      bp.push({ date: r.date, sys, dia, recordId: r.id })
    }
    if (r.vitals?.weight) weight.push({ date: r.date, value: r.vitals.weight, recordId: r.id })
  }

  const vaccines = records.filter((r) => r.type === 'vaccine')
  const prescriptions = records.filter((r) => r.type === 'prescription' || (r.type === 'scan' && r.docType === 'prescription'))
  const lastRx = prescriptions[0] || null
  const followUps = records.filter((r) => r.followUp && r.followUp >= today).sort((a, b) => a.followUp.localeCompare(b.followUp))
  const nextVisit = followUps[0] ? { date: followUps[0].followUp, doctorId: followUps[0].doctorId, recordId: followUps[0].id } : null

  // Allergy conflicts: an allergen given after the allergy was known.
  const conflicts = []
  for (const a of patient.allergies) {
    for (const m of medEvents) {
      if (m.date > a.since && hasClass(m.drug, a.cls)) conflicts.push({ allergy: a, med: m })
    }
  }

  // Tests a doctor asked for that were never done afterwards.
  const pendingTests = []
  for (const rx of prescriptions.slice(0, 3)) {
    for (const test of rx.tests || []) {
      const done = records.some((r) => r.date >= rx.date && ((r.type === 'lab' && r.panels.some((p) => p.test === test)) || (r.type === 'imaging' && r.test === test)))
      if (!done && !pendingTests.some((p) => p.test === test)) pendingTests.push({ test, since: rx.date, recordId: rx.id })
    }
  }

  const due = []
  for (const v of vaccines) {
    if (!v.nextDue) continue
    const newer = vaccines.some((x) => x.date > v.date && x.vaccine?.en === v.vaccine?.en)
    const days = daysBetween(today, v.nextDue)
    if (!newer && days < 45) due.push({ kind: 'vaccine', title: v.vaccine, date: v.nextDue, overdue: days < 0, recordId: v.id })
  }
  const lastA1c = labs.hba1c?.at(-1)
  const sugarIssue = patient.conditions.some((c) => /diabet/i.test(c.name.en))
  if (sugarIssue && lastA1c && daysBetween(lastA1c.date, today) > 180) due.push({ kind: 'test', test: 'hba1c', date: addDays(lastA1c.date, 180), overdue: true, recordId: lastA1c.recordId })
  for (const p of pendingTests) if (!due.some((d) => d.test === p.test)) due.push({ kind: 'test', test: p.test, date: p.since, overdue: daysBetween(p.since, today) > 30, advised: true, recordId: p.recordId })
  const lastTsh = labs.tsh?.at(-1)
  if (patient.conditions.some((c) => /thyroid/i.test(c.name.en)) && lastTsh && daysBetween(lastTsh.date, today) > 180 && !due.some((d) => d.test === 'tsh')) {
    due.push({ kind: 'test', test: 'tsh', date: addDays(lastTsh.date, 180), overdue: true, recordId: lastTsh.recordId })
  }

  const doctorsSeen = new Map()
  for (const r of asc) {
    if (r.doctorId) doctorsSeen.set(r.doctorId, { doctorId: r.doctorId, last: r.date, count: (doctorsSeen.get(r.doctorId)?.count || 0) + 1 })
  }
  const dengue = labs.ns1?.filter((x) => x.value === 'Positive') || []

  return {
    patient, today, records, asc, medEvents, currentMeds, chronicSrc, labs, bp, weight, vaccines, prescriptions,
    lastRx, nextVisit, conflicts, due, doctorsSeen: [...doctorsSeen.values()].sort((a, b) => b.last.localeCompare(a.last)), dengue,
  }
}

function latest(snap, key) {
  return snap.labs[key]?.at(-1) || null
}

function medLine(m, i) {
  const timing = TIMINGS[m.timing]
  return `${m.drug}${m.strength ? ` ${m.strength}` : ''} · ${i.digits(m.dose)}${timing ? ` · ${i.t(timing)}` : ''}`
}

const testName = (key, i) => i.t(LAB_TESTS[key]?.name ?? { en: key, bn: key })

// ---------------------------------------------------------------------------
// Patient-facing summary
// ---------------------------------------------------------------------------
export function patientSummary(snap, i) {
  const { L, t, date, n } = i
  const out = []
  const p = snap.patient
  if (!snap.records.length) {
    return [{ id: 'empty', tone: 'ink', title: L('No records yet', 'এখনো কোনো রেকর্ড নেই'), text: L('Add your old prescriptions and reports. Scan the paper and Viora reads it for you.', 'পুরনো প্রেসক্রিপশন ও রিপোর্ট যোগ করুন। কাগজ স্ক্যান করলে ভায়োরা পড়ে নেবে।'), sources: [] }]
  }

  for (const a of p.allergies) {
    const conflict = snap.conflicts.filter((c) => c.allergy.id === a.id)
    const firstConflict = conflict[0]
    let text = t(a.reaction)
    if (firstConflict) {
      const who = firstConflict.med.ext ? t(firstConflict.med.ext.name) : L('a doctor', 'একজন ডাক্তার')
      text += L(
        `. In ${date(firstConflict.med.date, 'month')}, ${who} prescribed ${firstConflict.med.drug} without knowing this. That is the mistake Viora prevents.`,
        `। ${date(firstConflict.med.date, 'month')}-এ ${who} এটা না জেনে ${firstConflict.med.drug} দিয়েছিলেন। ভায়োরা ঠিক এই ভুলটাই ঠেকায়।`,
      )
    }
    out.push({ id: `al-${a.id}`, tone: 'alert', title: L(`Allergic to ${a.substance.en}`, `${a.substance.bn}-এ অ্যালার্জি`), text, sources: [...a.sources, ...conflict.map((c) => c.med.recordId)].filter((v, idx, arr) => arr.indexOf(v) === idx) })
  }

  const meds = (cls) => snap.currentMeds.filter((m) => cls.some((c) => hasClass(m.drug, c)))
  const medNames = (list) => list.map((m) => `${m.drug} ${m.strength}`.trim()).join(L(' and ', ' ও '))

  for (const c of p.conditions.filter((x) => x.status === 'active')) {
    const name = c.name.en.toLowerCase()
    if (name.includes('blood pressure')) {
      const list = meds(['antihypertensive'])
      const lastBp = snap.bp.at(-1)
      out.push({
        id: `c-${c.id}`, tone: 'azure', title: L(`High blood pressure since ${date(c.since, 'month')}`, `${date(c.since, 'month')} থেকে উচ্চ রক্তচাপ`),
        text: [list.length ? L(`Taking ${medNames(list)}.`, `${medNames(list)} চলছে।`) : '', lastBp ? L(`Last clinic reading ${n(lastBp.sys)}/${n(lastBp.dia)} on ${date(lastBp.date)}.`, `সর্বশেষ চেম্বারে মাপা ${n(lastBp.sys)}/${n(lastBp.dia)} (${date(lastBp.date)})।`) : ''].filter(Boolean).join(' '),
        sources: [...c.sources, lastBp?.recordId].filter(Boolean),
      })
    } else if (name.includes('cholesterol')) {
      const ldl = snap.labs.ldl || []
      const last = ldl.at(-1)
      const best = ldl.filter((x) => x.date >= c.since).reduce((acc, x) => (!acc || x.value < acc.value ? x : acc), null)
      const list = meds(['statin'])
      let text = last ? L(`LDL ${n(last.value)} mg/dL on ${date(last.date)}${last.flag ? ', above the target of 100' : ''}.`, `এলডিএল ${n(last.value)} mg/dL (${date(last.date)})${last.flag ? ', লক্ষ্যমাত্রা ১০০-এর বেশি' : ''}।`) : ''
      if (best && last && best.recordId !== last.recordId && last.value > best.value + 8) {
        text += ' ' + L(`It had come down to ${n(best.value)} in ${date(best.date, 'month')} but has risen again on the same ${list[0] ? `${list[0].drug} ${list[0].strength}` : 'dose'}.`, `${date(best.date, 'month')}-এ ${n(best.value)}-এ নেমেছিল, কিন্তু একই ${list[0] ? `${list[0].drug} ${list[0].strength}` : 'ডোজে'} আবার বেড়েছে।`)
      }
      out.push({ id: `c-${c.id}`, tone: last?.flag ? 'honey' : 'mint', title: last?.flag ? L('Cholesterol above target', 'কোলেস্টেরল লক্ষ্যের বেশি') : L('Cholesterol on target', 'কোলেস্টেরল লক্ষ্যে'), text, sources: [last?.recordId, best?.recordId, ...c.sources].filter(Boolean) })
    } else if (name.includes('diabet')) {
      const a1c = snap.labs.hba1c || []
      const first = a1c[0]
      const last = a1c.at(-1)
      const pre = name.includes('prediabet')
      const list = meds(['antidiabetic'])
      let text = ''
      if (first && last && first.recordId !== last.recordId) text = L(`HbA1c went from ${n(first.value)}% (${date(first.date, 'month')}) to ${n(last.value)}% (${date(last.date, 'month')}).`, `HbA1c ${n(first.value)}% (${date(first.date, 'month')}) থেকে ${n(last.value)}% (${date(last.date, 'month')})।`)
      else if (last) text = L(`HbA1c ${n(last.value)}% on ${date(last.date)}.`, `HbA1c ${n(last.value)}% (${date(last.date)})।`)
      if (pre) text += ' ' + L('Prediabetes range, not diabetes yet. Diet and walking can keep it there.', 'প্রি-ডায়াবেটিস পর্যায়, এখনো ডায়াবেটিস নয়। খাবার ও হাঁটা এটাকে এখানেই আটকে রাখতে পারে।')
      else if (list.length) text += ' ' + L(`On ${medNames(list)}.`, `${medNames(list)} চলছে।`)
      out.push({ id: `c-${c.id}`, tone: 'honey', title: pre ? L('Blood sugar: prediabetes range', 'রক্তে শর্করা: প্রি-ডায়াবেটিস') : t(c.name), text, sources: [first?.recordId, last?.recordId, ...c.sources].filter(Boolean) })
    } else if (name.includes('vitamin d')) {
      const last = latest(snap, 'vitd')
      const course = snap.medEvents.filter((m) => m.drug === 'Cholecalciferol').at(-1)
      const recheck = snap.due.find((d) => d.test === 'vitd')
      out.push({
        id: `c-${c.id}`, tone: 'iris', title: L('Vitamin D low', 'ভিটামিন ডি কম'),
        text: [last ? L(`${n(last.value)} ng/mL in ${date(last.date, 'month')}.`, `${date(last.date, 'month')}-এ ${n(last.value)} ng/mL।`) : '', course ? L(`An ${n(Math.round(course.days / 7))}-week supplement course was given.`, `${n(Math.round(course.days / 7))} সপ্তাহের সাপ্লিমেন্ট দেওয়া হয়েছিল।`) : '', recheck ? L('A recheck was advised but has not been done yet.', 'আবার পরীক্ষার পরামর্শ ছিল, এখনো করা হয়নি।') : ''].filter(Boolean).join(' '),
        sources: [last?.recordId, course?.recordId].filter(Boolean),
      })
    } else if (name.includes('thyroid')) {
      const last = latest(snap, 'tsh')
      const list = meds(['thyroid'])
      out.push({ id: `c-${c.id}`, tone: 'iris', title: t(c.name), text: [list.length ? L(`On ${medNames(list)}.`, `${medNames(list)} চলছে।`) : '', last ? L(`Last TSH ${n(last.value)} mIU/L on ${date(last.date)}.`, `সর্বশেষ টিএসএইচ ${n(last.value)} mIU/L (${date(last.date)})।`) : ''].join(' '), sources: [last?.recordId, ...c.sources].filter(Boolean) })
    } else if (name.includes('anaemia')) {
      const hb = snap.labs.hb || []
      const first = hb[0]
      const last = hb.at(-1)
      out.push({ id: `c-${c.id}`, tone: 'coral', title: t(c.name), text: first && last ? L(`Haemoglobin improved from ${n(first.value)} to ${n(last.value)} g/dL on iron tablets.`, `আয়রন ট্যাবলেটে হিমোগ্লোবিন ${n(first.value)} থেকে ${n(last.value)} g/dL হয়েছে।`) : '', sources: [first?.recordId, last?.recordId].filter(Boolean) })
    } else if (name.includes('kidney')) {
      const last = latest(snap, 'egfr')
      out.push({ id: `c-${c.id}`, tone: 'alert', title: t(c.name), text: [last ? L(`eGFR ${n(last.value)} on ${date(last.date)}.`, `eGFR ${n(last.value)} (${date(last.date)})।`) : '', L('Avoid painkillers like ibuprofen and diclofenac.', 'আইবুপ্রোফেন, ডাইক্লোফেনাকের মতো ব্যথানাশক এড়িয়ে চলুন।')].join(' '), sources: [last?.recordId, ...c.sources].filter(Boolean) })
    } else {
      const list = snap.currentMeds.filter((m) => c.sources.includes(m.recordId))
      out.push({ id: `c-${c.id}`, tone: 'ink', title: t(c.name), text: [L(`Since ${date(c.since, 'month')}.`, `${date(c.since, 'month')} থেকে।`), list.length ? L(`On ${medNames(list)}.`, `${medNames(list)} চলছে।`) : ''].join(' '), sources: c.sources })
    }
  }

  const ecg = snap.records.find((r) => r.type === 'imaging' && r.test === 'ecg')
  if (ecg && daysBetween(ecg.date, snap.today) < 365) {
    out.push({ id: 'ecg', tone: 'mint', title: L('Heart tracing normal', 'ইসিজি স্বাভাবিক'), text: L(`ECG on ${date(ecg.date)}: ${ecg.impression.en.toLowerCase()}.`, `${date(ecg.date)}-এর ইসিজি: ${ecg.impression.bn}।`), sources: [ecg.id] })
  }

  const past = p.conditions.filter((c) => c.status === 'past')
  if (past.length) {
    const lowPlt = snap.labs.plt?.filter((x) => x.flag === 'L').sort((a, b) => a.value - b.value)[0]
    out.push({
      id: 'past', tone: 'ink', title: L('Past illnesses and surgery', 'আগের অসুখ ও অপারেশন'),
      text: past.map((c) => t(c.name)).join(L('; ', '; ')) + (lowPlt && snap.dengue.length ? L(`. During dengue, platelets fell to ${n(lowPlt.value)} and recovered.`, `। ডেঙ্গুর সময় প্লাটিলেট ${n(lowPlt.value)}-এ নেমে আবার স্বাভাবিক হয়েছিল।`) : ''),
      sources: [...past.flatMap((c) => c.sources), lowPlt?.recordId].filter(Boolean),
    })
  }

  const dueBits = []
  if (snap.nextVisit) {
    const d = getDoctorName(snap, snap.nextVisit.doctorId, i)
    dueBits.push(L(`Next visit ${date(snap.nextVisit.date)}${d ? ` with ${d}` : ''}`, `পরের ভিজিট ${date(snap.nextVisit.date)}${d ? `, ${d}` : ''}`))
  }
  for (const d of snap.due) dueBits.push(d.kind === 'vaccine' ? L(`${t(d.title)} ${d.overdue ? 'overdue' : 'due'} (${date(d.date, 'short')})`, `${t(d.title)} ${d.overdue ? 'সময় পেরিয়েছে' : 'বাকি'} (${date(d.date, 'short')})`) : L(`${testName(d.test, i)} due`, `${testName(d.test, i)} করার সময় হয়েছে`))
  if (dueBits.length) out.push({ id: 'due', tone: 'brand', title: L('Coming up', 'সামনে যা আছে'), text: dueBits.join(L('. ', '। ')) + L('.', '।'), sources: [snap.nextVisit?.recordId, ...snap.due.map((d) => d.recordId)].filter(Boolean) })

  return out
}

function getDoctorName(snap, doctorId, i) {
  return doctorId ? i.t(snap._db ? getDoctor(snap._db, doctorId)?.name : null) || null : null
}

// The snapshot keeps a reference to db for name lookups in text.
export function snapshotWithDb(db, patientId, now) {
  const s = snapshot(db, patientId, now)
  if (s) s._db = db
  return s
}

// ---------------------------------------------------------------------------
// Doctor-facing clinical summary
// ---------------------------------------------------------------------------
export function clinicalSummary(snap, i, doctorId) {
  const { L, t, date, n } = i
  const p = snap.patient
  const db = snap._db
  const alerts = []
  for (const a of p.allergies) {
    alerts.push({ text: L(`${a.substance.en} allergy: ${a.reaction.en}`, `${a.substance.bn} অ্যালার্জি: ${a.reaction.bn}`), sources: a.sources })
  }
  for (const c of snap.conflicts) {
    alerts.push({ text: L(`${c.med.drug} was given on ${date(c.med.date)} despite the allergy, and caused a reaction.`, `অ্যালার্জি থাকা সত্ত্বেও ${date(c.med.date)}-এ ${c.med.drug} দেওয়া হয়েছিল এবং প্রতিক্রিয়া হয়েছিল।`), sources: [c.med.recordId] })
  }
  if (p.conditions.some((c) => /kidney/i.test(c.name.en))) {
    const e = latest(snap, 'egfr')
    alerts.push({ text: L(`Reduced kidney function${e ? ` (eGFR ${n(e.value)})` : ''}: avoid NSAIDs; review renally cleared drugs.`, `কিডনির কার্যক্ষমতা কম${e ? ` (eGFR ${n(e.value)})` : ''}: এনএসএআইডি নয়; কিডনি-নির্ভর ওষুধের ডোজ দেখুন।`), sources: e ? [e.recordId] : [] })
  }
  if (snap.dengue.length) {
    alerts.push({ text: L(`Previous dengue (${date(snap.dengue.at(-1).date, 'month')}): a second infection carries a higher risk of severe dengue.`, `আগে ডেঙ্গু হয়েছে (${date(snap.dengue.at(-1).date, 'month')}): দ্বিতীয়বার হলে গুরুতর হওয়ার ঝুঁকি বেশি।`), sources: [snap.dengue.at(-1).recordId] })
  }

  const problems = p.conditions.map((c) => ({ text: `${t(c.name)} · ${c.status === 'active' ? L(`since ${date(c.since, 'month')}`, `${date(c.since, 'month')} থেকে`) : L('past', 'অতীত')}`, active: c.status === 'active', sources: c.sources }))

  const meds = snap.currentMeds.map((m) => ({ text: medLine(m, i), since: m.since, sources: [m.recordId], chronic: m.chronic }))

  const results = []
  for (const key of KEY_PARAMS) {
    const series = snap.labs[key]
    if (!series?.length) continue
    const last = series.at(-1)
    if (daysBetween(last.date, snap.today) > 900) continue
    const def = paramDef(key)
    const prev = series.at(-2)
    results.push({ key, name: def.name, value: last.value, unit: def.unit, flag: last.flag, date: last.date, prev: prev?.value, sources: [last.recordId] })
  }
  const bpLast = snap.bp.at(-1)

  // What happened since this doctor last saw the patient
  const mine = doctorId ? snap.records.filter((r) => r.doctorId === doctorId) : []
  const lastMine = mine[0]
  const since = lastMine ? snap.records.filter((r) => r.date >= lastMine.date && r.id !== lastMine.id && r.doctorId !== doctorId && r.addedAt > lastMine.addedAt) : []

  const hints = doctorHints(snap, i)
  return { alerts, problems, meds, results, bpLast, lastMine, since, hints, db }
}

export function doctorHints(snap, i) {
  const { L, n, date } = i
  const out = []
  const ldl = latest(snap, 'ldl')
  const statin = snap.currentMeds.find((m) => hasClass(m.drug, 'statin'))
  if (ldl?.flag && statin) {
    const next = statin.strength === '10 mg' ? '20 mg' : statin.strength === '20 mg' ? '40 mg' : null
    out.push({
      id: 'statin', tone: 'honey',
      text: L(`LDL ${n(ldl.value)} mg/dL on ${statin.drug} ${statin.strength} (target under 100).${next ? ` Consider ${next}.` : ''}`, `${statin.drug} ${statin.strength}-এ এলডিএল ${n(ldl.value)} mg/dL (লক্ষ্য ১০০-এর কম)।${next ? ` ${next} বিবেচনা করুন।` : ''}`),
      apply: next ? { drug: statin.drug, strength: next } : null, sources: [ldl.recordId],
    })
  }
  const a1cDue = snap.due.find((d) => d.test === 'hba1c')
  if (a1cDue) {
    const last = latest(snap, 'hba1c')
    out.push({ id: 'hba1c', tone: 'azure', text: L(`HbA1c last checked ${date(last.date, 'month')} (${n(last.value)}%). Due now.`, `HbA1c সর্বশেষ ${date(last.date, 'month')}-এ (${n(last.value)}%)। এখন করার সময়।`), test: 'hba1c', sources: [last.recordId] })
  }
  for (const d of snap.due.filter((x) => x.kind === 'test' && x.advised && x.test !== 'hba1c')) {
    out.push({ id: `t-${d.test}`, tone: 'iris', text: L(`${LAB_TESTS[d.test].name.en} was advised on ${date(d.date)} but not done.`, `${date(d.date)}-এ ${LAB_TESTS[d.test].name.bn} করার পরামর্শ ছিল, করা হয়নি।`), test: d.test, sources: [d.recordId] })
  }
  for (const d of snap.due.filter((x) => x.kind === 'vaccine')) {
    out.push({ id: `v-${d.recordId}`, tone: 'mint', text: L(`${d.title.en} ${d.overdue ? 'overdue since' : 'due on'} ${date(d.date)}.`, `${d.title.bn} ${d.overdue ? `${date(d.date)} থেকে বাকি` : `${date(d.date)}-এ`}।`), sources: [d.recordId] })
  }
  return out
}

// ---------------------------------------------------------------------------
// Prescription safety check
// ---------------------------------------------------------------------------
export function checkMeds(snap, draft, i) {
  const { L, t, date, n } = i
  const p = snap.patient
  const first = t(p.name).split(' ')[0]
  const alerts = []
  const has = (cls) => draft.some((m) => hasClass(m.drug, cls)) || snap.currentMeds.some((m) => hasClass(m.drug, cls))
  const cond = (re) => p.conditions.some((c) => c.status === 'active' && re.test(c.name.en))
  const egfr = latest(snap, 'egfr')
  const k = latest(snap, 'k')
  const recentDengue = snap.dengue.find((d) => daysBetween(d.date, snap.today) <= 21)

  draft.forEach((m, idx) => {
    const info = drugInfo(m.drug)
    if (!info) return
    for (const a of p.allergies) {
      if (info.cls.includes(a.cls)) {
        alerts.push({
          id: `allergy-${idx}`, level: 'block', index: idx, drug: m.drug,
          title: L(`${m.drug} is ${t(CLASS_LABEL[a.cls] || { en: a.cls, bn: a.cls })}. ${first} is allergic.`, `${m.drug} ${t(CLASS_LABEL[a.cls] || { en: a.cls, bn: a.cls })} ওষুধ। ${first}-এর অ্যালার্জি আছে।`),
          detail: t(a.reaction), sources: a.sources,
          alternatives: a.cls === 'penicillin' ? [{ drug: 'Azithromycin', strength: '500 mg', dose: '1+0+0', timing: 'after-meal', days: 3, why: L('Macrolide: safe with a penicillin allergy', 'ম্যাক্রোলাইড: পেনিসিলিন অ্যালার্জিতে নিরাপদ') }]
            : a.cls === 'nsaid' ? [{ drug: 'Paracetamol', strength: '500 mg', dose: '1+1+1', timing: 'after-meal', days: 5, why: L('Not an NSAID', 'এনএসএআইডি নয়') }] : [],
        })
      }
      if (a.cls === 'penicillin' && info.cls.includes('cephalosporin')) {
        alerts.push({ id: `cross-${idx}`, level: 'warn', index: idx, drug: m.drug, title: L(`${m.drug}: small cross-reaction risk with penicillin allergy`, `${m.drug}: পেনিসিলিন অ্যালার্জিতে সামান্য ক্রস-রিঅ্যাকশনের ঝুঁকি`), detail: L(`${first} had hives and lip swelling with a penicillin. Use only if needed, and watch closely.`, `${first}-এর পেনিসিলিনে চুলকানি ও ঠোঁট ফোলা হয়েছিল। প্রয়োজন হলেই দিন এবং খেয়াল রাখুন।`), sources: a.sources })
      }
    }
    if (info.cls.includes('nsaid') && !p.allergies.some((a) => a.cls === 'nsaid')) {
      if (recentDengue) alerts.push({ id: `dengue-${idx}`, level: 'block', index: idx, drug: m.drug, title: L(`${m.drug} must be avoided: dengue positive on ${date(recentDengue.date)}`, `${m.drug} দেওয়া যাবে না: ${date(recentDengue.date)}-এ ডেঙ্গু পজিটিভ`), detail: L('NSAIDs raise the risk of bleeding in dengue. Use paracetamol.', 'ডেঙ্গুতে এনএসএআইডি রক্তপাতের ঝুঁকি বাড়ায়। প্যারাসিটামল দিন।'), sources: [recentDengue.recordId] })
      if (cond(/kidney/i)) alerts.push({ id: `ckd-${idx}`, level: 'block', index: idx, drug: m.drug, title: L(`${m.drug} with kidney disease${egfr ? ` (eGFR ${n(egfr.value)})` : ''}`, `কিডনি রোগে ${m.drug}${egfr ? ` (eGFR ${n(egfr.value)})` : ''}`), detail: L('NSAIDs can worsen kidney function, especially with an ARB or ACE inhibitor.', 'এনএসএআইডি কিডনির ক্ষতি বাড়াতে পারে, বিশেষ করে এআরবি বা এসিই ইনহিবিটরের সাথে।'), sources: egfr ? [egfr.recordId] : [] })
      else if (has('arb') || has('acei') || cond(/blood pressure/i)) alerts.push({ id: `nsaid-bp-${idx}`, level: 'warn', index: idx, drug: m.drug, title: L(`${m.drug} can raise blood pressure`, `${m.drug} রক্তচাপ বাড়াতে পারে`), detail: L('Patient has high blood pressure and takes an ARB; NSAIDs blunt its effect and strain the kidneys. Prefer paracetamol for a short course.', 'রোগীর উচ্চ রক্তচাপ আছে এবং এআরবি খাচ্ছেন; এনএসএআইডি এর কাজ কমায় ও কিডনিতে চাপ দেয়। অল্প দিনের জন্য প্যারাসিটামল ভালো।'), sources: snap.chronicSrc ? [snap.chronicSrc.id] : [] })
    }
    if (info.cls.includes('antibiotic') && draft.findIndex((o) => hasClass(o.drug, 'antibiotic')) === idx) {
      const since = addDays(snap.today, -90)
      const recent = snap.medEvents.filter((e) => e.date >= since && hasClass(e.drug, 'antibiotic'))
      const courses = [...new Map(recent.map((e) => [e.recordId, e])).values()]
      if (courses.length >= 2) {
        alerts.push({
          id: `abx-${idx}`, level: 'warn', index: idx, drug: m.drug,
          title: L(`${courses.length} antibiotic courses in the last 3 months`, `গত ৩ মাসে ${n(courses.length)} বার অ্যান্টিবায়োটিক খেয়েছেন`),
          detail: `${courses.map((e) => `${e.drug} (${date(e.date, 'short')})`).join(', ')}. ${L('Repeated courses raise the risk of resistance. Is one needed now?', 'বারবার খেলে ওষুধ কাজ না করার ঝুঁকি বাড়ে। এখন কি সত্যিই দরকার?')}`,
          sources: courses.map((e) => e.recordId),
        })
      }
    }
    if (m.drug === 'Clarithromycin' && has('statin')) alerts.push({ id: `clari-${idx}`, level: 'warn', index: idx, drug: m.drug, title: L('Clarithromycin with a statin', 'স্ট্যাটিনের সাথে ক্ল্যারিথ্রোমাইসিন'), detail: L('Raises statin levels and the risk of muscle damage. Use azithromycin, or pause the statin during the course.', 'স্ট্যাটিনের মাত্রা ও মাংসপেশির ক্ষতির ঝুঁকি বাড়ায়। অ্যাজিথ্রোমাইসিন দিন, বা কোর্সের সময় স্ট্যাটিন বন্ধ রাখুন।'), sources: [] })
    if (info.cls.includes('steroid') && cond(/diabet/i)) alerts.push({ id: `steroid-${idx}`, level: 'warn', index: idx, drug: m.drug, title: L(`${m.drug} raises blood sugar`, `${m.drug} রক্তে শর্করা বাড়ায়`), detail: L('Patient is in the prediabetes/diabetes range. Keep the course short and check sugar.', 'রোগী প্রি-ডায়াবেটিস/ডায়াবেটিস পর্যায়ে। কোর্স ছোট রাখুন, সুগার দেখুন।'), sources: latest(snap, 'hba1c') ? [latest(snap, 'hba1c').recordId] : [] })
    if (info.cls.includes('decongestant') && cond(/blood pressure/i)) alerts.push({ id: `decong-${idx}`, level: 'warn', index: idx, drug: m.drug, title: L(`${m.drug} raises blood pressure`, `${m.drug} রক্তচাপ বাড়ায়`), detail: L('Avoid decongestants in uncontrolled hypertension.', 'অনিয়ন্ত্রিত উচ্চ রক্তচাপে ডিকনজেস্ট্যান্ট এড়িয়ে চলুন।'), sources: [] })
    if (m.drug === 'Metformin' && egfr && egfr.value < 45) alerts.push({ id: `metf-${idx}`, level: egfr.value < 30 ? 'block' : 'warn', index: idx, drug: m.drug, title: L(`Metformin with eGFR ${n(egfr.value)}`, `eGFR ${n(egfr.value)}-এ মেটফরমিন`), detail: egfr.value < 30 ? L('Contraindicated below eGFR 30.', 'eGFR ৩০-এর নিচে নিষিদ্ধ।') : L('Use a reduced dose (max 1,000 mg a day) and monitor.', 'কম ডোজ দিন (দিনে সর্বোচ্চ ১,০০০ মিগ্রা) এবং পর্যবেক্ষণ করুন।'), sources: [egfr.recordId] })
    if (info.cls.includes('k-sparing') && (has('arb') || has('acei')) && k && k.value >= 4.8) alerts.push({ id: `k-${idx}`, level: 'warn', index: idx, drug: m.drug, title: L(`${m.drug} with an ARB: potassium ${n(k.value)}`, `এআরবির সাথে ${m.drug}: পটাশিয়াম ${n(k.value)}`), detail: L('Risk of high potassium. Recheck electrolytes in a week.', 'পটাশিয়াম বেড়ে যাওয়ার ঝুঁকি। এক সপ্তাহে ইলেক্ট্রোলাইট দেখুন।'), sources: [k.recordId] })
    if (m.drug === 'Warfarin' && (has('nsaid') || has('antiplatelet'))) alerts.push({ id: `warf-${idx}`, level: 'block', index: idx, drug: m.drug, title: L('Warfarin with an NSAID or antiplatelet', 'এনএসএআইডি/অ্যান্টিপ্লেটলেটের সাথে ওয়ারফারিন'), detail: L('High bleeding risk.', 'রক্তপাতের উচ্চ ঝুঁকি।'), sources: [] })

    // Duplicates: same class twice in the draft, or a second drug of a class already taken.
    const groups = ['arb', 'acei', 'ccb', 'statin', 'ppi', 'nsaid', 'sulfonylurea', 'biguanide', 'beta-blocker', 'antihistamine']
    for (const g of groups) {
      if (!info.cls.includes(g)) continue
      const dupDraft = draft.findIndex((o, j) => j < idx && hasClass(o.drug, g) && o.drug !== m.drug)
      const dupCurrent = snap.currentMeds.find((o) => hasClass(o.drug, g) && o.drug !== m.drug && !draft.some((d) => d.drug === o.drug))
      if (dupDraft >= 0) alerts.push({ id: `dup-${idx}-${g}`, level: 'warn', index: idx, drug: m.drug, title: L(`Two ${t(CLASS_LABEL[g] || { en: g, bn: g }).replace(/^an? /, '')}s: ${draft[dupDraft].drug} and ${m.drug}`, `একই গ্রুপের দুটি ওষুধ: ${draft[dupDraft].drug} ও ${m.drug}`), detail: L('Usually one is enough.', 'সাধারণত একটিই যথেষ্ট।'), sources: [] })
      else if (dupCurrent) alerts.push({ id: `dupc-${idx}-${g}`, level: 'warn', index: idx, drug: m.drug, title: L(`Already taking ${dupCurrent.drug} (same group as ${m.drug})`, `ইতিমধ্যে ${dupCurrent.drug} চলছে (${m.drug}-এর একই গ্রুপ)`), detail: L('Replace it rather than adding a second one.', 'দ্বিতীয়টি যোগ না করে বদলে দিন।'), sources: [dupCurrent.recordId] })
    }
  })
  const rank = { block: 0, warn: 1, info: 2 }
  return alerts.sort((a, b) => rank[a.level] - rank[b.level])
}

// ---------------------------------------------------------------------------
// Questions and answers
// ---------------------------------------------------------------------------
const TOPICS = [
  { key: 'ldl', re: /cholesterol|lipid|ldl|কোলেস্টেরল|লিপিড|চর্বি/i, params: ['ldl', 'tc', 'hdl', 'tg'], test: 'lipid' },
  { key: 'hba1c', re: /sugar|hba1c|a1c|diabet|glucose|সুগার|ডায়াবেটিস|ডায়াবেটিস|শর্করা/i, params: ['hba1c'], test: 'hba1c' },
  { key: 'tsh', re: /thyroid|tsh|থাইরয়েড/i, params: ['tsh'], test: 'tsh' },
  { key: 'vitd', re: /vitamin ?d|ভিটামিন ?ডি/i, params: ['vitd'], test: 'vitd' },
  { key: 'egfr', re: /kidney|creatinine|egfr|কিডনি|ক্রিয়েটিনিন/i, params: ['creatinine', 'egfr'], test: 'creatinine' },
  { key: 'hb', re: /h(a)?emoglobin|\bhb\b|anaemia|anemia|রক্তস্বল্পতা|হিমোগ্লোবিন/i, params: ['hb'], test: 'cbc' },
  { key: 'plt', re: /platelet|প্লাটিলেট|প্লেটলেট/i, params: ['plt'], test: 'cbc' },
]

function findDrugMention(q) {
  const lower = q.toLowerCase()
  for (const d of DRUGS) if (lower.includes(d.name.toLowerCase())) return d.name
  for (const [brand, generic] of Object.entries(BRAND_ALIASES)) if (new RegExp(`\\b${brand}\\b`, 'i').test(lower)) return { brand, generic }
  return null
}

export const SUGGESTED_QUESTIONS = [
  { en: 'Which medicines am I taking now?', bn: 'এখন কোন কোন ওষুধ খাচ্ছি?' },
  { en: 'What am I allergic to?', bn: 'আমার কোন ওষুধে অ্যালার্জি?' },
  { en: 'How has my cholesterol changed?', bn: 'আমার কোলেস্টেরল কেমন বদলেছে?' },
  { en: 'Which antibiotics have I taken?', bn: 'কোন কোন অ্যান্টিবায়োটিক খেয়েছি?' },
  { en: 'When did I take Napa?', bn: 'নাপা কবে খেয়েছিলাম?' },
  { en: 'When is my next check-up?', bn: 'পরের চেকআপ কবে?' },
]

export function answer(snap, question, i) {
  const { L, t, date, n } = i
  const q = question.trim()
  const lower = q.toLowerCase()
  const name = t(snap.patient.name).split(' ')[0]
  const res = (text, extra = {}) => ({ text, bullets: [], sources: [], ...extra })

  if (!snap.records.length) return res(L('There are no records yet, so I have nothing to go on. Add an old prescription or report first.', 'এখনো কোনো রেকর্ড নেই, তাই উত্তর দিতে পারছি না। আগে একটি পুরনো প্রেসক্রিপশন বা রিপোর্ট যোগ করুন।'))

  // Allergy
  if (/allerg|react|অ্যালার্জি|এলার্জি|এলার্জী/i.test(lower)) {
    const list = snap.patient.allergies
    if (!list.length) return res(L(`No allergies are recorded for ${name}.`, `${name}-এর কোনো অ্যালার্জি রেকর্ডে নেই।`))
    return res(L(`${name} is allergic to:`, `${name}-এর অ্যালার্জি:`), {
      bullets: list.map((a) => `${t(a.substance)}: ${t(a.reaction)}`),
      sources: list.flatMap((a) => a.sources),
      note: L('Never take Amoxicillin, Co-amoxiclav or Flucloxacillin. Show this to every doctor.', 'অ্যামোক্সিসিলিন, কো-অ্যামোক্সিক্লাভ বা ফ্লুক্লক্সাসিলিন কখনো নয়। প্রত্যেক ডাক্তারকে দেখান।'),
    })
  }

  // A specific medicine (generic or Bangladeshi brand)
  const mention = findDrugMention(q)
  if (mention && !/antibiotic|অ্যান্টিবায়োটিক|এন্টিবায়োটিক/i.test(lower)) {
    const generic = typeof mention === 'string' ? mention : mention.generic
    const brand = typeof mention === 'string' ? null : mention.brand
    const uses = snap.medEvents.filter((m) => m.drug === generic)
    const label = brand ? `${brand[0].toUpperCase()}${brand.slice(1)} (${generic})` : generic
    const allergy = snap.patient.allergies.find((a) => hasClass(generic, a.cls))
    if (!uses.length) {
      return res(L(`I don’t see ${label} in ${name}’s records.`, `${name}-এর রেকর্ডে ${label} পাইনি।`), {
        note: allergy ? L(`Careful: ${generic} is ${t(CLASS_LABEL[allergy.cls])}, and ${name} is allergic to it.`, `সাবধান: ${generic} ${t(CLASS_LABEL[allergy.cls])} ওষুধ, এতে ${name}-এর অ্যালার্জি আছে।`) : null,
        tone: allergy ? 'alert' : null,
      })
    }
    return res(L(`${label} appears ${uses.length === 1 ? 'once' : `${uses.length} times`} in the record:`, `রেকর্ডে ${label} ${n(uses.length)} বার আছে:`), {
      bullets: uses.slice().reverse().map((m) => `${date(m.date)} · ${m.strength ? `${m.strength} · ` : ''}${i.digits(m.dose)}${m.days ? ` · ${L(`${m.days} days`, `${n(m.days)} দিন`)}` : ''}${m.dx ? ` (${t(m.dx)})` : ''}`),
      sources: uses.map((m) => m.recordId),
      note: allergy ? L(`${generic} is ${t(CLASS_LABEL[allergy.cls])}, and ${name} is allergic to it.`, `${generic} ${t(CLASS_LABEL[allergy.cls])} ওষুধ, এতে ${name}-এর অ্যালার্জি আছে।`) : null,
      tone: allergy ? 'alert' : null,
    })
  }

  // Antibiotics history
  if (/antibiotic|অ্যান্টিবায়োটিক|এন্টিবায়োটিক/i.test(lower)) {
    const list = snap.medEvents.filter((m) => hasClass(m.drug, 'antibiotic'))
    if (!list.length) return res(L('No antibiotics in the record.', 'রেকর্ডে কোনো অ্যান্টিবায়োটিক নেই।'))
    return res(L(`${list.length} antibiotic courses on record:`, `রেকর্ডে ${n(list.length)}টি অ্যান্টিবায়োটিক কোর্স:`), {
      bullets: list.slice().reverse().map((m) => `${date(m.date)} · ${m.drug} ${m.strength}${m.days ? ` × ${L(`${m.days} days`, `${n(m.days)} দিন`)}` : ''}${m.dx ? `: ${t(m.dx)}` : ''}${snap.patient.allergies.some((a) => hasClass(m.drug, a.cls)) ? L('  ⚠ allergy', '  ⚠ অ্যালার্জি') : ''}`),
      sources: list.map((m) => m.recordId),
    })
  }

  // Current medicines
  if (/medicine|medication|taking|drug|tablet|pill|ওষুধ|ঔষধ|খাচ্ছি|খাই|চলছে/i.test(lower)) {
    if (!snap.currentMeds.length) return res(L('No medicines are running right now.', 'এখন কোনো ওষুধ চলছে না।'))
    return res(L(`${name} takes ${snap.currentMeds.length} medicine${snap.currentMeds.length > 1 ? 's' : ''} now:`, `${name} এখন ${n(snap.currentMeds.length)}টি ওষুধ খাচ্ছেন:`), {
      bullets: snap.currentMeds.map((m) => `${medLine(m, i)}${m.chronic ? L(` · since ${date(m.since, 'month')}`, ` · ${date(m.since, 'month')} থেকে`) : ''}`),
      sources: [...new Set(snap.currentMeds.map((m) => m.recordId))],
      note: snap.chronicSrc ? L(`From the prescription of ${date(snap.chronicSrc.date)}.`, `${date(snap.chronicSrc.date)}-এর প্রেসক্রিপশন অনুযায়ী।`) : null,
    })
  }

  // Blood pressure
  if (/blood pressure|\bbp\b|pressure|প্রেশার|রক্তচাপ|প্রেসার/i.test(lower)) {
    const series = snap.bp
    if (!series.length) return res(L('No blood pressure readings in the record.', 'রেকর্ডে রক্তচাপের রিডিং নেই।'))
    const last = series.at(-1)
    return res(L(`Last clinic reading: ${n(last.sys)}/${n(last.dia)} on ${date(last.date)}. ${series.length} readings since ${date(series[0].date, 'month')}:`, `সর্বশেষ চেম্বারে: ${n(last.sys)}/${n(last.dia)} (${date(last.date)})। ${date(series[0].date, 'month')} থেকে ${n(series.length)}টি রিডিং:`), {
      chart: { kind: 'bp', series }, sources: [last.recordId],
    })
  }

  // Lab topics: latest value and trend
  for (const topic of TOPICS) {
    if (!topic.re.test(lower)) continue
    const key = topic.params[0]
    const series = snap.labs[key]
    if (!series?.length) return res(L(`No ${LAB_TESTS[topic.test].name.en} results in the record.`, `রেকর্ডে ${LAB_TESTS[topic.test].name.bn}-এর ফল নেই।`))
    const def = paramDef(key)
    const last = series.at(-1)
    const others = topic.params.slice(1).map((k) => snap.labs[k]?.filter((x) => x.recordId === last.recordId).at(-1) && { k, v: snap.labs[k].filter((x) => x.recordId === last.recordId).at(-1) }).filter(Boolean)
    const fac = getFacility(snap._db, last.facilityId)
    return res(
      L(`Latest ${def.name}: ${n(last.value)} ${def.unit} on ${date(last.date)}${fac ? ` (${fac.name.en})` : ''}${last.flag === 'H' ? ', above the normal range' : last.flag === 'L' ? ', below the normal range' : ', in the normal range'}.`, `সর্বশেষ ${def.name}: ${n(last.value)} ${def.unit} (${date(last.date)}${fac ? `, ${fac.name.bn}` : ''})${last.flag === 'H' ? ', স্বাভাবিকের চেয়ে বেশি' : last.flag === 'L' ? ', স্বাভাবিকের চেয়ে কম' : ', স্বাভাবিক সীমায়'}।`),
      {
        bullets: others.map(({ k, v }) => `${paramDef(k).name}: ${n(v.value)} ${paramDef(k).unit}${v.flag ? ` (${v.flag})` : ''}`),
        chart: series.length > 1 ? { kind: 'lab', key, series, unit: def.unit, name: def.name, ref: def } : null,
        sources: [last.recordId],
      },
    )
  }

  // ECG / heart
  if (/ecg|heart|হার্ট|ইসিজি|হৃদ/i.test(lower)) {
    const ecgs = snap.records.filter((r) => r.type === 'imaging' && r.test === 'ecg')
    if (!ecgs.length) return res(L('No ECG in the record.', 'রেকর্ডে কোনো ইসিজি নেই।'))
    return res(L(`${ecgs.length} ECGs on record. Latest on ${date(ecgs[0].date)}: ${ecgs[0].impression.en}.`, `রেকর্ডে ${n(ecgs.length)}টি ইসিজি। সর্বশেষ ${date(ecgs[0].date)}: ${ecgs[0].impression.bn}।`), {
      bullets: ecgs.map((e) => `${date(e.date)}: ${t(e.impression)}`), sources: ecgs.map((e) => e.id),
    })
  }

  // Next visit / due
  if (/next|appointment|follow|due|check-?up|পরের|কবে|চেকআপ|সিরিয়াল/i.test(lower)) {
    const bits = []
    const sources = []
    if (snap.nextVisit) {
      bits.push(L(`Next visit: ${date(snap.nextVisit.date, 'weekday')} ${date(snap.nextVisit.date).slice(-4)} with ${t(getDoctor(snap._db, snap.nextVisit.doctorId)?.name)}`, `পরের ভিজিট: ${date(snap.nextVisit.date, 'full')}, ${t(getDoctor(snap._db, snap.nextVisit.doctorId)?.name)}`))
      sources.push(snap.nextVisit.recordId)
    }
    for (const d of snap.due) {
      bits.push(d.kind === 'vaccine' ? `${t(d.title)}: ${d.overdue ? L('overdue since', 'বাকি, তারিখ ছিল') : L('due', 'তারিখ')} ${date(d.date)}` : `${testName(d.test, i)}: ${d.advised ? L(`advised on ${date(d.date)}, not done yet`, `${date(d.date)}-এ পরামর্শ, এখনো করা হয়নি`) : L('due now', 'এখন করার সময়')}`)
      sources.push(d.recordId)
    }
    if (!bits.length) return res(L('Nothing is due right now.', 'এখন কিছু বাকি নেই।'))
    return res(L('Coming up:', 'সামনে যা আছে:'), { bullets: bits, sources })
  }

  // Surgery
  if (/surgery|operation|অপারেশন|সার্জারি/i.test(lower)) {
    const list = snap.records.filter((r) => r.docType === 'discharge' || /surgery|cholecystectomy/i.test(r.dx?.en || ''))
    if (!list.length) return res(L('No surgery in the record.', 'রেকর্ডে কোনো অপারেশন নেই।'))
    return res(L('Surgery on record:', 'রেকর্ডে অপারেশন:'), { bullets: list.map((r) => `${date(r.date)}: ${t(r.dx || r.title)}`), sources: list.map((r) => r.id) })
  }

  // Vaccines
  if (/vaccin|টিকা|ভ্যাকসিন/i.test(lower)) {
    const list = snap.vaccines
    if (!list.length) return res(L('No vaccines recorded.', 'রেকর্ডে কোনো টিকা নেই।'))
    return res(L(`${list.length} vaccines on record:`, `রেকর্ডে ${n(list.length)}টি টিকা:`), { bullets: list.map((v) => `${date(v.date)}: ${t(v.vaccine)} · ${t(v.dose)}`), sources: list.map((v) => v.id) })
  }

  // Doctors
  if (/doctor|who (saw|treated)|ডাক্তার|চিকিৎসক/i.test(lower)) {
    const list = snap.doctorsSeen
    return res(L(`${name} has seen ${list.length} doctors on Viora:`, `${name} ভায়োরায় ${n(list.length)} জন ডাক্তার দেখিয়েছেন:`), {
      bullets: list.map((d) => { const doc = getDoctor(snap._db, d.doctorId); return `${t(doc.name)} (${t(doc.title)}) · ${L('last', 'সর্বশেষ')} ${date(d.last)} · ${L(`${d.count} records`, `${n(d.count)}টি রেকর্ড`)}` }),
      sources: [],
    })
  }

  // Dengue
  if (/dengue|ডেঙ্গু/i.test(lower)) {
    if (!snap.dengue.length) return res(L('No dengue in the record.', 'রেকর্ডে ডেঙ্গু নেই।'))
    const plt = snap.labs.plt?.filter((x) => x.date >= snap.dengue[0].date && daysBetween(snap.dengue[0].date, x.date) < 15) || []
    return res(L(`Dengue (NS1 positive) on ${date(snap.dengue[0].date)}. Platelets:`, `${date(snap.dengue[0].date)}-এ ডেঙ্গু (NS1 পজিটিভ)। প্লাটিলেট:`), {
      bullets: plt.map((x) => `${date(x.date)}: ${n(x.value)} ×10⁹/L${x.flag ? ` (${x.flag})` : ''}`), sources: [snap.dengue[0].recordId, ...plt.map((x) => x.recordId)],
      chart: plt.length > 1 ? { kind: 'lab', key: 'plt', series: plt, unit: '×10⁹/L', name: 'Platelet count', ref: paramDef('plt') } : null,
    })
  }

  // Summary
  if (/summary|overall|সারাংশ|সব মিলিয়ে|অবস্থা/i.test(lower)) {
    const items = patientSummary(snap, i)
    return res(L(`Here is ${name}’s health in short:`, `সংক্ষেপে ${name}-এর স্বাস্থ্য:`), { bullets: items.map((x) => `${x.title}: ${x.text}`), sources: items.flatMap((x) => x.sources).slice(0, 6) })
  }

  // Fallback: search titles and diagnoses
  const words = lower.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3)
  const hits = snap.records.filter((r) => words.some((w) => `${t(r.title || '')} ${r.dx ? t(r.dx) : ''} ${r.title?.en || ''} ${r.dx?.en || ''}`.toLowerCase().includes(w)))
  if (hits.length) {
    return res(L(`I found ${hits.length} record${hits.length > 1 ? 's' : ''} that mention it:`, `এ বিষয়ে ${n(hits.length)}টি রেকর্ড পেয়েছি:`), { bullets: hits.slice(0, 6).map((r) => `${date(r.date)}: ${t(r.title || r.dx)}`), sources: hits.slice(0, 6).map((r) => r.id) })
  }
  return res(L('I couldn’t find that in the record. Try asking about medicines, allergies, a test (sugar, cholesterol, thyroid), blood pressure, vaccines or the next visit.', 'রেকর্ডে এটা পাইনি। ওষুধ, অ্যালার্জি, কোনো টেস্ট (সুগার, কোলেস্টেরল, থাইরয়েড), রক্তচাপ, টিকা বা পরের ভিজিট নিয়ে জিজ্ঞেস করুন।'))
}
