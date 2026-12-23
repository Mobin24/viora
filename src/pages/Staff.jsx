import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Activity, BadgeCheck, Check, CircleCheck, ClipboardList, KeyRound, PhoneCall, Search, Siren, Smartphone, UserRoundPlus, Users, X } from 'lucide-react'
import Gate from '../components/Gate.jsx'
import { MistakeStatus } from '../components/care.jsx'
import { ActorAvatar, Badge, Button, EmptyState, Field, Modal, PageHeader, Segmented, Tabs } from '../components/ui.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useData } from '../lib/store.jsx'
import { useLang } from '../lib/i18n.jsx'
import { useToast } from '../lib/toast.jsx'
import { useDocumentTitle, useNow } from '../lib/hooks.js'
import { actorInfo, facilityTypeLabel, getDoctor, getPatient, specialtyLabel } from '../lib/selectors.js'
import { addToQueue, callNext, decideApplication, registerPatient, reviewEmergency, saveVitals, sendOtp, sendSms } from '../lib/actions.js'
import { cn, digitsOnly, isoDate, maskName, normalizePid } from '../lib/utils.js'

// ===========================================================================
// Chamber assistant: one doctor's serial, new patients, vitals. No history.
// ===========================================================================
export function AssistantPage() {
  return <Gate role="assistant"><Assistant /></Gate>
}

const findPatient = (db, text) => {
  const digits = digitsOnly(text)
  const pid = normalizePid(text)
  return db.patients.find((p) => p.id === pid) || (digits.length === 11 && db.patients.find((p) => p.phone && digitsOnly(p.phone) === digits)) || null
}

function Assistant() {
  const { db, update } = useData()
  const { user } = useAuth()
  const { L, t, n, time } = useLang()
  const { toast } = useToast()
  const now = useNow(30000)
  const [adding, setAdding] = useState(false)
  const [vitals, setVitals] = useState(null)
  useDocumentTitle(L('Serial', 'সিরিয়াল'))
  const q = db.queue[user.assistant.doctorId]
  const items = q?.date === isoDate(now) ? q.items : []
  const order = { serving: 0, waiting: 1, done: 2 }
  const list = [...items].sort((a, b) => order[a.status] - order[b.status] || a.serial - b.serial)
  const waiting = items.filter((i) => i.status === 'waiting').length
  const serving = items.find((i) => i.status === 'serving')
  const next = () => {
    const it = update((d) => callNext(d, user.assistant.doctorId))
    if (it) toast(L(`Calling ${it.serial}: ${it.name.en}`, `${n(it.serial)} নম্বর: ${it.name.bn}`), { tone: 'info' })
  }
  return (
    <div className="mx-auto max-w-[820px] px-4 pt-6 lg:pt-8">
      <PageHeader eyebrow={t(user.doctor.name)} title={L('Today’s serial', 'আজকের সিরিয়াল')} />
      <div className="card mt-6 flex flex-wrap items-center gap-6 p-6">
        <div className="inset grid size-28 place-items-center !rounded-full"><span className="text-center"><span className="num block text-[34px] leading-none font-bold text-ink-900">{serving ? n(serving.serial) : '–'}</span><span className="text-[13px]">{L('now', 'এখন')}</span></span></div>
        <div className="min-w-0 flex-1 basis-40">
          <p className="text-[18px] font-semibold text-ink-900">{serving ? t(serving.name) : L('Nobody inside', 'ভেতরে কেউ নেই')}</p>
          <p className="text-[14.5px]">{L(`${waiting} waiting`, `${n(waiting)} জন অপেক্ষায়`)}</p>
        </div>
        <Button size="lg" icon={PhoneCall} disabled={!waiting} onClick={next}>{L('Call next', 'পরের জন')}</Button>
      </div>
      <div className="mt-6 flex flex-wrap gap-4">
        <Button variant="secondary" icon={Users} onClick={() => setAdding(true)}>{L('Give a serial', 'সিরিয়াল দিন')}</Button>
        <Button variant="secondary" icon={UserRoundPlus} to="/assistant/register">{L('Register new patient', 'নতুন রোগী নিবন্ধন')}</Button>
      </div>
      <ul className="card mt-6 divide-y divide-ink-150 px-5">
        {list.map((i) => (
          <li key={i.serial} className={cn('flex flex-wrap items-center gap-x-4 gap-y-2 py-4', i.status === 'done' && 'opacity-60')}>
            <span className={cn('num grid size-11 shrink-0 place-items-center rounded-2xl text-[16px] font-bold', i.status === 'serving' ? 'text-brand-700 shadow-inset' : 'text-ink-800 shadow-card')}>{n(i.serial)}</span>
            <div className="min-w-0 flex-1 basis-44">
              <p className="text-[15.5px] font-semibold text-ink-900">{t(i.name)}</p>
              <p className="text-[13.5px]">{i.sex === 'M' ? L('Male', 'পুরুষ') : L('Female', 'নারী')}, {n(i.age)} · {time(i.booked)}</p>
              {i.vitals && <p className="num text-[13.5px] font-semibold text-ink-800">{[i.vitals.bp && `BP ${i.vitals.bp}`, i.vitals.weight && `${i.vitals.weight} kg`, i.vitals.temp && `${i.vitals.temp}°F`].filter(Boolean).join(' · ')}</p>}
            </div>
            {i.status === 'serving' && <Badge tone="brand">{L('Inside', 'ভেতরে')}</Badge>}
            {i.status === 'done' ? <CircleCheck className="size-5 text-mint-600" aria-label={L('Done', 'শেষ')} /> : <Button size="sm" icon={Activity} variant={i.vitals ? 'secondary' : 'primary'} onClick={() => setVitals(i)}>{i.vitals ? L('Change', 'বদলান') : L('BP and weight', 'প্রেশার, ওজন')}</Button>}
          </li>
        ))}
        {!list.length && <li><EmptyState icon={Users} title={L('No serial today', 'আজ কোনো সিরিয়াল নেই')} /></li>}
      </ul>
      {adding && <AddSerial onClose={() => setAdding(false)} />}
      {vitals && <Vitals item={vitals} onClose={() => setVitals(null)} />}
    </div>
  )
}

