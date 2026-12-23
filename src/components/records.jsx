import { Link } from 'react-router'
import { QRCodeSVG } from 'qrcode.react'
import { BadgeCheck, FileText, FlaskConical, ScanLine, Syringe, Stethoscope, Activity, ClipboardList, TriangleAlert, ShieldCheck, Pencil, Sparkles, EyeOff } from 'lucide-react'
import { Avatar, Badge, InfoNote } from './ui.jsx'
import { useData } from '../lib/store.jsx'
import { useLang } from '../lib/i18n.jsx'
import { RECORD_TYPES, SOURCE_LABEL, getFacility, labFlags, recordAuthor, recordTitle, rxCode, specialtyLabel } from '../lib/selectors.js'
import { LAB_TESTS, TIMINGS, flagFor } from '../data/catalog.js'
import { hasClass } from '../lib/ai.js'
import { cn } from '../lib/utils.js'

export const TYPE_ICON = { prescription: FileText, lab: FlaskConical, imaging: Activity, scan: ScanLine, note: ClipboardList, vaccine: Syringe }
export const TYPE_TONE = {
  prescription: 'bg-azure-50 text-azure-700',
  lab: 'bg-honey-50 text-honey-700',
  imaging: 'bg-iris-50 text-iris-700',
  scan: 'bg-brand-50 text-brand-700',
  note: 'bg-coral-50 text-coral-700',
  vaccine: 'bg-mint-50 text-mint-700',
}

export function TypeIcon({ type, size = 40 }) {
  const Icon = TYPE_ICON[type] || FileText
  return (
    <span className={cn('grid shrink-0 place-items-center rounded-xl', TYPE_TONE[type])} style={{ width: size, height: size }}>
      <Icon style={{ width: size * 0.48, height: size * 0.48 }} />
    </span>
  )
}

export function allergyConflict(record, patient) {
  if (!patient?.allergies?.length || !record.meds?.length) return null
  for (const a of patient.allergies) {
    const med = record.meds.find((m) => hasClass(m.drug, a.cls))
    if (med && record.date > a.since) return { allergy: a, med }
  }
  return null
}

export function RecordRow({ record, patient, active, to, compact }) {
  const { db } = useData()
  const { L, t, date, n } = useLang()
  const author = recordAuthor(db, record)
  const flags = labFlags(record)
  const conflict = allergyConflict(record, patient)
  const src = SOURCE_LABEL[record.src]
  return (
    <Link
      to={to}
      className={cn('flex gap-3 rounded-2xl p-3 transition', active ? 'shadow-inset' : 'hover:shadow-card')}
    >
      <TypeIcon type={record.type} size={compact ? 36 : 42} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="line-clamp-2 text-[14.5px] leading-snug font-semibold text-ink-900">{t(recordTitle(record))}</p>
          <span className="num shrink-0 pt-0.5 text-[12px] text-ink-400">{date(record.date, 'short')}</span>
        </div>
        <p className="mt-0.5 truncate text-[12.5px] text-ink-500">{t(author.name)}{author.sub ? ` · ${t(author.sub)}` : ''}</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          <Badge size="xs" tone={RECORD_TYPES[record.type].tone === 'brand' ? 'brand' : RECORD_TYPES[record.type].tone}>{t(RECORD_TYPES[record.type])}</Badge>
          {flags > 0 && <Badge size="xs" tone="alert">{L(`${flags} out of range`, `${n(flags)}টি অস্বাভাবিক`)}</Badge>}
          {conflict && <Badge size="xs" tone="alert" solid icon={TriangleAlert}>{L('Allergy conflict', 'অ্যালার্জি সংঘাত')}</Badge>}
          {record.hidden && <Badge size="xs" tone="honey" icon={EyeOff}>{L('Hidden', 'লুকানো')}</Badge>}
          {record.editedAt && <Badge size="xs" tone="ink" icon={Pencil}>{L('Edited', 'সম্পাদিত')}</Badge>}
          {!src?.verified && <Badge size="xs" tone="ink">{record.src === 'scan' ? L('Scanned', 'স্ক্যান') : L('Added by you', 'আপনার যোগ করা')}</Badge>}
        </div>
      </div>
    </Link>
  )
}

