import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { TriangleAlert, ShieldX, Sparkles, Repeat, Send, Eye, Pencil, CircleCheck, Lock, Plus, X } from 'lucide-react'
import Gate from '../components/Gate.jsx'
import { MedList, emptyMed } from '../components/MedEditor.jsx'
import { MedTable } from '../components/records.jsx'
import { Avatar, Badge, Button, Chip, EmptyState, Field, InfoNote, Modal, PageHeader, SectionTitle } from '../components/ui.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useData } from '../lib/store.jsx'
import { useLang } from '../lib/i18n.jsx'
import { useToast } from '../lib/toast.jsx'
import { useDocumentTitle, useNow } from '../lib/hooks.js'
import { getFacility, getPatient, getRecord, liveGrantFor, specialtyLabel } from '../lib/selectors.js'
import { checkMeds, clinicalSummary, snapshotWithDb } from '../lib/ai.js'
import { sendPrescription } from '../lib/actions.js'
import { LAB_TESTS, RX_TEMPLATES } from '../data/catalog.js'
import { patientAge } from '../lib/format.js'
import { addDays, cn, isoDate, uid } from '../lib/utils.js'

export default function PrescribePage() {
  return <Gate role="doctor"><Prescribe /></Gate>
}

const COMMON_TESTS = ['cbc', 'rbs', 'hba1c', 'lipid', 'creatinine', 'electrolytes', 'lft', 'tsh', 'urine', 'ns1', 'ecg', 'xray']

function initialFrom(record, queueItem) {
  if (record) {
    return {
      complaints: record.complaints?.en || '',
      bp: record.vitals?.bp || '', pulse: record.vitals?.pulse || '', temp: record.vitals?.temp || '', weight: record.vitals?.weight || '',
      dx: record.dx?.en || '',
      meds: record.meds.map((m) => ({ ...m, key: uid('m') })),
      tests: record.tests || [],
      advice: (record.advice || []).map((a) => a.en || a).join('\n'),
      followUp: record.followUp || '',
    }
  }
  const v = queueItem?.vitals || {}
  return { complaints: queueItem?.reason?.en || '', bp: v.bp || '', pulse: v.pulse || '', temp: v.temp || '', weight: v.weight || '', dx: '', meds: [emptyMed()], tests: [], advice: '', followUp: '' }
}