function AddSerial({ onClose }) {
  const { db, update } = useData()
  const { user } = useAuth()
  const { L, t, n } = useLang()
  const { toast } = useToast()
  const [mode, setMode] = useState('viora')
  const [key, setKey] = useState('')
  const [f, setF] = useState({ name: '', age: '', sex: 'M' })
  const [reason, setReason] = useState('')
  const patient = mode === 'viora' ? findPatient(db, key) : null
  const dup = patient && db.queue[user.assistant.doctorId]?.items.find((i) => i.patientId === patient.id && i.status !== 'done')
  const ok = mode === 'viora' ? patient && !dup : f.name.trim().length > 2 && Number(f.age) > 0
  const save = () => {
    const it = update((d, now) => addToQueue(d, now, { doctorId: user.assistant.doctorId, patient, walkIn: mode === 'viora' ? null : { name: { en: f.name.trim(), bn: f.name.trim() }, age: Number(f.age), sex: f.sex }, reason: reason.trim() }))
    toast(L(`Serial ${it.serial} given`, `${n(it.serial)} নম্বর সিরিয়াল দেওয়া হয়েছে`))
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={L('Give a serial', 'সিরিয়াল দিন')}>
      <div className="space-y-5 px-1 pb-2">
        <Segmented className="w-full" value={mode} onChange={setMode} items={[{ value: 'viora', label: L('Has Health ID', 'হেলথ আইডি আছে') }, { value: 'walkin', label: L('No ID', 'আইডি নেই') }]} />
        {mode === 'viora' ? (
          <Field label={L('Health ID or phone', 'হেলথ আইডি বা ফোন')} hint={!key ? L('Demo: VR-0873-6624', 'ডেমো: VR-0873-6624') : null} error={dup ? L(`Already has serial ${dup.serial}`, `আগেই ${n(dup.serial)} নম্বর সিরিয়াল আছে`) : null}>
            <span className="relative block"><Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-400" /><input className="field pl-12 font-mono" value={key} onChange={(e) => setKey(e.target.value)} /></span>
            {patient && <span className="mt-2 block text-[14.5px] font-semibold text-mint-700">{t(patient.name)}</span>}
          </Field>
        ) : (
          <>
            <Field label={L('Name', 'নাম')}><input className="field" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <div className="grid grid-cols-[1fr_1.4fr] items-end gap-4">
              <Field label={L('Age', 'বয়স')}><input className="field" inputMode="numeric" value={f.age} onChange={(e) => setF({ ...f, age: digitsOnly(e.target.value).slice(0, 3) })} /></Field>
              <Segmented value={f.sex} onChange={(sex) => setF({ ...f, sex })} items={[{ value: 'M', label: L('Male', 'পুরুষ') }, { value: 'F', label: L('Female', 'নারী') }]} />
            </div>
          </>
        )}
        <Field label={L('Problem', 'সমস্যা')} optional><input className="field" value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
        <Button block size="lg" disabled={!ok} onClick={save}>{L('Give serial', 'সিরিয়াল দিন')}</Button>
      </div>
    </Modal>
  )
}

