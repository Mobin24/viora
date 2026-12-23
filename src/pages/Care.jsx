import { useState } from 'react'
import { useParams, useSearchParams, Link } from 'react-router'
import { CircleCheck, Droplet, FileText, Pencil, Phone, Printer, QrCode, Search, ShieldX, Siren, TriangleAlert } from 'lucide-react'
import Gate from '../components/Gate.jsx'
import { MistakeInbox, ReferralList } from '../components/care.jsx'
import { MedTable, RecordBody, RecordHeader } from '../components/records.jsx'
import { Avatar, Badge, Button, EmptyState, Field, InfoNote, PageHeader, Tabs } from '../components/ui.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useData } from '../lib/store.jsx'
import { useLang } from '../lib/i18n.jsx'
import { useToast } from '../lib/toast.jsx'
import { useDocumentTitle, useNow } from '../lib/hooks.js'
import { findRxByCode, getDoctor, getFacility, getPatient, getRecord, prescriptionsBy, rxCode } from '../lib/selectors.js'
import { dispense, openEmergency } from '../lib/actions.js'
import { snapshotWithDb } from '../lib/ai.js'
import { patientAge } from '../lib/format.js'
import { HOUR, maskName, normalizePid } from '../lib/utils.js'

// ---------------------------------------------------------------------------
// Doctor: /prescriptions. Own prescriptions stay readable and correctable
// without a code; the rest of the patient's history does not.
// ---------------------------------------------------------------------------
export function PrescriptionsPage() {
  return <Gate role="doctor"><Prescriptions /></Gate>
}

function Prescriptions() {
  const { db } = useData()
  const { user } = useAuth()
  const { L, t, n, date } = useLang()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'list'
  const [q, setQ] = useState('')
  useDocumentTitle(L('My prescriptions', 'আমার প্রেসক্রিপশন'))
  const all = prescriptionsBy(db, user.id)
  const needle = q.trim().toLowerCase()
  const list = all.filter((r) => {
    const p = getPatient(db, r.patientId)
    return !needle || [p.name.en, p.name.bn, p.id, r.dx?.en, r.dx?.bn, rxCode(r), ...r.meds.map((m) => m.drug)].filter(Boolean).join(' ').toLowerCase().includes(needle)
  })
  const referrals = db.referrals.filter((r) => r.fromDoctorId === user.id).sort((a, b) => b.steps[0].at.localeCompare(a.steps[0].at))
  const open = db.corrections.filter((c) => c.to?.kind === 'doctor' && c.to.id === user.id && c.status === 'open').length
  return (
    <div className="mx-auto max-w-[1000px] px-4 pt-6 lg:px-6 lg:pt-8">
      <PageHeader title={L('My prescriptions', 'আমার প্রেসক্রিপশন')} subtitle={L('See or correct what you wrote. No code needed.', 'নিজের লেখা প্রেসক্রিপশন দেখুন বা ঠিক করুন। কোড লাগবে না।')} />
      <Tabs className="mt-4" value={tab} onChange={(v) => setParams({ tab: v }, { replace: true })} items={[
        { value: 'list', label: L('Prescriptions', 'প্রেসক্রিপশন'), count: n(all.length) },
        { value: 'mistakes', label: L('Reported mistakes', 'জানানো ভুল'), count: n(open) },
        { value: 'referrals', label: L('Referrals', 'রেফারেল'), count: n(referrals.length) },
      ]} />
      <div className="mt-4">
        {tab === 'list' && (
          <>
            <label className="relative block">
              <span className="sr-only">{L('Search', 'খুঁজুন')}</span>
              <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-400" />
              <input className="field pl-12" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L('Patient, illness or medicine', 'রোগী, অসুখ বা ওষুধ')} />
            </label>
            <ul className="card mt-6 divide-y divide-ink-150 px-5">
              {list.map((r) => {
                const p = getPatient(db, r.patientId)
                return (
                  <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4">
                    <Avatar src={p.photo} name={p.name.en} size={42} />
                    <Link to={`/prescriptions/${r.id}`} className="min-w-0 flex-1 basis-52">
                      <span className="block text-[15.5px] font-semibold text-ink-900">{t(p.name)}</span>
                      <span className="block text-[13.5px] text-ink-600">{t(r.dx)}</span>
                      <span className="block text-[13px] text-ink-500">{date(r.date)}{r.editedAt ? ` · ${L('edited', 'সম্পাদিত')}` : ''}</span>
                    </Link>
                    <Button size="sm" variant="secondary" to={`/prescriptions/${r.id}`}>{L('View', 'দেখুন')}</Button>
                    <Button size="sm" icon={Pencil} to={`/chart/${p.id}/prescribe/${r.id}`}>{L('Edit', 'ঠিক করুন')}</Button>
                  </li>
                )
              })}
              {!list.length && <li><EmptyState icon={FileText} title={L('No prescriptions found', 'কোনো প্রেসক্রিপশন নেই')} /></li>}
            </ul>
          </>
        )}
        {tab === 'mistakes' && <MistakeInbox to={{ kind: 'doctor', id: user.id }} editLink={(r) => (r.type === 'prescription' ? `/chart/${r.patientId}/prescribe/${r.id}` : null)} />}
        {tab === 'referrals' && <ReferralList list={referrals} />}
      </div>
    </div>
  )
}