// ---------------------------------------------------------------------------
// Detail renderers
// ---------------------------------------------------------------------------
function SourceLine({ record }) {
  const { L, t, dateTime } = useLang()
  const src = SOURCE_LABEL[record.src]
  return (
    <p className={cn('flex items-center gap-1.5 text-[12.5px]', src?.verified ? 'text-mint-700' : 'text-ink-500')}>
      {src?.verified ? <ShieldCheck className="size-4" /> : <ScanLine className="size-4" />}
      {t(src)}
      {record.addedAt && <span className="text-ink-400"> · {L('added', 'যোগ')} {dateTime(record.addedAt)}</span>}
    </p>
  )
}

export function MedTable({ meds, highlight = [] }) {
  const { L, t, n, digits } = useLang()
  if (!meds?.length) return null
  return (
    <ol className="divide-y divide-ink-100 inset rounded-2xl">
      {meds.map((m, i) => (
        <li key={i} className={cn('flex gap-3 px-3.5 py-3', highlight.includes(m.drug) && 'bg-alert-50')}>
          <span className="num mt-0.5 w-5 shrink-0 text-[13px] font-bold text-ink-400">{n(i + 1)}.</span>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-bold text-ink-900">
              {m.drug} <span className="font-semibold text-ink-600">{m.strength}</span>
              {highlight.includes(m.drug) && <Badge size="xs" tone="alert" solid className="ml-2 align-middle">{L('Allergy', 'অ্যালার্জি')}</Badge>}
            </p>
            <p className="mt-0.5 text-[13.5px] text-ink-600">
              <span className="num font-mono font-semibold text-ink-800">{digits(m.dose)}</span>
              {TIMINGS[m.timing] && <> · {t(TIMINGS[m.timing])}</>}
              {m.days ? <> · {m.ongoing ? L(`${m.days} days, continue`, `${n(m.days)} দিন, চলবে`) : L(`${m.days} days`, `${n(m.days)} দিন`)}</> : null}
            </p>
            {m.note && <p className="mt-0.5 text-[12.5px] text-ink-500">{t(m.note)}</p>}
          </div>
        </li>
      ))}
    </ol>
  )
}