function Vitals({ item, onClose }) {
  const { update } = useData()
  const { user } = useAuth()
  const { L, t } = useLang()
  const { toast } = useToast()
  const [sys0, dia0] = (item.vitals?.bp || '/').split('/')
  const [f, setF] = useState({ sys: sys0, dia: dia0, pulse: item.vitals?.pulse || '', weight: item.vitals?.weight || '', temp: item.vitals?.temp || '' })
  const num = (k, max) => (e) => setF({ ...f, [k]: e.target.value.replace(/[^\d.]/g, '').slice(0, max) })
  const within = (v, lo, hi) => v === '' || (Number(v) >= lo && Number(v) <= hi)
  const bpOk = (!f.sys && !f.dia) || (f.sys && f.dia && within(f.sys, 50, 280) && within(f.dia, 30, 180) && Number(f.sys) > Number(f.dia))
  const ok = bpOk && within(f.pulse, 25, 250) && within(f.weight, 1, 300) && within(f.temp, 85, 112) && Object.values(f).some(Boolean)
  const save = () => {
    update((d) => saveVitals(d, user.assistant.doctorId, item.serial, { bp: f.sys ? `${f.sys}/${f.dia}` : null, pulse: Number(f.pulse) || null, weight: Number(f.weight) || null, temp: Number(f.temp) || null }))
    toast(L('Saved. The doctor can see it.', 'সেভ হয়েছে। ডাক্তার দেখতে পাবেন।'))
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={t(item.name)} subtitle={L('Pressure, weight and temperature', 'প্রেশার, ওজন ও তাপমাত্রা')}>
      <div className="space-y-5 px-1 pb-2">
        <div className="grid grid-cols-2 gap-4">
          <Field label={L('Pressure: upper', 'প্রেশার: ওপরের')}><input autoFocus className="field num text-center" inputMode="numeric" placeholder="120" value={f.sys} onChange={num('sys', 3)} /></Field>
          <Field label={L('Pressure: lower', 'প্রেশার: নিচের')}><input className="field num text-center" inputMode="numeric" placeholder="80" value={f.dia} onChange={num('dia', 3)} /></Field>
          <Field label={L('Weight (kg)', 'ওজন (কেজি)')}><input className="field num text-center" inputMode="decimal" value={f.weight} onChange={num('weight', 5)} /></Field>
          <Field label={L('Temperature (°F)', 'তাপমাত্রা (°F)')}><input className="field num text-center" inputMode="decimal" value={f.temp} onChange={num('temp', 5)} /></Field>
          <Field label={L('Pulse', 'পালস')}><input className="field num text-center" inputMode="numeric" value={f.pulse} onChange={num('pulse', 3)} /></Field>
        </div>
        {!ok && Object.values(f).some(Boolean) && <p className="text-[14px] font-semibold text-alert-700">{L('Please check the numbers.', 'সংখ্যাগুলো আবার দেখুন।')}</p>}
        <Button block size="lg" disabled={!ok} onClick={save}>{L('Save', 'সেভ')}</Button>
      </div>
    </Modal>
  )
}

export function AssistantRegisterPage() {
  return <Gate role="assistant"><AssistantRegister /></Gate>
}

