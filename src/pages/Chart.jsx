import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { TriangleAlert, Pill, FlaskConical, Activity, Sparkles, FilePlus2, Lock, Clock, History, Pencil, ArrowRight, KeyRound, Phone, HeartPulse, Users, Plus, Send, EyeOff, MessageCircle } from 'lucide-react'
import Gate from '../components/Gate.jsx'
import { AiChat, SourceLinks } from '../components/ai.jsx'
import { BpChart, LabChart } from '../components/charts.jsx'
import { RecordBody, RecordHeader, RecordRow } from '../components/records.jsx'
import { ReferModal } from '../components/care.jsx'
import { Avatar, Badge, Button, Chip, EmptyState, Modal, Ring, SectionTitle, Tabs } from '../components/ui.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useData } from '../lib/store.jsx'
import { useLang } from '../lib/i18n.jsx'
import { useToast } from '../lib/toast.jsx'
import { useDocumentTitle, useNow } from '../lib/hooks.js'
import { getPatient, getRecord, liveGrantFor, RECORD_TYPES } from '../lib/selectors.js'
import { clinicalSummary, paramDef, snapshotWithDb } from '../lib/ai.js'
import { endGrant } from '../lib/actions.js'
import { patientAge } from '../lib/format.js'
import { cn, MIN } from '../lib/utils.js'

export default function ChartPage() {
  return <Gate role="doctor"><Chart /></Gate>
}

const HINT_TONE = { honey: 'bg-honey-50 ring-honey-200', azure: 'bg-azure-50 ring-azure-200', iris: 'bg-iris-50 ring-iris-200', mint: 'bg-mint-50 ring-mint-200' }