function PrescriptionView({ record, patient }) {
  const { db } = useData()
  const { L, t, date, dateTime, n } = useLang()
  const doctor = record.doctorId ? db.doctors.find((d) => d.id === record.doctorId) : null
  const facility = getFacility(db, record.facilityId)
  const conflict = allergyConflict(record, patient)
  return (
    <div className="print-area overflow-hidden inset rounded-2xl bg-canvas">
      <div className="flex items-start gap-3 border-b-2 border-brand-600 px-5 py-4">
        {doctor ? <Avatar src={doctor.photo} name={doctor.name.en} size={48} verified /> : <Avatar name={t(record.ext?.name || '')} size={48} />}
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-bold text-ink-900">{t(doctor?.name || record.ext?.name)}</p>
          <p className="text-[12.5px] text-ink-600">{doctor ? `${doctor.degrees} · ${t(specialtyLabel(doctor.specialty))}` : t(record.ext?.title)}</p>
          {doctor && <p className="text-[12px] text-ink-500">BMDC {doctor.bmdc}{facility ? ` · ${t(facility.name)}` : ''}</p>}
        </div>
        <div className="text-right">
          <p className="font-serif text-[28px] leading-none font-bold text-brand-700 italic">℞</p>
          <p className="num mt-1 text-[12.5px] font-semibold text-ink-600">{date(record.date)}</p>
        </div>
      </div>
      <div className="grid gap-5 px-5 py-4 sm:grid-cols-[200px_1fr]">
        <div className="space-y-3 text-[13.5px] sm:border-r sm:border-dashed sm:border-ink-200 sm:pr-4">
          {patient && (
            <div>
              <p className="eyebrow">{L('Patient', 'রোগী')}</p>
              <p className="font-semibold text-ink-900">{t(patient.name)}</p>
              <p className="font-mono text-[12px] text-ink-500">{patient.id}</p>
            </div>
          )}
          {record.complaints && <div><p className="eyebrow">{L('Complaints', 'সমস্যা')}</p><p className="text-ink-700">{t(record.complaints)}</p></div>}
          {record.vitals && (
            <div>
              <p className="eyebrow">{L('Examination', 'পরীক্ষা')}</p>
              <ul className="num text-ink-700">
                {record.vitals.bp && <li>BP {n(record.vitals.bp.split('/')[0])}/{n(record.vitals.bp.split('/')[1])} mmHg</li>}
                {record.vitals.pulse && <li>{L('Pulse', 'পালস')} {n(record.vitals.pulse)}/min</li>}
                {record.vitals.temp && <li>{L('Temp', 'তাপমাত্রা')} {n(record.vitals.temp)}°F</li>}
                {record.vitals.weight && <li>{L('Weight', 'ওজন')} {n(record.vitals.weight)} kg</li>}
              </ul>
            </div>
          )}
          {record.tests?.length > 0 && (
            <div>
              <p className="eyebrow">{L('Tests advised', 'পরীক্ষার পরামর্শ')}</p>
              <ul className="list-inside list-disc text-ink-700">{record.tests.map((k) => <li key={k}>{LAB_TESTS[k]?.short || k}</li>)}</ul>
            </div>
          )}
        </div>
        <div className="min-w-0 space-y-4">
          <div>
            <p className="eyebrow">{L('Diagnosis', 'রোগনির্ণয়')}</p>
            <p className="text-[15px] font-semibold text-ink-900">{t(record.dx)}</p>
          </div>
          {conflict && (
            <InfoNote icon={TriangleAlert} tone="alert">
              <b>{L(`${conflict.med.drug} is ${conflict.allergy.cls === 'penicillin' ? 'a penicillin' : 'in an allergy group'}.`, `${conflict.med.drug} ${conflict.allergy.cls === 'penicillin' ? 'পেনিসিলিন গ্রুপের ওষুধ' : 'অ্যালার্জির গ্রুপের ওষুধ'}।`)}</b>{' '}
              {L(`The allergy was known since ${date(conflict.allergy.since, 'month')}, but this doctor had no record to check.`, `অ্যালার্জি ${date(conflict.allergy.since, 'month')} থেকে জানা ছিল, কিন্তু এই ডাক্তারের কাছে দেখার মতো রেকর্ড ছিল না।`)}
            </InfoNote>
          )}
          <MedTable meds={record.meds} highlight={conflict ? [conflict.med.drug] : []} />
          {record.advice?.length > 0 && (
            <div>
              <p className="eyebrow">{L('Advice', 'পরামর্শ')}</p>
              <ul className="mt-1 space-y-1 text-[14px] text-ink-700">{record.advice.map((a, i) => <li key={i} className="flex gap-2"><span className="text-brand-600">•</span>{t(a)}</li>)}</ul>
            </div>
          )}
          {record.followUp && <p className="rounded-xl bg-azure-50 px-3 py-2 text-[13.5px] font-semibold text-azure-800">{L('Next visit', 'পরের ভিজিট')}: {date(record.followUp, 'full')}</p>}
          {record.src === 'doctor' && doctor && (
            <div className="flex items-center gap-4 border-t border-dashed border-ink-300 pt-4">
              <Link to={`/verify?code=${rxCode(record)}`} className="shrink-0 rounded-xl bg-white p-1.5" aria-label={L('Open the check page', 'যাচাই পেজ খুলুন')}><QRCodeSVG value={`${window.location.origin}/verify?code=${rxCode(record)}`} size={76} fgColor="#1d1d22" /></Link>
              <div className="text-[13px]">
                <p className="flex items-center gap-1.5 font-semibold text-mint-700"><BadgeCheck className="size-4" />{L('Signed by the doctor (demo)', 'ডাক্তারের সই করা (ডেমো)')}</p>
                <p className="text-ink-600">{L('Pharmacy: scan to check it is genuine', 'ফার্মেসি: আসল কি না স্ক্যান করে দেখুন')}</p>
                <p className="font-mono font-semibold text-ink-900">{rxCode(record)}</p>
                {record.dispensed && <p className="text-ink-600">{L('Medicines given', 'ওষুধ দেওয়া হয়েছে')}: {record.dispensed.pharmacy}, {dateTime(record.dispensed.at)}</p>}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function LabTable({ panels }) {
  const { L, t, n } = useLang()
  return (
    <div className="space-y-4">
      {panels.map((panel) => {
        const def = LAB_TESTS[panel.test]
        return (
          <div key={panel.test} className="overflow-hidden inset rounded-2xl">
            <p className="border-b border-ink-150 bg-ink-50 px-4 py-2.5 text-[13.5px] font-bold text-ink-800">{t(def.name)}</p>
            <table className="w-full text-[13.5px]">
              <thead>
                <tr className="text-left text-[11.5px] font-semibold tracking-wide text-ink-400 uppercase">
                  <th className="px-4 pt-2 pb-1 font-semibold">{L('Test', 'পরীক্ষা')}</th>
                  <th className="px-2 pt-2 pb-1 text-right font-semibold">{L('Result', 'ফল')}</th>
                  <th className="hidden px-4 pt-2 pb-1 font-semibold sm:table-cell">{L('Normal range', 'স্বাভাবিক')}</th>
                </tr>
              </thead>
              <tbody>
                {def.params.map((p) => {
                  const v = panel.results[p.key]
                  if (v === undefined) return null
                  const flag = flagFor(p, v)
                  return (
                    <tr key={p.key} className="border-t border-ink-100">
                      <td className="px-4 py-2.5 text-ink-700">{p.name}</td>
                      <td className="px-2 py-2.5 text-right whitespace-nowrap">
                        <span className={cn('num font-bold', flag ? 'text-alert-600' : 'text-ink-900')}>{typeof v === 'number' ? n(v) : v}</span>
                        {p.unit && <span className="ml-1 text-[12px] text-ink-400">{p.unit}</span>}
                        {flag && <span className={cn('ml-1.5 rounded px-1 text-[10.5px] font-bold', flag === 'H' ? 'bg-alert-100 text-alert-700' : flag === 'L' ? 'bg-azure-100 text-azure-700' : 'bg-alert-100 text-alert-700')}>{flag}</span>}
                      </td>
                      <td className="hidden px-4 py-2.5 text-[12.5px] text-ink-500 sm:table-cell">{p.qual ? p.normal : p.ref}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {def.params.some((p) => p.note) && <p className="border-t border-ink-100 px-4 py-2 text-[12px] text-ink-500">{def.params.find((p) => p.note).note}</p>}
          </div>
        )
      })}
    </div>
  )
}

// A drawn 12-lead-style rhythm strip, generated from the heart rate.
export function EcgStrip({ rate = 72, pattern = 'normal', className }) {
  const width = 720
  const height = 120
  const beat = (60 / rate) * 125
  let d = `M0 ${height / 2}`
  const amp = pattern === 'lvh' ? 1.35 : 1
  for (let x = 10; x < width; x += beat) {
    const b = height / 2
    d += ` L${x} ${b} q6 -8 12 0 L${x + 22} ${b} l4 6 l5 ${-48 * amp} l5 ${58 * amp} l4 -16 L${x + 50} ${b} q14 -16 28 0 L${x + beat} ${b}`
  }
  return (
    <div className={cn('overflow-hidden rounded-2xl border border-alert-100 bg-[#fff7f7]', className)}>
      <svg viewBox={`0 0 ${width} ${height}`} className="block h-auto w-full" role="img" aria-label={`ECG rhythm strip at ${rate} beats per minute`}>
        <defs>
          <pattern id="ecg-small" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M6 0H0V6" fill="none" stroke="#f6caca" strokeWidth="0.5" /></pattern>
          <pattern id="ecg-big" width="30" height="30" patternUnits="userSpaceOnUse"><rect width="30" height="30" fill="url(#ecg-small)" /><path d="M30 0H0V30" fill="none" stroke="#efa9a9" strokeWidth="0.8" /></pattern>
        </defs>
        <rect width={width} height={height} fill="url(#ecg-big)" />
        <path d={d} fill="none" stroke="#1f2b42" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    </div>
  )
}

function ImagingView({ record }) {
  const { L, t } = useLang()
  return (
    <div className="space-y-4">
      {record.test === 'ecg' && <EcgStrip rate={record.ecg?.rate || 72} pattern={record.ecg?.pattern} />}
      {record.test === 'usg' && <img src="/images/photos/ultrasound.jpg" alt="" className="max-h-64 w-full rounded-2xl object-cover" />}
      <div className="inset rounded-2xl p-4">
        <p className="eyebrow">{L('Findings', 'ফলাফল')}</p>
        <ul className="mt-2 space-y-1.5 text-[14px] text-ink-700">{record.findings?.map((f, i) => <li key={i} className="flex gap-2"><span className="text-iris-500">•</span>{t(f)}</li>)}</ul>
        <p className="eyebrow mt-4">{L('Impression', 'মতামত')}</p>
        <p className="mt-1 text-[15px] font-bold text-ink-900">{t(record.impression)}</p>
        {record.note && <p className="mt-3 inset rounded-xl px-3 py-2 text-[13.5px] text-ink-600">{t(record.note)}</p>}
      </div>
    </div>
  )
}

function ScanView({ record, patient }) {
  const { L, t, date } = useLang()
  const conflict = allergyConflict(record, patient)
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <a href={record.image} target="_blank" rel="noreferrer" className="block overflow-hidden inset rounded-2xl">
        <img src={record.image} alt={L('Scanned document', 'স্ক্যান করা কাগজ')} className="max-h-[520px] w-full object-contain" />
      </a>
      <div className="space-y-4">
        <InfoNote icon={Sparkles} tone="brand">
          {L('Read from the paper. Check against the picture.', 'কাগজ থেকে পড়া। ছবির সাথে মিলিয়ে নিন।')}
        </InfoNote>
        {record.extra?.admitted && (
          <div className="grid grid-cols-2 gap-2 text-[13.5px]">
            <div className="inset rounded-xl p-3"><p className="eyebrow">{L('Admitted', 'ভর্তি')}</p><p className="font-semibold">{date(record.extra.admitted)}</p></div>
            <div className="inset rounded-xl p-3"><p className="eyebrow">{L('Discharged', 'ছাড়পত্র')}</p><p className="font-semibold">{date(record.extra.discharged)}</p></div>
          </div>
        )}
        {record.complaints && <div><p className="eyebrow">{L('Complaints', 'সমস্যা')}</p><p className="text-[14px] text-ink-700">{t(record.complaints)}</p></div>}
        {record.dx && <div><p className="eyebrow">{L('Diagnosis', 'রোগনির্ণয়')}</p><p className="text-[15px] font-semibold text-ink-900">{t(record.dx)}</p></div>}
        {conflict && (
          <InfoNote icon={TriangleAlert} tone="alert">
            <b>{L(`${conflict.med.drug} is a penicillin.`, `${conflict.med.drug} পেনিসিলিন গ্রুপের ওষুধ।`)}</b> {L('This prescription was written without the allergy history and led to a reaction two days later.', 'অ্যালার্জির ইতিহাস না জেনে এই প্রেসক্রিপশন লেখা হয়েছিল, দুই দিন পর প্রতিক্রিয়া হয়।')}
          </InfoNote>
        )}
        <MedTable meds={record.meds} highlight={conflict ? [conflict.med.drug] : []} />
        {record.advice?.length > 0 && <ul className="space-y-1 text-[14px] text-ink-700">{record.advice.map((a, i) => <li key={i} className="flex gap-2"><span className="text-brand-600">•</span>{t(a)}</li>)}</ul>}
      </div>
    </div>
  )
}

function NoteView({ record }) {
  const { L, t } = useLang()
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-coral-200 bg-coral-50/60 p-4">
        <p className="eyebrow text-coral-700">{record.kind === 'emergency' ? L('Emergency department', 'জরুরি বিভাগ') : L('Hospital note', 'হাসপাতালের নোট')}</p>
        <p className="mt-1 text-[15px] leading-relaxed text-ink-800">{t(record.summary)}</p>
      </div>
      <ul className="space-y-2 text-[14px] text-ink-700">{record.details.map((d, i) => <li key={i} className="flex gap-2"><span className="text-coral-500">•</span>{t(d)}</li>)}</ul>
      <MedTable meds={record.meds} />
    </div>
  )
}

function VaccineView({ record }) {
  const { L, t, date } = useLang()
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-2xl bg-mint-50 p-4"><p className="eyebrow">{L('Vaccine', 'টিকা')}</p><p className="mt-1 text-[16px] font-bold text-ink-900">{t(record.vaccine)}</p><p className="text-[13.5px] text-ink-600">{t(record.dose)}</p></div>
      <div className="inset rounded-2xl p-4"><p className="eyebrow">{L('Batch', 'ব্যাচ')}</p><p className="mt-1 font-mono text-[15px] font-semibold text-ink-900">{record.batch || '—'}</p>{record.nextDue && <p className="mt-1 text-[13.5px] text-ink-600">{L('Next dose', 'পরের ডোজ')}: <b>{date(record.nextDue)}</b></p>}</div>
    </div>
  )
}

export function RecordBody({ record, patient }) {
  if (record.type === 'prescription') return <PrescriptionView record={record} patient={patient} />
  if (record.type === 'lab') return <LabTable panels={record.panels} />
  if (record.type === 'imaging') return <ImagingView record={record} />
  if (record.type === 'scan') return <ScanView record={record} patient={patient} />
  if (record.type === 'note') return <NoteView record={record} />
  if (record.type === 'vaccine') return <VaccineView record={record} />
  return null
}

export function RecordHeader({ record }) {
  const { db } = useData()
  const { L, t, date } = useLang()
  const author = recordAuthor(db, record)
  const facility = author.facility
  return (
    <div>
      <div className="flex items-start gap-3">
        <TypeIcon type={record.type} size={46} />
        <div className="min-w-0 flex-1">
          <p className="eyebrow">{t(RECORD_TYPES[record.type])} · {date(record.date, 'full')}</p>
          <h2 className="mt-0.5 text-[20px] leading-tight font-bold tracking-tight text-ink-900">{t(recordTitle(record))}</h2>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-ink-600">
        <span className="flex items-center gap-1.5"><Stethoscope className="size-4 text-ink-400" />{t(author.name)}</span>
        {facility && <Link to={`/facility/${facility.id}`} className="hover:text-brand-700 hover:underline">{t(facility.name)}</Link>}
        {record.labNo && <span className="font-mono text-[12px] text-ink-400">#{record.labNo}</span>}
      </div>
      <div className="mt-2"><SourceLine record={record} /></div>
      {record.reportedBy && <p className="mt-1 text-[12.5px] text-ink-500">{L('Reported by', 'রিপোর্ট করেছেন')} {t(record.reportedBy.name)}, {t(record.reportedBy.title)}</p>}
    </div>
  )
}
