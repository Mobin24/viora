import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Upload, FlaskConical, CircleCheck, ShieldCheck, Search, WandSparkles, Send, Paperclip, UserRound, X } from 'lucide-react'
import Gate from '../components/Gate.jsx'
import { Badge, Button, EmptyState, Field, PageHeader, Tabs } from '../components/ui.jsx'
import { MistakeInbox, ReferralList } from '../components/care.jsx'
import { EcgStrip, LabTable } from '../components/records.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useData } from '../lib/store.jsx'
import { useLang } from '../lib/i18n.jsx'
import { useToast } from '../lib/toast.jsx'
import { useDocumentTitle, useNow } from '../lib/hooks.js'
import { getPatient, testPrice } from '../lib/selectors.js'
import { deliverReport, setTestPrice } from '../lib/actions.js'
import { LAB_TESTS, SAMPLE_RESULTS, flagFor } from '../data/catalog.js'
import { cn, digitsOnly, fileToDataUrl, maskName, normalizePid } from '../lib/utils.js'
import { patientAge } from '../lib/format.js'

export default function LabDeskPage() {
  return <Gate role="facility"><LabDesk /></Gate>
}

function LabDesk() {
  const { db } = useData()
  const { user } = useAuth()
  const { L, t, n, rel, date, time } = useLang()
  const now = useNow(30000)
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'reports'
  useDocumentTitle(L('Reports', 'রিপোর্ট'))
  const rows = db.uploads.filter((u) => u.facilityId === user.id).sort((a, b) => (a.status === 'waiting' ? 0 : 1) - (b.status === 'waiting' ? 0 : 1) || (b.deliveredAt || b.sampleAt).localeCompare(a.deliveredAt || a.sampleAt))
  const referrals = db.referrals.filter((r) => r.toFacilityId === user.id).sort((a, b) => b.steps[0].at.localeCompare(a.steps[0].at))
  const mistakes = db.corrections.filter((c) => c.to?.kind === 'facility' && c.to.id === user.id && c.status === 'open')
  const bookings = db.appointments.filter((a) => a.facilityId === user.id && a.kind === 'test' && a.status === 'booked')

  return (
    <div className="mx-auto max-w-[1000px] px-4 pt-6 lg:px-6 lg:pt-8">
      <PageHeader eyebrow={t(user.facility.name)} title={L('Report desk', 'রিপোর্ট ডেস্ক')} actions={<Button icon={Upload} to="/lab/upload">{L('Send report', 'রিপোর্ট পাঠান')}</Button>} />
      <Tabs className="mt-5" value={tab} onChange={(v) => setParams({ tab: v }, { replace: true })} items={[
        { value: 'reports', label: L('Reports', 'রিপোর্ট'), count: n(rows.filter((r) => r.status === 'waiting').length) },
        { value: 'bookings', label: L('Bookings', 'বুকিং'), count: n(bookings.length) },
        { value: 'referrals', label: L('Referrals', 'রেফারেল'), count: n(referrals.filter((r) => r.status !== 'done').length) },
        { value: 'mistakes', label: L('Mistakes', 'ভুল'), count: n(mistakes.length) },
      ]} />

      <div className="mt-5">
        {tab === 'reports' && (
          <ul className="card divide-y divide-ink-150 px-5">
            {rows.map((r) => {
              const p = r.patientId ? getPatient(db, r.patientId) : null
              return (
                <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4">
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="text-[15.5px] font-semibold text-ink-900">{r.tests.map((k) => LAB_TESTS[k]?.short).join(' + ')}</p>
                    <p className="text-[13.5px] text-ink-500">
                      {p ? <>{maskName(p.name.en)} · <span className="font-mono">{p.id}</span></> : t(r.walkIn)} · {rel(r.status === 'waiting' ? r.sampleAt : r.deliveredAt, now)}
                    </p>
                  </div>
                  {r.status === 'waiting' && <Button size="sm" to={`/lab/upload?id=${r.id}`}>{L('Enter results', 'ফল দিন')}</Button>}
                  {r.status === 'delivered' && <Badge tone="mint" icon={CircleCheck}>{L('In patient’s record', 'রোগীর রেকর্ডে')}</Badge>}
                  {r.status === 'printed' && <Badge tone="ink">{L('Printed on paper', 'কাগজে প্রিন্ট')}</Badge>}
                </li>
              )
            })}
            {!rows.length && <li><EmptyState icon={FlaskConical} title={L('No samples yet', 'এখনো নমুনা নেই')} /></li>}
          </ul>
        )}
        {tab === 'bookings' && (
          <ul className="card divide-y divide-ink-150 px-5">
            {bookings.map((a) => (
              <li key={a.id} className="flex items-center gap-4 py-4">
                <span className="min-w-0 flex-1"><span className="block text-[15.5px] font-semibold text-ink-900">{t(a.reason)}</span><span className="block text-[13.5px] text-ink-500">{maskName(getPatient(db, a.patientId).name.en)} · <span className="font-mono">{a.patientId}</span></span></span>
                <span className="text-right text-[14px]">{date(a.date, 'short')}<br />{time(a.time)}</span>
              </li>
            ))}
            {!bookings.length && <li><EmptyState icon={FlaskConical} title={L('No test bookings', 'কোনো বুকিং নেই')} /></li>}
          </ul>
        )}
        {tab === 'referrals' && <ReferralList list={referrals} receiving masked />}
        {tab === 'mistakes' && <MistakeInbox to={{ kind: 'facility', id: user.id }} masked />}
      </div>
      <p className="mt-6 flex items-center gap-2 text-[13.5px] text-ink-500"><ShieldCheck className="size-4 shrink-0" />{L('You can send reports, but never see a patient’s history.', 'আপনি রিপোর্ট পাঠাতে পারবেন, কিন্তু রোগীর ইতিহাস দেখতে পারবেন না।')}</p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// /lab/prices: what patients see in Find care
// ---------------------------------------------------------------------------
export function LabPricesPage() {
  return <Gate role="facility"><LabPrices /></Gate>
}

function LabPrices() {
  const { update } = useData()
  const { user } = useAuth()
  const { L, t, money } = useLang()
  const { toast } = useToast()
  useDocumentTitle(L('Test prices', 'পরীক্ষার দাম'))
  const f = user.facility
  const start = () => Object.fromEntries(Object.keys(LAB_TESTS).map((k) => [k, { price: f.tests[k] ?? '', off: f.offerPct?.[k] || '' }]))
  const [draft, setDraft] = useState(start)
  const set = (k, patch) => setDraft((d) => ({ ...d, [k]: { ...d[k], ...patch } }))
  const changed = Object.keys(draft).filter((k) => String(draft[k].price) !== String(f.tests[k] ?? '') || String(draft[k].off || '') !== String(f.offerPct?.[k] || ''))
  const save = () => {
    update((d) => { for (const k of changed) setTestPrice(d, f.id, k, { price: draft[k].price === '' ? null : Number(draft[k].price), off: Math.min(90, Number(draft[k].off) || 0) }) })
    toast(L('Prices saved', 'দাম সেভ হয়েছে'))
  }
  return (
    <div className="mx-auto max-w-[760px] px-4 pt-6 lg:pt-8">
      <PageHeader title={L('Test prices', 'পরীক্ষার দাম')} subtitle={L('Leave a price empty if you don’t do that test.', 'যে পরীক্ষা করেন না, তার দাম খালি রাখুন।')} actions={<Button disabled={!changed.length} onClick={save}>{L('Save', 'সেভ')}</Button>} />
      <ul className="card mt-6 divide-y divide-ink-150 px-5">
        <li className="flex items-center gap-4 py-3 text-[13px] font-semibold text-ink-500"><span className="flex-1">{L('Test', 'পরীক্ষা')}</span><span className="w-24 text-center">{L('Price ৳', 'দাম ৳')}</span><span className="w-20 text-center">{L('Off %', 'ছাড় %')}</span></li>
        {Object.keys(LAB_TESTS).map((k) => {
          const { price, off } = draft[k]
          const final = Number(off) > 0 && price !== '' ? testPrice({ tests: { [k]: Number(price) }, offerPct: { [k]: Number(off) } }, k).price : null
          return (
            <li key={k} className="flex items-center gap-4 py-2.5">
              <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold text-ink-900">{t(LAB_TESTS[k].name)}</span>{final != null && <span className="text-[13px] text-mint-700">{L('Patients pay', 'রোগী দেবেন')} {money(final)}</span>}</span>
              <input className="field num !w-24 !px-2 text-center" inputMode="numeric" aria-label={`${LAB_TESTS[k].name.en} price`} value={price} onChange={(e) => set(k, { price: digitsOnly(e.target.value).slice(0, 6) })} />
              <input className="field num !w-20 !px-2 text-center" inputMode="numeric" aria-label={`${LAB_TESTS[k].name.en} discount percent`} value={off} disabled={price === ''} onChange={(e) => set(k, { off: digitsOnly(e.target.value).slice(0, 2) })} />
            </li>
          )
        })}
      </ul>
      <p className="mt-4 text-[13.5px] text-ink-500">{L('A discount shows as a small label. It does not move you up the list.', 'ছাড় ছোট লেবেল হিসেবে দেখায়। এতে তালিকায় ওপরে ওঠা যায় না।')}</p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// /lab/upload
// ---------------------------------------------------------------------------
export function UploadReportPage() {
  return <Gate role="facility"><UploadReport /></Gate>
}

const IMAGING_SAMPLE = {
  ecg: { findings: ['Sinus rhythm, rate 74/min', 'Normal axis', 'No ST-T changes'], impression: 'Normal ECG', ecg: { rate: 74, pattern: 'normal' } },
  xray: { findings: ['Both lung fields clear', 'Heart size normal', 'Costophrenic angles clear'], impression: 'Normal chest X-ray' },
  usg: { findings: ['Liver normal in size with mildly increased echogenicity', 'Gallbladder, pancreas, spleen and kidneys normal'], impression: 'Grade I fatty liver' },
  echo: { findings: ['Normal chamber sizes', 'Good LV systolic function, EF 62%', 'No regional wall motion abnormality'], impression: 'Normal echocardiogram' },
}

function UploadReport() {
  const { db, update } = useData()
  const { user } = useAuth()
  const { L, t, n } = useLang()
  const { toast } = useToast()
  const navigate = useNavigate()
  const now = useNow(60000)
  const [params] = useSearchParams()
  const row = db.uploads.find((u) => u.id === params.get('id') && u.facilityId === user.id) || null
  const [pid, setPid] = useState(row?.patientId || '')
  const [verified, setVerified] = useState(!!row?.patientId)
  const [tests, setTests] = useState(row?.tests || [])
  const [values, setValues] = useState({})
  const [imaging, setImaging] = useState({})
  const [attachment, setAttachment] = useState(null)
  const [done, setDone] = useState(null)
  useDocumentTitle(L('Send a report', 'রিপোর্ট পাঠান'))

  const id = normalizePid(pid)
  const patient = getPatient(db, id)
  const prevBy = db.records.findLast((r) => r.facilityId === user.id && r.reportedBy)?.reportedBy
  const [by, setBy] = useState(prevBy ? t(prevBy.name) : '')
  const available = Object.keys(user.facility.tests || {}).filter((k) => LAB_TESTS[k])
  const labTests = tests.filter((k) => !LAB_TESTS[k].imaging)
  const imgTests = tests.filter((k) => LAB_TESTS[k].imaging)

  const fillSample = () => {
    const v = { ...values }
    for (const k of labTests) v[k] = Object.fromEntries(Object.entries(SAMPLE_RESULTS[k] || {}).map(([a, b]) => [a, String(b)]))
    setValues(v)
    const im = { ...imaging }
    for (const k of imgTests) im[k] = { findings: IMAGING_SAMPLE[k].findings.join('\n'), impression: IMAGING_SAMPLE[k].impression }
    setImaging(im)
  }
  const panels = labTests.map((k) => ({
    test: k,
    results: Object.fromEntries(LAB_TESTS[k].params.filter((p) => values[k]?.[p.key] !== undefined && values[k][p.key] !== '').map((p) => [p.key, p.qual ? values[k][p.key] : Number(values[k][p.key])])),
  })).filter((p) => Object.keys(p.results).length)
  const ready = verified && patient && tests.length && (panels.length === labTests.length) && imgTests.every((k) => imaging[k]?.impression?.trim()) && by.trim()

  const deliver = () => {
    const reportedBy = { name: { en: by, bn: by }, title: prevBy?.title || { en: 'Pathologist', bn: 'প্যাথলজিস্ট' } }
    const recs = update((d, at) => {
      const out = []
      if (panels.length) out.push(deliverReport(d, at, { facilityId: user.id, patientId: id, panels, reportedBy, uploadId: row?.id, attachment }))
      for (const k of imgTests) {
        out.push(deliverReport(d, at, {
          facilityId: user.id, patientId: id, reportedBy, uploadId: panels.length ? null : row?.id, attachment,
          imaging: { test: k, findings: imaging[k].findings.split('\n').filter(Boolean).map((s) => ({ en: s, bn: s })), impression: { en: imaging[k].impression, bn: imaging[k].impression }, ecg: IMAGING_SAMPLE[k]?.ecg || null },
        }))
      }
      return out
    })
    setDone(recs)
    toast(L('Report delivered', 'রিপোর্ট পাঠানো হয়েছে'), { body: L('The patient got a notification.', 'রোগী নোটিফিকেশন পেয়েছেন।') })
  }

  if (done) {
    return (
      <div className="mx-auto max-w-lg px-4 py-14 text-center">
        <div className="card p-8">
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-mint-100 text-mint-600 animate-pop"><CircleCheck className="size-9" /></span>
          <h1 className="mt-4 text-[21px] font-bold text-ink-900">{L('Delivered to the patient’s record', 'রোগীর রেকর্ডে পাঠানো হয়েছে')}</h1>
          <p className="mt-1 text-[14px] text-ink-500">{maskName(patient.name.en)} · <span className="font-mono">{patient.id}</span></p>
          <p className="mt-3 text-[13.5px] text-ink-600">{L('Any doctor they share with will now see this report next to their full history. No paper to lose.', 'রোগী যে ডাক্তারকে দেখাবেন, তিনি পুরো ইতিহাসের পাশে এই রিপোর্ট দেখবেন। কাগজ হারানোর ভয় নেই।')}</p>
          <div className="mt-6 flex justify-center gap-2">
            <Button variant="secondary" to="/lab">{L('Back to desk', 'ডেস্কে ফিরুন')}</Button>
            <Button icon={Upload} onClick={() => { navigate('/lab/upload', { replace: true }); setDone(null); setPid(''); setVerified(false); setTests([]); setValues({}); setImaging({}); setAttachment(null) }}>{L('Send another', 'আরেকটি পাঠান')}</Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-3 pt-4 pb-16 sm:px-4 lg:pt-6">
      <PageHeader back="/lab" title={L('Send a report', 'রিপোর্ট পাঠান')} subtitle={L('Enter the patient’s Viora ID, pick the tests and fill in results.', 'রোগীর ভায়োরা আইডি দিন, পরীক্ষা বেছে ফল লিখুন।')} />

      <section className="card mt-5 p-4 sm:p-5">
        <p className="label">{L('1. Patient', '১. রোগী')}</p>
        {verified && patient ? (
          <div className="mt-1 flex items-center gap-3 rounded-2xl bg-mint-50 p-3">
            <span className="grid size-10 place-items-center rounded-full bg-canvas text-mint-600"><UserRound className="size-5" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-bold text-ink-900">{maskName(patient.name.en)} <ShieldCheck className="inline size-4 text-mint-600" /></p>
              <p className="text-[12.5px] text-ink-600"><span className="font-mono">{patient.id}</span> · {patient.sex === 'M' ? L('Male', 'পুরুষ') : L('Female', 'নারী')}, {n(patientAge(patient.dob, now))}</p>
            </div>
            {!row && <Button size="sm" variant="ghost" icon={X} onClick={() => setVerified(false)}>{L('Change', 'বদলান')}</Button>}
          </div>
        ) : (
          <div className="mt-1 flex gap-2">
            <input className="field flex-1 font-mono uppercase" placeholder="VR-0000-0000" value={pid} onChange={(e) => setPid(e.target.value)} />
            <Button icon={Search} disabled={!patient} onClick={() => setVerified(true)}>{L('Verify', 'যাচাই')}</Button>
          </div>
        )}
        {!verified && pid && !patient && pid.length >= 12 && <p className="mt-2 text-[13px] text-alert-600">{L('No patient with this ID.', 'এই আইডিতে কোনো রোগী নেই।')}</p>}
        {!verified && !pid && <p className="mt-2 text-[12.5px] text-ink-500">{L('Demo: try VR-2049-1187', 'ডেমো: VR-2049-1187 দিয়ে দেখুন')} <button className="font-semibold text-brand-700 underline" onClick={() => setPid('VR-2049-1187')}>{L('fill', 'দিন')}</button></p>}
        <p className="mt-2 text-[12px] text-ink-400">{L('Only initials are shown: labs can’t see a patient’s history.', 'শুধু আদ্যক্ষর দেখা যায়: ল্যাব রোগীর ইতিহাস দেখতে পারে না।')}</p>
      </section>

      {verified && patient && (
        <>
          <section className="card mt-4 p-4 sm:p-5">
            <p className="label mb-2">{L('2. Tests', '২. পরীক্ষা')}</p>
            <div className="flex flex-wrap gap-1.5">
              {available.map((k) => (
                <button key={k} onClick={() => setTests((x) => (x.includes(k) ? x.filter((y) => y !== k) : [...x, k]))} className={cn('rounded-full border px-3 py-1 text-[13px] font-semibold', tests.includes(k) ? 'border-transparent text-brand-700 shadow-inset' : 'border-transparent text-ink-700 shadow-card')}>
                  {LAB_TESTS[k].short}
                </button>
              ))}
            </div>
          </section>

          {tests.length > 0 && (
            <section className="card mt-4 space-y-4 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="label">{L('3. Results', '৩. ফলাফল')}</p>
                <Button size="sm" variant="soft" icon={WandSparkles} onClick={fillSample}>{L('Fill sample values', 'নমুনা মান দিন')}</Button>
              </div>
              {labTests.map((k) => (
                <div key={k} className="overflow-hidden inset rounded-2xl">
                  <p className="border-b border-ink-150 bg-ink-50 px-3 py-2 text-[13.5px] font-bold text-ink-800">{t(LAB_TESTS[k].name)}</p>
                  {LAB_TESTS[k].params.map((p) => {
                    const v = values[k]?.[p.key] ?? ''
                    const flag = v !== '' ? flagFor(p, p.qual ? v : Number(v)) : ''
                    return (
                      <div key={p.key} className="flex items-center gap-3 border-b border-ink-100 px-3 py-2 last:border-0">
                        <div className="min-w-0 flex-1"><p className="text-[14px] font-medium text-ink-800">{p.name}</p><p className="text-[12px] text-ink-400">{p.qual ? p.normal : p.ref} {p.unit}</p></div>
                        <input aria-label={p.name} className={cn('field w-28 text-right font-semibold', flag && 'border-alert-300 text-alert-700')} value={v} onChange={(e) => setValues((x) => ({ ...x, [k]: { ...x[k], [p.key]: e.target.value } }))} />
                        <span className={cn('w-4 text-[11px] font-bold', flag ? 'text-alert-600' : 'text-transparent')}>{flag || '·'}</span>
                      </div>
                    )
                  })}
                </div>
              ))}
              {imgTests.map((k) => (
                <div key={k} className="space-y-2 inset rounded-2xl p-3">
                  <p className="text-[13.5px] font-bold text-ink-800">{t(LAB_TESTS[k].name)}</p>
                  {k === 'ecg' && imaging.ecg && <EcgStrip rate={74} />}
                  <Field label={L('Findings (one per line)', 'ফলাফল (প্রতি লাইনে একটি)')}><textarea rows={3} className="field-area" value={imaging[k]?.findings || ''} onChange={(e) => setImaging((x) => ({ ...x, [k]: { ...x[k], findings: e.target.value } }))} /></Field>
                  <Field label={L('Impression', 'মতামত')}><input className="field font-semibold" value={imaging[k]?.impression || ''} onChange={(e) => setImaging((x) => ({ ...x, [k]: { ...x[k], impression: e.target.value } }))} /></Field>
                </div>
              ))}
              {panels.length > 0 && panels.length === labTests.length && (
                <details className="inset rounded-2xl p-3">
                  <summary className="cursor-pointer text-[13px] font-semibold text-ink-700">{L('Preview as the patient sees it', 'রোগী যেভাবে দেখবেন')}</summary>
                  <div className="mt-3"><LabTable panels={panels} /></div>
                </details>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={L('Reported by', 'রিপোর্ট করেছেন')}><input className="field" value={by} onChange={(e) => setBy(e.target.value)} /></Field>
                <Field label={L('Attach scan of signed report', 'স্বাক্ষরিত রিপোর্টের ছবি')} optional>
                  <label className="field flex cursor-pointer items-center gap-2 text-ink-500">
                    <Paperclip className="size-4" />{attachment ? L('Attached', 'সংযুক্ত') : L('Choose image', 'ছবি বেছে নিন')}
                    <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setAttachment(await fileToDataUrl(f)) }} />
                  </label>
                </Field>
              </div>
            </section>
          )}

          <Button block size="lg" className="mt-4" icon={Send} disabled={!ready} onClick={deliver}>{L('Deliver to patient’s record', 'রোগীর রেকর্ডে পাঠান')}</Button>
        </>
      )}
    </div>
  )
}