export function PrescriptionPage() {
  return <Gate role="doctor"><OwnPrescription /></Gate>
}

function OwnPrescription() {
  const { id } = useParams()
  const { db } = useData()
  const { user } = useAuth()
  const { L } = useLang()
  useDocumentTitle(L('Prescription', 'প্রেসক্রিপশন'))
  const r = getRecord(db, id)
  if (!r || r.type !== 'prescription' || r.doctorId !== user.id) return <div className="mx-auto max-w-xl px-4 py-16"><div className="card"><EmptyState icon={ShieldX} title={L('Not one of your prescriptions', 'এটি আপনার প্রেসক্রিপশন নয়')} action={<Button to="/prescriptions">{L('My prescriptions', 'আমার প্রেসক্রিপশন')}</Button>} /></div></div>
  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 lg:pt-8">
      <div className="no-print mb-5"><PageHeader back="/prescriptions" title={L('Prescription', 'প্রেসক্রিপশন')} actions={<><Button size="sm" variant="secondary" icon={Printer} onClick={() => window.print()}>{L('Print', 'প্রিন্ট')}</Button><Button size="sm" icon={Pencil} to={`/chart/${r.patientId}/prescribe/${r.id}`}>{L('Edit', 'ঠিক করুন')}</Button></>} /></div>
      <div className="card space-y-5 p-5"><RecordHeader record={r} /><RecordBody record={r} patient={getPatient(db, r.patientId)} /></div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Patient: /referrals
// ---------------------------------------------------------------------------
export function ReferralsPage() {
  return <Gate role="patient"><MyReferrals /></Gate>
}

function MyReferrals() {
  const { db } = useData()
  const { user } = useAuth()
  const { L } = useLang()
  useDocumentTitle(L('Referrals', 'রেফারেল'))
  const ids = user.members.map((m) => m.id)
  return (
    <div className="mx-auto max-w-[1000px] px-4 pt-6 lg:px-6 lg:pt-8">
      <PageHeader back title={L('Referrals', 'রেফারেল')} subtitle={L('Where a doctor has sent you, and what happened next.', 'ডাক্তার কোথায় পাঠিয়েছেন, আর এখন কী অবস্থা।')} />
      <div className="mt-6"><ReferralList list={db.referrals.filter((r) => ids.includes(r.patientId)).reverse()} /></div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Doctor: /emergency-access. A written reason opens four facts, never the
// full history. The family is told and an admin reviews every use.
// ---------------------------------------------------------------------------
export function EmergencyAccessPage() {
  return <Gate role="doctor"><EmergencyAccess /></Gate>
}

function EmergencyAccess() {
  const { db, update } = useData()
  const { user } = useAuth()
  const { L, t, n, digits } = useLang()
  const now = useNow(30000)
  const [params] = useSearchParams()
  const [pid, setPid] = useState(params.get('pid') || '')
  const [reason, setReason] = useState('')
  const [openId, setOpenId] = useState(null)
  useDocumentTitle(L('Emergency access', 'জরুরি অ্যাক্সেস'))
  const p = getPatient(db, normalizePid(pid))
  const used = db.emergencies.find((e) => e.id === openId && now - new Date(e.at).getTime() < HOUR)
  const target = used && getPatient(db, used.patientId)
  const meds = target ? snapshotWithDb(db, target.id, now).currentMeds : []

  if (target) {
    return (
      <div className="mx-auto max-w-lg space-y-5 px-4 pt-6 lg:pt-10">
        <PageHeader back="/doctor" title={L('Emergency information', 'জরুরি তথ্য')} />
        <div className="card p-6">
          <div className="flex items-center gap-4">
            <Avatar src={target.photo} name={target.name.en} size={56} />
            <div className="min-w-0 flex-1"><p className="text-[19px] font-semibold text-ink-900">{t(target.name)}</p><p className="text-[14px]">{L(`${patientAge(target.dob, now)} years`, `${n(patientAge(target.dob, now))} বছর`)}</p></div>
            <p className="text-center text-[22px] font-bold text-alert-700"><Droplet className="mx-auto size-5" />{target.blood || '—'}</p>
          </div>
          <div className="mt-5 rounded-2xl bg-alert-600 px-4 py-3 text-white">
            <p className="flex items-center gap-2 text-[14px] font-semibold"><TriangleAlert className="size-4" />{L('Allergy', 'অ্যালার্জি')}</p>
            <p className="mt-0.5 text-[17px] font-bold">{target.allergies.map((a) => t(a.substance)).join(', ') || L('None known', 'জানা নেই')}</p>
          </div>
          <dl className="mt-5 space-y-4 text-[15px]">
            <div><dt className="font-semibold text-ink-900">{L('Conditions', 'রোগ')}</dt><dd>{target.conditions.filter((c) => c.status === 'active').map((c) => t(c.name)).join(', ') || L('None', 'নেই')}</dd></div>
            <div><dt className="font-semibold text-ink-900">{L('Current medicines', 'এখনকার ওষুধ')}</dt><dd>{meds.map((m) => <span key={m.drug} className="block">{m.drug} {m.strength} · {digits(m.dose)}</span>)}{!meds.length && L('None', 'নেই')}</dd></div>
          </dl>
          {target.emergency && <Button block className="mt-6" icon={Phone} href={`tel:${target.emergency.phone}`}>{t(target.emergency.name)} · {digits(target.emergency.phone)}</Button>}
        </div>
        <InfoNote tone="honey" icon={Siren}>{L('The family was told, and an admin will review this. For the full history, ask for a code.', 'পরিবারকে জানানো হয়েছে, অ্যাডমিন যাচাই করবেন। পুরো ইতিহাসের জন্য কোড চান।')}</InfoNote>
      </div>
    )
  }
  return (
    <div className="mx-auto max-w-lg px-4 pt-6 lg:pt-10">
      <PageHeader back="/open" title={L('Emergency access', 'জরুরি অ্যাক্সেস')} subtitle={L('Only when the patient cannot give a code.', 'শুধু রোগী কোড দিতে না পারলে।')} />
      <div className="card mt-6 space-y-5 p-6">
        <Field label={L('Patient ID', 'রোগীর আইডি')} hint={p ? null : L('Demo: VR-7782-3051', 'ডেমো: VR-7782-3051')}><input className="field font-mono uppercase" value={pid} onChange={(e) => setPid(e.target.value)} placeholder="VR-0000-0000" /></Field>
        <Field label={L('Why is this an emergency?', 'কেন জরুরি?')} hint={L('Recorded under your name. At least 15 letters.', 'আপনার নামে রেকর্ড থাকবে। কমপক্ষে ১৫ অক্ষর।')}><textarea className="field field-area" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
        <p className="text-[14px]">{L('You will see blood group, allergy, conditions and current medicines. Nothing else.', 'দেখবেন রক্তের গ্রুপ, অ্যালার্জি, রোগ ও এখনকার ওষুধ। আর কিছু নয়।')}</p>
        <Button variant="danger" size="lg" block icon={Siren} disabled={!p || reason.trim().length < 15} onClick={() => setOpenId(update((d, at) => openEmergency(d, at, { doctorId: user.id, patientId: p.id, reason: reason.trim() })).id)}>{L('Open emergency information', 'জরুরি তথ্য খুলুন')}</Button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Pharmacy: /verify. Public. Shows medicines only, never the diagnosis.
// ---------------------------------------------------------------------------
export function VerifyPage() {
  const { db, update } = useData()
  const { L, t, date, dateTime } = useLang()
  const { toast } = useToast()
  const [params, setParams] = useSearchParams()
  const code = params.get('code') || ''
  const [text, setText] = useState(code)
  const [shop, setShop] = useState('')
  useDocumentTitle(L('Check a prescription', 'প্রেসক্রিপশন যাচাই'))
  const r = code ? findRxByCode(db, code) : null
  const doctor = r && getDoctor(db, r.doctorId)
  const sample = prescriptionsBy(db, 'DR-10234')[0]
  return (
    <div className="mx-auto max-w-xl px-4 pt-6 lg:pt-10">
      <PageHeader title={L('Check a prescription', 'প্রেসক্রিপশন যাচাই')} subtitle={L('For pharmacies. Scan the QR or type the code under it.', 'ফার্মেসির জন্য। QR স্ক্যান করুন বা নিচের কোড লিখুন।')} />
      <form className="card mt-6 flex flex-wrap items-end gap-4 p-5" onSubmit={(e) => { e.preventDefault(); setParams(text.trim() ? { code: text.trim() } : {}, { replace: true }) }}>
        <Field label={L('Prescription code', 'প্রেসক্রিপশন কোড')} className="min-w-0 flex-1 basis-52"><input className="field font-mono uppercase" value={text} onChange={(e) => setText(e.target.value)} placeholder="RX-XXXXXXX" /></Field>
        <Button type="submit" className="h-12" icon={QrCode} disabled={!text.trim()}>{L('Check', 'যাচাই')}</Button>
        {!code && sample && <p className="w-full text-[13.5px] text-ink-500">{L('Demo code:', 'ডেমো কোড:')} <button type="button" className="font-mono font-semibold text-brand-700 underline" onClick={() => setText(rxCode(sample))}>{rxCode(sample)}</button></p>}
      </form>

      {code && !r && (
        <div role="status" className="mt-6 flex gap-3 rounded-3xl bg-alert-600 p-6 text-white">
          <ShieldX className="size-7 shrink-0" />
          <div><p className="text-[19px] font-bold">{L('Not genuine', 'আসল নয়')}</p><p className="mt-1 text-[14.5px]">{L('No doctor on Viora signed a prescription with this code.', 'এই কোডের কোনো প্রেসক্রিপশন ভায়োরার কোনো ডাক্তার দেননি।')}</p></div>
        </div>
      )}
      {r && (
        <div className="card mt-6 overflow-hidden" role="status">
          <div className={`flex items-center gap-3 px-6 py-4 text-white ${r.dispensed ? 'bg-honey-700' : 'bg-mint-700'}`}>
            {r.dispensed ? <TriangleAlert className="size-7" /> : <CircleCheck className="size-7" />}
            <p className="text-[18px] font-bold">{r.dispensed ? L('Genuine, already dispensed', 'আসল, তবে ওষুধ আগেই দেওয়া হয়েছে') : L('Genuine prescription', 'আসল প্রেসক্রিপশন')}</p>
          </div>
          <div className="space-y-5 p-6">
            <div className="flex items-center gap-4">
              <Avatar src={doctor.photo} name={doctor.name.en} size={48} verified />
              <div className="min-w-0 flex-1 text-[14px]"><p className="text-[16px] font-semibold text-ink-900">{t(doctor.name)}</p><p>BMDC {doctor.bmdc} · {t(getFacility(db, r.facilityId)?.name)}</p></div>
            </div>
            <p className="text-[14.5px]">{L('Patient', 'রোগী')}: <b className="font-semibold text-ink-900">{maskName(getPatient(db, r.patientId).name.en)}</b> · {date(r.date)} {r.editedAt && <Badge tone="azure">{L('Latest corrected version', 'সর্বশেষ সংশোধিত')}</Badge>}</p>
            <MedTable meds={r.meds} />
            {r.dispensed ? (
              <p className="text-[14.5px]">{L('Given by', 'দিয়েছে')} <b className="font-semibold text-ink-900">{r.dispensed.pharmacy}</b>, {dateTime(r.dispensed.at)}</p>
            ) : (
              <div className="flex flex-wrap items-end gap-4">
                <Field label={L('Pharmacy name', 'ফার্মেসির নাম')} className="min-w-0 flex-1 basis-52"><input className="field" value={shop} onChange={(e) => setShop(e.target.value)} /></Field>
                <Button className="h-12" icon={CircleCheck} disabled={shop.trim().length < 3} onClick={() => { update((d, at) => dispense(d, at, r.id, shop.trim())); toast(L('Marked as dispensed', 'ওষুধ দেওয়া হয়েছে বলে চিহ্নিত')) }}>{L('Medicines given', 'ওষুধ দিলাম')}</Button>
              </div>
            )}
          </div>
        </div>
      )}
      <p className="mt-6 text-[13.5px] text-ink-500">{L('The illness and history are not shown here.', 'এখানে রোগের নাম বা ইতিহাস দেখানো হয় না।')}</p>
    </div>
  )
}