function Prescribe() {
  const { pid, rid } = useParams()
  const { db, update } = useData()
  const { user } = useAuth()
  const lang = useLang()
  const { L, t, n, date } = lang
  const { toast, confirm } = useToast()
  const navigate = useNavigate()
  const now = useNow(30000)
  const patient = getPatient(db, pid)
  const grant = patient ? liveGrantFor(db, user.id, pid, now) : null
  const target = rid ? getRecord(db, rid) : null
  // A doctor may correct only a prescription they signed for this patient.
  const editing = target?.type === 'prescription' && target.doctorId === user.id && target.patientId === pid ? target : null
  const queueItem = db.queue[user.id]?.items.find((i) => i.patientId === pid && i.status !== 'done')
  const [f, setF] = useState(() => initialFrom(editing, queueItem))
  const [overrides, setOverrides] = useState({})
  const [preview, setPreview] = useState(false)
  useDocumentTitle(L('Prescription', 'প্রেসক্রিপশন'))
  const set = (patch) => setF((d) => ({ ...d, ...patch }))

  // The safety check always reads the whole record, including hidden entries.
  // Without a live grant (correcting an old prescription) the history itself
  // stays closed: only the warnings are shown.
  const snap = useMemo(() => {
    if (!patient || (!grant && !editing)) return null
    return snapshotWithDb(editing ? { ...db, records: db.records.filter((r) => r.id !== editing.id) } : db, pid, now)
  }, [db, pid, now, patient, grant, editing])
  const draft = f.meds.filter((m) => m.drug.trim())
  const alerts = snap ? checkMeds(snap, draft, lang) : []
  const cs = snap && grant ? clinicalSummary({ ...snap, records: snap.records.filter((r) => !r.hidden) }, lang, user.id) : null
  const flags = {}
  for (const a of alerts) if (!flags[a.drug] || a.level === 'block') flags[a.drug] = a.level
  const blocking = alerts.filter((a) => a.level === 'block' && !overrides[a.id]?.trim())

  if (!patient || (rid ? !editing : !grant)) {
    return <div className="mx-auto max-w-xl px-4 py-16"><div className="card"><EmptyState icon={ShieldX} title={rid ? L('You can edit only your own prescriptions', 'শুধু নিজের প্রেসক্রিপশন ঠিক করা যায়') : L('No access to this record', 'এই রেকর্ডে অ্যাক্সেস নেই')} body={L('You need a live code from the patient to write a prescription.', 'প্রেসক্রিপশন লিখতে রোগীর চালু কোড দরকার।')} action={<Button to={`/open?pid=${pid}`}>{L('Enter code', 'কোড দিন')}</Button>} /></div></div>
  }

  const replaceWith = (alert, alt) => {
    set({ meds: f.meds.map((m) => (m.drug === alert.drug ? { ...m, ...alt, why: undefined, key: uid('m'), ongoing: false } : m)) })
    toast(L(`${alert.drug} replaced with ${alt.drug}`, `${alert.drug}-এর বদলে ${alt.drug}`))
  }
  const continueCurrent = () => {
    const have = new Set(f.meds.map((m) => m.drug))
    const add = snap.currentMeds.filter((m) => m.chronic && !have.has(m.drug)).map((m) => ({ drug: m.drug, strength: m.strength, dose: m.dose, timing: m.timing, days: m.days || 30, ongoing: true, key: uid('m') }))
    const keep = f.meds.filter((m) => m.drug.trim())
    set({ meds: [...keep, ...add].length ? [...keep, ...add] : [emptyMed()] })
    toast(add.length ? L(`${add.length} long-term medicines added`, `${n(add.length)}টি দীর্ঘমেয়াদি ওষুধ যোগ হয়েছে`) : L('Already in the list', 'ইতিমধ্যে তালিকায় আছে'), { tone: add.length ? 'success' : 'info' })
  }
  const applyHint = (h) => {
    if (h.apply) set({ meds: f.meds.map((m) => (m.drug === h.apply.drug ? { ...m, strength: h.apply.strength } : m)) })
    if (h.test && !f.tests.includes(h.test)) set({ tests: [...f.tests, h.test] })
  }
  const toggleTest = (k) => set({ tests: f.tests.includes(k) ? f.tests.filter((x) => x !== k) : [...f.tests, k] })
  const applyTemplate = (tpl) => {
    const keep = f.meds.filter((m) => m.drug.trim() && !tpl.meds.some((x) => x.drug === m.drug))
    set({ dx: f.dx.trim() || tpl.dx, advice: f.advice.trim() || tpl.advice, meds: [...keep, ...tpl.meds.map((m) => ({ ...m, key: uid('m') }))] })
  }
  const hasChronicMissing = grant && snap.currentMeds.some((m) => m.chronic && !f.meds.some((x) => x.drug === m.drug))

  const rx = () => ({
    title: { en: f.dx, bn: f.dx },
    complaints: f.complaints ? { en: f.complaints, bn: f.complaints } : null,
    vitals: f.bp || f.pulse || f.temp || f.weight ? { bp: f.bp || null, pulse: f.pulse ? Number(f.pulse) : null, temp: f.temp ? Number(f.temp) : null, weight: f.weight ? Number(f.weight) : null } : null,
    dx: { en: f.dx, bn: f.dx },
    meds: draft.map((m) => {
      const out = { drug: m.drug, strength: m.strength, dose: m.dose, timing: m.timing, days: Number(m.days) || null }
      if (m.ongoing) out.ongoing = true
      if (m.note) out.note = m.note
      return out
    }),
    tests: f.tests,
    advice: f.advice.split('\n').map((s) => s.trim()).filter(Boolean).map((s) => ({ en: s, bn: s })),
    followUp: f.followUp || null,
    overrides: Object.entries(overrides).filter(([, v]) => v.trim()).map(([id, reason]) => ({ id, reason })),
  })

  const send = async () => {
    if (editing) {
      const ok = await confirm({ title: L('Update this prescription?', 'প্রেসক্রিপশন হালনাগাদ করবেন?'), body: L('The patient is notified. The earlier version stays in the history.', 'রোগীকে জানানো হবে। আগের সংস্করণ ইতিহাসে থাকবে।'), confirmLabel: L('Update', 'হালনাগাদ') })
      if (!ok) return
    }
    const rec = update((d, at) => sendPrescription(d, at, { doctorId: user.id, patientId: pid, rx: rx(), editId: editing?.id || null }))
    setPreview(false)
    toast(editing ? L('Prescription updated', 'প্রেসক্রিপশন হালনাগাদ হয়েছে') : L('Prescription sent', 'প্রেসক্রিপশন পাঠানো হয়েছে'), { body: L(`It’s now in ${patient.name.en.split(' ')[0]}’s records.`, `এটি এখন ${patient.name.bn.split(' ')[0]}-এর রেকর্ডে।`) })
    navigate(grant ? `/chart/${pid}/r/${rec.id}` : `/prescriptions/${rec.id}`, { replace: true })
  }

  const canPreview = f.dx.trim() && draft.length > 0 && blocking.length === 0
  const facility = getFacility(db, user.doctor.facilityId)

  return (
    <div className="mx-auto max-w-[1200px] px-4 pt-6 pb-28 lg:px-6 lg:pt-8">
      <PageHeader
        back={grant ? `/chart/${pid}` : '/prescriptions'}
        eyebrow={editing ? L('Editing prescription', 'প্রেসক্রিপশন সম্পাদনা') : L('New prescription', 'নতুন প্রেসক্রিপশন')}
        title={t(patient.name)}
        subtitle={`${patient.sex === 'M' ? L('Male', 'পুরুষ') : L('Female', 'নারী')}, ${n(patientAge(patient.dob, now))} · ${patient.id}${editing ? ` · ${date(editing.date)}` : ''}`}
      />
      {patient.allergies.length > 0 && (
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-alert-600 px-2.5 py-1 text-[13px] font-bold text-white"><TriangleAlert className="size-4" />{L('ALLERGY', 'অ্যালার্জি')}: {patient.allergies.map((a) => t(a.substance)).join(', ')}</p>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-5">
          <section className="card space-y-4 p-4 sm:p-5">
            <Field label={L('Complaints', 'সমস্যা')}><input className="field" value={f.complaints} onChange={(e) => set({ complaints: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Field label="BP"><input className="field" placeholder="120/80" value={f.bp} onChange={(e) => set({ bp: e.target.value })} /></Field>
              <Field label={L('Pulse', 'পালস')}><input className="field" inputMode="numeric" value={f.pulse} onChange={(e) => set({ pulse: e.target.value })} /></Field>
              <Field label={L('Temp °F', 'তাপ °F')}><input className="field" inputMode="decimal" value={f.temp} onChange={(e) => set({ temp: e.target.value })} /></Field>
              <Field label={L('Weight kg', 'ওজন kg')}><input className="field" inputMode="decimal" value={f.weight} onChange={(e) => set({ weight: e.target.value })} /></Field>
            </div>
            <Field label={L('Diagnosis', 'রোগনির্ণয়')}><input className="field font-semibold" value={f.dx} onChange={(e) => set({ dx: e.target.value })} placeholder={L('e.g. Acute pharyngitis', 'যেমন: অ্যাকিউট ফ্যারিঞ্জাইটিস')} /></Field>
          </section>

          <section className="card p-4 sm:p-5">
            <SectionTitle
              title={<span className="font-serif text-[20px] text-brand-700 italic">℞</span>}
              action={hasChronicMissing && <Button size="sm" variant="soft" icon={Repeat} onClick={continueCurrent}>{L('Continue current medicines', 'চলমান ওষুধ চালু রাখুন')}</Button>}
            />
            <div className="scroll-x -mx-2 mb-3 gap-2.5 px-2 py-2" role="group" aria-label={L('Common illnesses', 'সাধারণ অসুখ')}>
              {RX_TEMPLATES.map((tpl) => <Chip key={tpl.id} onClick={() => applyTemplate(tpl)}>{t(tpl.name)}</Chip>)}
            </div>
            <MedList meds={f.meds} onChange={(meds) => set({ meds })} flags={flags} />

            {alerts.length > 0 && (
              <div className="mt-4 space-y-2.5">
                {alerts.map((a) => (
                  <div key={a.id} className={cn('rounded-2xl border p-3.5', a.level === 'block' ? 'border-alert-300 bg-alert-50' : 'border-honey-300 bg-honey-50')}>
                    <p className={cn('flex items-start gap-2 text-[14px] font-bold', a.level === 'block' ? 'text-alert-800' : 'text-honey-800')}>
                      {a.level === 'block' ? <ShieldX className="mt-0.5 size-[18px] shrink-0" /> : <TriangleAlert className="mt-0.5 size-[18px] shrink-0" />}
                      {a.title}
                    </p>
                    {a.detail && <p className="mt-1 pl-[26px] text-[13px] text-ink-700">{a.detail}</p>}
                    {a.alternatives?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2 pl-[26px]">
                        {a.alternatives.map((alt) => (
                          <Button key={alt.drug} size="sm" variant="primary" onClick={() => replaceWith(a, alt)}>
                            {L(`Use ${alt.drug} ${alt.strength}`, `${alt.drug} ${alt.strength} দিন`)}
                          </Button>
                        ))}
                        {a.alternatives[0]?.why && <span className="self-center text-[12px] text-ink-500">{a.alternatives[0].why}</span>}
                      </div>
                    )}
                    {a.level === 'block' && (
                      <input
                        className="mt-3 ml-[26px] h-11 w-[calc(100%-26px)] rounded-xl border border-alert-300 bg-canvas px-3 text-[14px] text-ink-900"
                        placeholder={L('Or give a reason to override (recorded)', 'অথবা উপেক্ষার কারণ লিখুন (রেকর্ড থাকবে)')}
                        value={overrides[a.id] || ''}
                        onChange={(e) => setOverrides((o) => ({ ...o, [a.id]: e.target.value }))}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card space-y-4 p-4 sm:p-5">
            <div>
              <p className="label mb-2">{L('Tests advised', 'পরীক্ষার পরামর্শ')}</p>
              <div className="flex flex-wrap gap-1.5">
                {COMMON_TESTS.filter((k) => LAB_TESTS[k]).map((k) => (
                  <button key={k} type="button" onClick={() => toggleTest(k)} className={cn('flex items-center gap-1 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold', f.tests.includes(k) ? 'border-transparent text-brand-700 shadow-inset' : 'border-transparent text-ink-700 shadow-card')}>
                    {f.tests.includes(k) ? <X className="size-3" /> : <Plus className="size-3" />}{LAB_TESTS[k].short}
                  </button>
                ))}
              </div>
            </div>
            <Field label={L('Advice (one per line)', 'পরামর্শ (প্রতি লাইনে একটি)')}><textarea rows={3} className="field-area" value={f.advice} onChange={(e) => set({ advice: e.target.value })} placeholder={L('Warm saline gargle 3 times a day\nPlenty of fluids', 'দিনে ৩ বার কুসুম গরম লবণ পানিতে গার্গল\nবেশি পানি পান')} /></Field>
            <Field label={L('Next visit', 'পরের ভিজিট')} optional>
              <div className="flex flex-wrap gap-2">
                {[7, 14, 30, 90].map((d) => {
                  const v = addDays(isoDate(now), d)
                  return <button key={d} type="button" onClick={() => set({ followUp: f.followUp === v ? '' : v })} className={cn('rounded-full border px-3.5 py-1.5 text-[13px] font-semibold', f.followUp === v ? 'border-transparent text-brand-700 shadow-inset' : 'border-transparent text-ink-700 shadow-card')}>{d < 30 ? L(`${d} days`, `${n(d)} দিন`) : L(`${d / 30} month${d > 30 ? 's' : ''}`, `${n(d / 30)} মাস`)}</button>
                })}
                <input type="date" className="field w-auto" value={f.followUp} onChange={(e) => set({ followUp: e.target.value })} />
              </div>
            </Field>
          </section>
        </div>

        <aside className="min-w-0 space-y-4 lg:sticky lg:top-[88px] lg:self-start">
          {!cs && <InfoNote icon={Lock} tone="ink">{L('The patient’s history is closed. You can correct your own prescription; allergy and medicine checks still run.', 'রোগীর ইতিহাস বন্ধ। নিজের প্রেসক্রিপশন ঠিক করতে পারবেন; অ্যালার্জি ও ওষুধের যাচাই চালু আছে।')}</InfoNote>}
          {cs && <section className="card p-4">
            <SectionTitle title={L('From the record', 'রেকর্ড থেকে')} />
            <p className="text-[12px] font-bold tracking-wide text-ink-400 uppercase">{L('Current medicines', 'এখনকার ওষুধ')}</p>
            <ul className="mt-1 mb-3 space-y-1 text-[13px] text-ink-700">{cs.meds.map((m, i) => <li key={i}>• {m.text}</li>)}{!cs.meds.length && <li className="text-ink-400">{L('None', 'নেই')}</li>}</ul>
            <p className="text-[12px] font-bold tracking-wide text-ink-400 uppercase">{L('Problems', 'রোগ')}</p>
            <ul className="mt-1 space-y-1 text-[13px] text-ink-700">{cs.problems.filter((p) => p.active).map((p, i) => <li key={i}>• {p.text}</li>)}</ul>
          </section>}
          {cs?.hints.length > 0 && (
            <section className="card p-4">
              <SectionTitle title={<span className="flex items-center gap-2"><Sparkles className="size-4 text-brand-600" />{L('Suggestions', 'পরামর্শ')}</span>} />
              <ul className="space-y-2">
                {cs.hints.map((h) => {
                  const applied = (h.apply && f.meds.some((m) => m.drug === h.apply.drug && m.strength === h.apply.strength)) || (h.test && f.tests.includes(h.test))
                  const usable = (h.apply && f.meds.some((m) => m.drug === h.apply.drug)) || h.test
                  return (
                    <li key={h.id} className="inset rounded-xl p-3 text-[13px] text-ink-800">
                      {h.text}
                      {usable && (
                        <div className="mt-2">
                          {applied ? <Badge tone="mint" icon={CircleCheck}>{L('Added', 'যোগ হয়েছে')}</Badge> : <Button size="xs" variant="soft" onClick={() => applyHint(h)}>{h.apply ? L(`Change to ${h.apply.strength}`, `${h.apply.strength} করুন`) : L('Add test', 'পরীক্ষা যোগ')}</Button>}
                        </div>
                      )}
                      {h.apply && !f.meds.some((m) => m.drug === h.apply.drug) && <p className="mt-1 text-[12px] text-ink-500">{L('Continue current medicines first.', 'আগে চলমান ওষুধ যোগ করুন।')}</p>}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-[68px] z-30 bg-canvas px-4 py-3 shadow-[0_-6px_18px_var(--neu-dark)] lg:bottom-0">
        <div className="mx-auto flex max-w-[1200px] items-center gap-3 lg:px-3">
          <p className="min-w-0 flex-1 truncate text-[13px] text-ink-500">
            {blocking.length ? <span className="font-semibold text-alert-700">{L(`${blocking.length} safety alert to resolve`, `${n(blocking.length)}টি নিরাপত্তা সতর্কতা সমাধান করুন`)}</span> : !f.dx.trim() ? L('Add a diagnosis', 'রোগনির্ণয় লিখুন') : !draft.length ? L('Add at least one medicine', 'অন্তত একটি ওষুধ দিন') : L(`${draft.length} medicines · ready`, `${n(draft.length)}টি ওষুধ · প্রস্তুত`)}
          </p>
          <Button icon={Eye} disabled={!canPreview} onClick={() => setPreview(true)}>{L('Preview & send', 'দেখে পাঠান')}</Button>
        </div>
      </div>

      <Modal open={preview} onClose={() => setPreview(false)} size="xl" title={L('Check before sending', 'পাঠানোর আগে দেখুন')}
        footer={<><Button variant="secondary" icon={Pencil} onClick={() => setPreview(false)}>{L('Edit', 'সম্পাদনা')}</Button><Button icon={Send} onClick={send}>{editing ? L('Update', 'হালনাগাদ') : L('Sign & send', 'স্বাক্ষর করে পাঠান')}</Button></>}
      >
        <div className="overflow-hidden inset rounded-2xl">
          <div className="flex items-center gap-3 border-b-2 border-brand-600 px-4 py-3">
            <Avatar src={user.doctor.photo} name={user.doctor.name.en} size={42} verified />
            <div className="min-w-0 flex-1">
              <p className="font-bold text-ink-900">{t(user.doctor.name)}</p>
              <p className="text-[12px] text-ink-500">{user.doctor.degrees} · {t(specialtyLabel(user.doctor.specialty))}{facility ? ` · ${t(facility.name)}` : ''}</p>
            </div>
          </div>
          <div className="space-y-3 p-4 text-[14px]">
            <p><span className="text-ink-500">{L('Patient', 'রোগী')}:</span> <b>{t(patient.name)}</b> · {patient.id}</p>
            {f.complaints && <p><span className="text-ink-500">{L('Complaints', 'সমস্যা')}:</span> {f.complaints}</p>}
            <p><span className="text-ink-500">{L('Diagnosis', 'রোগনির্ণয়')}:</span> <b>{f.dx}</b></p>
            <MedTable meds={rx().meds} />
            {f.tests.length > 0 && <p><span className="text-ink-500">{L('Tests', 'পরীক্ষা')}:</span> {f.tests.map((k) => LAB_TESTS[k].short).join(', ')}</p>}
            {f.followUp && <p><span className="text-ink-500">{L('Next visit', 'পরের ভিজিট')}:</span> {date(f.followUp, 'full')}</p>}
            {Object.values(overrides).some((v) => v.trim()) && <p className="rounded-lg bg-honey-50 px-3 py-2 text-[13px] text-honey-800">{L('Override reason recorded', 'উপেক্ষার কারণ রেকর্ড হয়েছে')}: {Object.values(overrides).filter((v) => v.trim()).join('; ')}</p>}
          </div>
        </div>
      </Modal>
    </div>
  )
}