function AssistantRegister() {
  const { db, update } = useData()
  const { user } = useAuth()
  const { L, n } = useLang()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [f, setF] = useState({ name: '', nid: '', dob: '', phone: '', sex: 'M' })
  const [sent, setSent] = useState(null)
  const [otp, setOtp] = useState('')
  const [made, setMade] = useState(null)
  useDocumentTitle(L('New patient', 'নতুন রোগী'))
  const set = (patch) => { setF((x) => ({ ...x, ...patch })); setSent(null); setOtp('') }
  const taken = db.patients.some((p) => p.nid === f.nid || (f.phone.length === 11 && p.phone && digitsOnly(p.phone) === f.phone))
  const ok = f.name.trim().length > 2 && [10, 13, 17].includes(f.nid.length) && f.dob && /^01\d{9}$/.test(f.phone) && !taken
  const create = () => {
    const password = String(100000 + Math.floor(Math.random() * 900000))
    const p = update((d, now) => {
      const x = registerPatient(d, now, { nid: f.nid, phone: f.phone, password, name: { en: f.name.trim(), bn: f.name.trim() }, sex: f.sex, dob: f.dob })
      sendSms(d, now, { phone: f.phone, signup: true, text: { en: `Viora: your Health ID is ${x.id}, password ${password}.`, bn: `ভায়োরা: আপনার হেলথ আইডি ${x.id}, পাসওয়ার্ড ${password}।` } })
      return x
    })
    setMade(p)
  }
  if (made) {
    return (
      <div className="mx-auto max-w-md px-4 pt-12">
        <div className="card p-8 text-center">
          <CircleCheck className="mx-auto size-12 text-mint-600" />
          <h1 className="mt-4 text-[22px]">{L('Health ID ready', 'হেলথ আইডি তৈরি')}</h1>
          <p className="mt-2 font-mono text-[24px] font-bold text-ink-900">{made.id}</p>
          <p className="mt-2 text-[14.5px]">{L('ID and password were sent to the patient by SMS (demo).', 'আইডি ও পাসওয়ার্ড রোগীকে এসএমএসে পাঠানো হয়েছে (ডেমো)।')}</p>
          <Button className="mt-6" block size="lg" onClick={() => { const it = update((d, now) => addToQueue(d, now, { doctorId: user.assistant.doctorId, patient: made })); toast(L(`Serial ${it.serial} given`, `${n(it.serial)} নম্বর সিরিয়াল দেওয়া হয়েছে`)); navigate('/assistant') }}>{L('Give a serial now', 'এখনই সিরিয়াল দিন')}</Button>
        </div>
      </div>
    )
  }
  return (
    <div className="mx-auto max-w-md px-4 pt-6 lg:pt-8">
      <PageHeader back="/assistant" title={L('New patient', 'নতুন রোগী')} subtitle={L('The patient must be with you to read the code.', 'কোড বলতে রোগীকে সামনে থাকতে হবে।')} />
      <div className="card mt-6 space-y-5 p-6">
        <Field label={L('Name', 'নাম')}><input className="field" value={f.name} onChange={(e) => set({ name: e.target.value })} /></Field>
        <Field label={L('NID number', 'এনআইডি নম্বর')} hint={L('10, 13 or 17 digits', '১০, ১৩ বা ১৭ সংখ্যা')}><input className="field font-mono" inputMode="numeric" value={f.nid} onChange={(e) => set({ nid: digitsOnly(e.target.value).slice(0, 17) })} /></Field>
        <Field label={L('Date of birth', 'জন্ম তারিখ')}><input type="date" className="field" value={f.dob} onChange={(e) => set({ dob: e.target.value })} /></Field>
        <Segmented className="w-full" value={f.sex} onChange={(sex) => set({ sex })} items={[{ value: 'M', label: L('Male', 'পুরুষ') }, { value: 'F', label: L('Female', 'নারী') }]} />
        <Field label={L('Mobile number', 'মোবাইল নম্বর')} error={taken ? L('This NID or phone already has a Health ID.', 'এই এনআইডি বা ফোনে আগেই হেলথ আইডি আছে।') : null}><input className="field font-mono" inputMode="tel" placeholder="01XXXXXXXXX" value={f.phone} onChange={(e) => set({ phone: digitsOnly(e.target.value).slice(0, 11) })} /></Field>
        {!sent ? (
          <Button block size="lg" icon={Smartphone} disabled={!ok} onClick={() => setSent(update((d, now) => sendOtp(d, now, f.phone)))}>{L('Send code to patient', 'রোগীকে কোড পাঠান')}</Button>
        ) : (
          <>
            <Field label={L('Code from the patient’s phone', 'রোগীর ফোনের কোড')} error={otp.length === 6 && otp !== sent ? L('Wrong code', 'ভুল কোড') : null}><input autoFocus className="field text-center font-mono text-[22px] tracking-[0.4em]" inputMode="numeric" value={otp} onChange={(e) => setOtp(digitsOnly(e.target.value).slice(0, 6))} /></Field>
            <Button block size="lg" disabled={otp !== sent} onClick={create}>{L('Create Health ID', 'হেলথ আইডি তৈরি')}</Button>
          </>
        )}
      </div>
    </div>
  )
}

// ===========================================================================
// Platform admin: people and access, never medical records
// ===========================================================================
export function AdminPage() {
  return <Gate role="admin"><Approvals /></Gate>
}