function Chart() {
  const { pid, rid } = useParams()
  const { db, update } = useData()
  const { user } = useAuth()
  const lang = useLang()
  const { L, t, n, date, clock } = lang
  const { toast } = useToast()
  const navigate = useNavigate()
  const now = useNow(1000)
  const [tab, setTab] = useState('overview')
  const [filter, setFilter] = useState('all')
  const [referring, setReferring] = useState(false)
  const patient = getPatient(db, pid)
  const grant = patient ? liveGrantFor(db, user.id, pid, now) : null
  useDocumentTitle(patient ? t(patient.name) : L('Patient', 'রোগী'))

  // Snapshot is recomputed when the data changes, not every clock tick.
  const minute = Math.floor(now / MIN)
  // Records the patient has hidden never reach this page, only their number.
  const hidden = db.records.filter((r) => r.patientId === pid && r.hidden).length
  const snap = useMemo(() => (patient && grant ? snapshotWithDb({ ...db, records: db.records.filter((r) => !r.hidden) }, pid, minute * MIN) : null), [db, pid, minute, patient, grant])
  const cs = snap ? clinicalSummary(snap, lang, user.id) : null

  if (!patient) return <div className="mx-auto max-w-xl px-4 py-16"><div className="card"><EmptyState title={L('Patient not found', 'রোগী পাওয়া যায়নি')} action={<Button to="/doctor">{L('Back to patients', 'রোগীর তালিকায়')}</Button>} /></div></div>

  if (!grant) {
    return (
      <div className="mx-auto max-w-xl px-4 py-14">
        <div className="card">
          <EmptyState
            icon={Lock}
            title={L(`${patient.name.en.split(' ')[0]}’s record is locked`, `${patient.name.bn.split(' ')[0]}-এর রেকর্ড বন্ধ`)}
            body={L('Access ended or was never shared. Ask the patient for a new one-time code.', 'অ্যাক্সেস শেষ হয়েছে বা দেওয়া হয়নি। রোগীর কাছে নতুন কোড চান।')}
            action={<div className="flex gap-2"><Button variant="secondary" to="/doctor">{L('Patients', 'রোগী')}</Button><Button icon={KeyRound} to={`/open?pid=${pid}`}>{L('Enter code', 'কোড দিন')}</Button></div>}
          />
        </div>
      </div>
    )
  }

  const left = new Date(grant.expiresAt).getTime() - now
  const total = new Date(grant.expiresAt).getTime() - new Date(grant.grantedAt).getTime()
  const found = rid ? getRecord(db, rid) : null
  const openRecord = found && !found.hidden ? found : null
  const linkBase = `/chart/${pid}/r`
  const records = snap.records.filter((r) => filter === 'all' || r.type === filter)
  const labKeys = Object.keys(snap.labs).filter((k) => snap.labs[k].filter((x) => typeof x.value === 'number').length > 1 && paramDef(k))

  return (
    <div className="mx-auto max-w-[1200px] px-3 pt-4 pb-16 sm:px-4 lg:px-6 lg:pt-6">
      {/* Patient banner */}
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-4 p-4 sm:p-5">
          <Avatar src={patient.photo} name={patient.name.en} size={56} />
          <div className="min-w-0 flex-1">
            <h1 className="text-[21px] font-bold tracking-tight text-ink-900">{t(patient.name)}</h1>
            <p className="text-[13.5px] text-ink-500">
              {patient.sex === 'M' ? L('Male', 'পুরুষ') : L('Female', 'নারী')}, {n(patientAge(patient.dob, now))} · {L('Blood', 'রক্ত')} <b className="text-alert-600">{patient.blood}</b> · <span className="font-mono">{patient.id}</span>
              {patient.weightKg && <> · {n(patient.weightKg)} kg</>}
            </p>
            {patient.allergies.length > 0 && (
              <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg bg-alert-600 px-2 py-0.5 text-[12.5px] font-bold text-white">
                <TriangleAlert className="size-3.5" />{L('ALLERGY', 'অ্যালার্জি')}: {patient.allergies.map((a) => t(a.substance)).join(', ')}
              </p>
            )}
          </div>
          <div className="flex items-center gap-3">
            <Ring value={left / total} size={50} stroke={4} tone={left < 5 * MIN ? 'alert' : 'mint'}><Clock className="size-4 text-ink-500" /></Ring>
            <div className="text-[12.5px]">
              <p className="text-ink-500">{L('Access ends in', 'অ্যাক্সেস শেষ')}</p>
              <p className="num text-[15px] font-bold text-ink-900">{clock(left)}</p>
            </div>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <Button variant="ghost" className="max-sm:flex-1" onClick={() => { update((d, at) => endGrant(d, at, grant.id, 'doctor')); toast(L('Record closed', 'রেকর্ড বন্ধ হয়েছে')); navigate('/doctor') }}>{L('Close', 'বন্ধ')}</Button>
            <Button variant="secondary" icon={Send} className="max-sm:flex-1" onClick={() => setReferring(true)}>{L('Refer', 'রেফার')}</Button>
            <Button icon={FilePlus2} className="max-sm:flex-1" to={`/chart/${pid}/prescribe`}>{L('Prescribe', 'প্রেসক্রিপশন')}</Button>
          </div>
        </div>
        <Tabs
          className="!mx-0 px-4 pb-4"
          value={tab}
          onChange={setTab}
          items={[
            { value: 'overview', label: L('Overview', 'সারাংশ'), icon: Sparkles },
            { value: 'timeline', label: L('Timeline', 'টাইমলাইন'), count: snap.records.length, icon: History },
            { value: 'meds', label: L('Medicines', 'ওষুধ'), icon: Pill },
            { value: 'tests', label: L('Tests', 'পরীক্ষা'), icon: FlaskConical },
            { value: 'ask', label: L('Ask AI', 'এআই'), icon: MessageCircle },
          ]}
        />
      </div>

      {hidden > 0 && (
        <p className="mt-4 flex items-center gap-2 rounded-2xl bg-honey-50 px-4 py-3 text-[14px] text-honey-800"><EyeOff className="size-4 shrink-0" />{L(`${hidden} record hidden by the patient. Ask them if you need it.`, `রোগী ${n(hidden)}টি রেকর্ড লুকিয়ে রেখেছেন। দরকার হলে জিজ্ঞেস করুন।`)}</p>
      )}

      {tab === 'overview' && (
        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0 space-y-5">
            {cs.alerts.length > 0 && (
              <section className="rounded-2xl border border-alert-200 bg-alert-50 p-4">
                <p className="mb-2 flex items-center gap-2 text-[14px] font-bold tracking-wide text-alert-700 uppercase"><TriangleAlert className="size-4" />{L('Alerts', 'সতর্কতা')}</p>
                <ul className="space-y-2.5">
                  {cs.alerts.map((a, i) => (
                    <li key={i} className="text-[14px] text-alert-900">
                      {a.text}
                      <SourceLinks ids={a.sources} linkBase={linkBase} className="mt-1" />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {cs.since.length > 0 && (
              <section className="card p-4">
                <SectionTitle title={L(`Since you saw ${patient.sex === 'M' ? 'him' : 'her'} on ${date(cs.lastMine.date)}`, `${date(cs.lastMine.date)}-এ আপনার দেখার পর`)} sub={L('From other doctors and labs', 'অন্য ডাক্তার ও ল্যাব থেকে')} />
                <div className="space-y-1">{cs.since.map((r) => <RecordRow key={r.id} record={r} patient={patient} to={`${linkBase}/${r.id}`} compact />)}</div>
              </section>
            )}

            <section className="card p-4">
              <SectionTitle title={L('Problems', 'রোগের তালিকা')} />
              <ul className="space-y-2">
                {cs.problems.map((p, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className={cn('mt-2 size-2 shrink-0 rounded-full', p.active ? 'bg-brand-600' : 'bg-ink-300')} />
                    <div className="min-w-0"><p className={cn('text-[14.5px]', p.active ? 'font-semibold text-ink-900' : 'text-ink-500')}>{p.text}</p><SourceLinks ids={p.sources} linkBase={linkBase} className="mt-1" /></div>
                  </li>
                ))}
                {!cs.problems.length && <p className="text-[14px] text-ink-500">{L('No long-term conditions recorded.', 'দীর্ঘমেয়াদি কোনো রোগ নেই।')}</p>}
              </ul>
            </section>

            {cs.results.length > 0 && (
              <section className="card p-4">
                <SectionTitle title={L('Key results', 'গুরুত্বপূর্ণ ফল')} action={<button onClick={() => setTab('tests')} className="text-[13px] font-semibold text-brand-700 hover:underline">{L('Trends', 'ট্রেন্ড')}</button>} />
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {cs.results.map((r) => (
                    <Link key={r.key} to={`${linkBase}/${r.sources[0]}`} className="inset rounded-xl p-3 hover:bg-ink-100">
                      <p className="truncate text-[12px] text-ink-500">{r.name}</p>
                      <p className="mt-0.5 flex items-baseline gap-1">
                        <span className={cn('num text-[19px] font-bold', r.flag ? 'text-alert-600' : 'text-ink-900')}>{typeof r.value === 'number' ? n(r.value) : r.value}</span>
                        <span className="text-[11.5px] text-ink-400">{r.unit}</span>
                        {r.flag && <span className="text-[10.5px] font-bold text-alert-600">{r.flag}</span>}
                      </p>
                      <p className="text-[11.5px] text-ink-400">{date(r.date, 'month')}{r.prev !== undefined && typeof r.prev === 'number' ? ` · ${L('prev', 'আগে')} ${n(r.prev)}` : ''}</p>
                    </Link>
                  ))}
                  {cs.bpLast && (
                    <div className="inset rounded-xl p-3">
                      <p className="text-[12px] text-ink-500">{L('Blood pressure', 'রক্তচাপ')}</p>
                      <p className="num mt-0.5 text-[19px] font-bold text-ink-900">{n(cs.bpLast.sys)}/{n(cs.bpLast.dia)}</p>
                      <p className="text-[11.5px] text-ink-400">{date(cs.bpLast.date, 'month')}</p>
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>

          <div className="min-w-0 space-y-5">
            <section className="card p-4">
              <SectionTitle title={L('Current medicines', 'এখনকার ওষুধ')} />
              <ul className="space-y-2">
                {cs.meds.map((m, i) => (
                  <li key={i} className="inset rounded-xl px-3 py-2 text-[13.5px]">
                    <p className="font-semibold text-ink-900">{m.text}</p>
                    <p className="text-[12px] text-ink-500">{m.chronic ? L(`Long-term · since ${date(m.since, 'month')}`, `দীর্ঘমেয়াদি · ${date(m.since, 'month')} থেকে`) : L('Short course', 'স্বল্প কোর্স')}</p>
                  </li>
                ))}
                {!cs.meds.length && <p className="text-[14px] text-ink-500">{L('None', 'নেই')}</p>}
              </ul>
            </section>
            {cs.hints.length > 0 && (
              <section className="card p-4">
                <SectionTitle title={<span className="flex items-center gap-2"><Sparkles className="size-4 text-brand-600" />{L('Worth a look', 'খেয়াল করুন')}</span>} />
                <ul className="space-y-2">
                  {cs.hints.map((h) => (
                    <li key={h.id} className={cn('rounded-xl p-3 text-[13.5px] text-ink-800 ring-1', HINT_TONE[h.tone] || HINT_TONE.azure)}>
                      {h.text}
                      <SourceLinks ids={h.sources} linkBase={linkBase} className="mt-1.5" />
                    </li>
                  ))}
                </ul>
                <Button block variant="soft" className="mt-3" iconRight={ArrowRight} to={`/chart/${pid}/prescribe`}>{L('Use in prescription', 'প্রেসক্রিপশনে ব্যবহার')}</Button>
              </section>
            )}
            <section className="card p-4 text-[13.5px]">
              <SectionTitle title={L('Contact', 'যোগাযোগ')} />
              {patient.emergency && <p className="flex items-center gap-2 text-ink-700"><Phone className="size-4 text-ink-400" />{t(patient.emergency.name)} ({t(patient.emergency.relation)}) · {patient.emergency.phone}</p>}
              {patient.family?.length > 0 && <p className="mt-1.5 flex items-center gap-2 text-ink-700"><Users className="size-4 text-ink-400" />{L(`${patient.family.length} family members on Viora`, `ভায়োরায় পরিবারের ${n(patient.family.length)} জন`)}</p>}
            </section>
          </div>
        </div>
      )}

      {tab === 'timeline' && (
        <div className="card mt-5 overflow-hidden">
          <div className="scroll-x gap-2.5 p-4">
            <Chip active={filter === 'all'} onClick={() => setFilter('all')} count={snap.records.length}>{L('All', 'সব')}</Chip>
            {Object.keys(RECORD_TYPES).filter((k) => snap.records.some((r) => r.type === k)).map((k) => (
              <Chip key={k} active={filter === k} onClick={() => setFilter(k)} count={snap.records.filter((r) => r.type === k).length}>{t(RECORD_TYPES[k])}</Chip>
            ))}
          </div>
          <div className="grid gap-1 p-2 md:grid-cols-2">
            {records.map((r) => <RecordRow key={r.id} record={r} patient={patient} to={`${linkBase}/${r.id}`} />)}
          </div>
        </div>
      )}

      {tab === 'meds' && <MedHistory snap={snap} linkBase={linkBase} />}

      {tab === 'tests' && (
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          {snap.bp.length > 1 && (
            <section className="card p-4">
              <SectionTitle title={<span className="flex items-center gap-2"><Activity className="size-4 text-azure-600" />{L('Blood pressure', 'রক্তচাপ')}</span>} />
              <BpChart readings={snap.bp} height={190} />
            </section>
          )}
          {labKeys.map((k) => {
            const def = paramDef(k)
            return (
              <section key={k} className="card p-4">
                <SectionTitle title={def.name} sub={`${L('Normal', 'স্বাভাবিক')}: ${def.ref || ''} ${def.unit || ''}`} />
                <LabChart name={def.name} unit={def.unit} points={snap.labs[k]} def={def} height={170} />
              </section>
            )
          })}
          {!labKeys.length && snap.bp.length < 2 && <div className="card md:col-span-2"><EmptyState icon={HeartPulse} title={L('Not enough results for trends', 'ট্রেন্ডের জন্য যথেষ্ট ফল নেই')} /></div>}
        </div>
      )}

      {tab === 'ask' && (
        <section className="card mx-auto mt-5 max-w-3xl p-4 sm:p-5">
          <AiChat snap={snap} linkBase={linkBase} intro={L(`Ask about ${patient.name.en.split(' ')[0]}’s history`, `${patient.name.bn.split(' ')[0]}-এর ইতিহাস নিয়ে জিজ্ঞেস করুন`)} />
        </section>
      )}

      {referring && <ReferModal patientId={pid} doctorId={user.id} onClose={() => setReferring(false)} />}
      <Modal open={!!openRecord} onClose={() => navigate(`/chart/${pid}`, { replace: true })} size="2xl" title={L('Record', 'রেকর্ড')}>
        {openRecord && openRecord.patientId === pid && (
          <div className="space-y-5">
            <RecordHeader record={openRecord} />
            <RecordBody record={openRecord} patient={patient} />
            {openRecord.doctorId === user.id && openRecord.type === 'prescription' && (
              <Button variant="secondary" icon={Pencil} to={`/chart/${pid}/prescribe/${openRecord.id}`}>{L('Edit my prescription', 'আমার প্রেসক্রিপশন সম্পাদনা')}</Button>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}

function MedHistory({ snap, linkBase }) {
  const { L, date, digits } = useLang()
  const byDrug = new Map()
  for (const m of snap.medEvents) {
    const e = byDrug.get(m.drug) || { drug: m.drug, uses: [] }
    e.uses.push(m)
    byDrug.set(m.drug, e)
  }
  const list = [...byDrug.values()].sort((a, b) => b.uses.at(-1).date.localeCompare(a.uses.at(-1).date))
  const current = new Set(snap.currentMeds.map((m) => m.drug))
  const allergic = new Set(snap.conflicts.map((c) => c.med.drug))
  return (
    <div className="card mt-5 overflow-hidden">
      <table className="w-full text-[13.5px]">
        <thead className="bg-ink-50 text-left text-[11.5px] font-semibold tracking-wide text-ink-500 uppercase">
          <tr><th className="px-4 py-2.5">{L('Medicine', 'ওষুধ')}</th><th className="hidden px-4 py-2.5 sm:table-cell">{L('Last dose', 'শেষ ডোজ')}</th><th className="px-4 py-2.5">{L('Times', 'বার')}</th><th className="px-4 py-2.5 text-right">{L('Last given', 'শেষ দেওয়া')}</th></tr>
        </thead>
        <tbody>
          {list.map((e) => {
            const last = e.uses.at(-1)
            return (
              <tr key={e.drug} className={cn('border-t border-ink-100', allergic.has(e.drug) && 'bg-alert-50')}>
                <td className="px-4 py-2.5">
                  <p className="font-semibold text-ink-900">{e.drug} {current.has(e.drug) && <Badge size="xs" tone="brand" className="ml-1">{L('Now', 'চলছে')}</Badge>}{allergic.has(e.drug) && <Badge size="xs" tone="alert" solid className="ml-1">{L('Reaction', 'প্রতিক্রিয়া')}</Badge>}</p>
                </td>
                <td className="hidden px-4 py-2.5 text-ink-600 sm:table-cell">{last.strength} · <span className="font-mono">{digits(last.dose)}</span></td>
                <td className="num px-4 py-2.5 text-ink-600">{digits(e.uses.length)}</td>
                <td className="px-4 py-2.5 text-right"><Link to={`${linkBase}/${last.recordId}`} className="text-brand-700 hover:underline">{date(last.date, 'short')}</Link></td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {!list.length && <EmptyState icon={Plus} title={L('No medicines recorded', 'কোনো ওষুধ নেই')} />}
    </div>
  )
}