function Approvals() {
  const { db, update } = useData()
  const { L, t, rel } = useLang()
  const { toast } = useToast()
  const now = useNow(60000)
  useDocumentTitle(L('Approvals', 'অনুমোদন'))
  const list = [...db.applications].sort((a, b) => (a.status === 'pending' ? 0 : 1) - (b.status === 'pending' ? 0 : 1) || b.at.localeCompare(a.at))
  const decide = (a, ok) => {
    const res = update((d, at) => decideApplication(d, at, a.id, ok))
    toast(ok ? L(`Approved: ${res.accountId}`, `অনুমোদিত: ${res.accountId}`) : L('Rejected', 'বাতিল করা হয়েছে'))
  }
  return (
    <div className="mx-auto max-w-[900px] px-4 pt-6 lg:pt-8">
      <PageHeader title={L('Approvals', 'অনুমোদন')} subtitle={L('Check the registration number before you approve.', 'অনুমোদনের আগে রেজিস্ট্রেশন নম্বর মিলিয়ে নিন।')} />
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        {list.map((a) => (
          <article key={a.id} className="card p-5">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1"><h2 className="text-[17px]">{t(a.name)}</h2><p className="text-[13.5px]">{a.kind === 'doctor' ? `${t(specialtyLabel(a.specialty))} · ${a.degrees}` : t(facilityTypeLabel(a.type))}</p></div>
              {a.status !== 'pending' && <Badge tone={a.status === 'approved' ? 'mint' : 'alert'}>{a.status === 'approved' ? L('Approved', 'অনুমোদিত') : L('Rejected', 'বাতিল')}</Badge>}
            </div>
            <p className="inset mt-4 flex items-center justify-between gap-3 px-4 py-3 text-[14px]"><span>{a.kind === 'doctor' ? 'BMDC' : L('Licence', 'লাইসেন্স')}</span><b className="font-mono text-ink-900">{a.license}</b></p>
            <p className="mt-2 text-[13px] text-ink-500">{a.accountId ? `${L('Login ID', 'লগইন আইডি')}: ${a.accountId}` : rel(a.at, now)}</p>
            {a.status === 'pending' && <div className="mt-4 flex gap-3"><Button icon={BadgeCheck} onClick={() => decide(a, true)}>{L('Approve', 'অনুমোদন')}</Button><Button variant="ghost" icon={X} onClick={() => decide(a, false)}>{L('Reject', 'বাতিল')}</Button></div>}
          </article>
        ))}
      </div>
    </div>
  )
}

export function AdminReviewsPage() {
  return <Gate role="admin"><Reviews /></Gate>
}

function Reviews() {
  const { db, update } = useData()
  const { L, t, n, rel } = useLang()
  const now = useNow(60000)
  const [tab, setTab] = useState('emergency')
  useDocumentTitle(L('Reviews', 'যাচাই'))
  const list = [...db.emergencies].sort((a, b) => (a.review === 'pending' ? 0 : 1) - (b.review === 'pending' ? 0 : 1) || b.at.localeCompare(a.at))
  const fixes = [...db.corrections].sort((a, b) => b.at.localeCompare(a.at))
  return (
    <div className="mx-auto max-w-[900px] px-4 pt-6 lg:pt-8">
      <PageHeader title={L('Reviews', 'যাচাই')} />
      <Tabs className="mt-4" value={tab} onChange={setTab} items={[
        { value: 'emergency', label: L('Emergency access', 'জরুরি অ্যাক্সেস'), icon: Siren, count: n(list.filter((e) => e.review === 'pending').length) },
        { value: 'mistakes', label: L('Mistake reports', 'ভুলের রিপোর্ট'), icon: ClipboardList, count: n(fixes.filter((c) => c.status === 'open').length) },
      ]} />
      <div className="mt-4 grid gap-5">
        {tab === 'emergency' && list.map((e) => (
          <article key={e.id} className="card p-5">
            <div className="flex flex-wrap items-start gap-3">
              <div className="min-w-0 flex-1 basis-56"><h2 className="text-[16px]">{t(getDoctor(db, e.doctorId).name)}</h2><p className="text-[13.5px]">{L('Patient', 'রোগী')}: {maskName(getPatient(db, e.patientId).name.en)} · {rel(e.at, now)}</p></div>
              {e.review !== 'pending' && <Badge tone={e.review === 'ok' ? 'mint' : 'alert'}>{e.review === 'ok' ? L('Justified', 'যৌক্তিক') : L('Flagged', 'সন্দেহজনক')}</Badge>}
            </div>
            <p className="inset mt-4 px-4 py-3 text-[14.5px] text-ink-800">{e.reason}</p>
            {e.review === 'pending' && <div className="mt-4 flex flex-wrap gap-3"><Button icon={Check} onClick={() => update((d, at) => reviewEmergency(d, at, e.id, 'ok'))}>{L('Justified', 'যৌক্তিক')}</Button><Button variant="danger-soft" icon={Siren} onClick={() => update((d, at) => reviewEmergency(d, at, e.id, 'flagged'))}>{L('Flag', 'সন্দেহজনক')}</Button></div>}
          </article>
        ))}
        {tab === 'mistakes' && (
          <ul className="card divide-y divide-ink-150 px-5">
            {fixes.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-3 py-4"><span className="min-w-0 flex-1 basis-52"><span className="block text-[15px] font-semibold text-ink-900">{c.to ? t(actorInfo(db, c.to)?.name) : L('No author', 'লেখক নেই')}</span><span className="block text-[13.5px]">{L('Reported by', 'জানিয়েছেন')} {maskName(getPatient(db, c.patientId).name.en)} · {rel(c.at, now)}</span></span><MistakeStatus status={c.status} /></li>
            ))}
          </ul>
        )}
      </div>
      <p className="mt-6 text-[13.5px] text-ink-500">{L('What the patient wrote stays between them and the author.', 'রোগী কী লিখেছেন তা শুধু রোগী ও লেখক দেখেন।')}</p>
    </div>
  )
}

const VERB = {
  opened: { en: 'opened a record', bn: 'রেকর্ড খুলেছেন' }, prescribed: { en: 'prescribed', bn: 'প্রেসক্রিপশন দিয়েছেন' }, edited: { en: 'edited a prescription', bn: 'প্রেসক্রিপশন বদলেছেন' },
  uploaded: { en: 'sent a report', bn: 'রিপোর্ট পাঠিয়েছে' }, revoked: { en: 'stopped access', bn: 'অ্যাক্সেস বন্ধ করেছেন' }, deleted: { en: 'deleted an own entry', bn: 'নিজের এন্ট্রি মুছেছেন' },
  hidden: { en: 'hid a record', bn: 'রেকর্ড লুকিয়েছেন' }, unhidden: { en: 'unhid a record', bn: 'রেকর্ড আবার দেখিয়েছেন' }, emergency: { en: 'used emergency access', bn: 'জরুরি অ্যাক্সেস নিয়েছেন' },
}

export function AdminLogPage() {
  return <Gate role="admin"><AccessLog /></Gate>
}

function AccessLog() {
  const { db } = useData()
  const { L, t, n, dateTime } = useLang()
  useDocumentTitle(L('Access log', 'অ্যাক্সেস লগ'))
  const log = [...db.accessLog].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 60)
  return (
    <div className="mx-auto max-w-[900px] px-4 pt-6 lg:pt-8">
      <PageHeader title={L('Access log', 'অ্যাক্সেস লগ')} subtitle={L('Who did what, and when. Medical details are never shown to an admin.', 'কে, কখন, কী করেছেন। চিকিৎসার তথ্য অ্যাডমিন দেখেন না।')} />
      <ul className="card mt-6 divide-y divide-ink-150 px-5">
        {log.map((l) => {
          const who = actorInfo(db, l.actor)
          return (
            <li key={l.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3.5">
              <ActorAvatar info={l.actor.kind === 'patient' ? null : who} size={36} />
              <span className="min-w-0 flex-1 basis-56 text-[14.5px]"><b className="font-semibold text-ink-900">{l.actor.kind === 'patient' ? L('Patient', 'রোগী') : t(who?.name)}</b> {t(VERB[l.action] || VERB.opened)}<span className="block text-[13px] text-ink-500">{maskName(getPatient(db, l.patientId)?.name.en)}</span></span>
              {l.action === 'emergency' && <Badge tone="alert">{L('Emergency', 'জরুরি')}</Badge>}
              <span className="text-[13px]">{dateTime(l.at)}</span>
            </li>
          )
        })}
        {!log.length && <li><EmptyState icon={KeyRound} title={L('Nothing yet', 'এখনো কিছু নেই')} /></li>}
      </ul>
      <p className="mt-6 text-[13.5px] text-ink-500">{L(`${db.facilities.length} hospitals and labs, ${db.doctors.length} doctors`, `${n(db.facilities.length)}টি হাসপাতাল ও ল্যাব, ${n(db.doctors.length)} জন ডাক্তার`)}</p>
    </div>
  )
}
