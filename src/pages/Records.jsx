import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { Plus, Search, Printer, Trash2, Eye, EyeOff, Flag, Share2, TriangleAlert, FolderOpen, History, X, Sparkles } from 'lucide-react'
import Gate from '../components/Gate.jsx'
import { RecordRow, RecordBody, RecordHeader } from '../components/records.jsx'
import { MistakeModal, MistakeStatus } from '../components/care.jsx'
import { Avatar, Badge, Button, Chip, EmptyState, IconButton, InfoNote, PageHeader } from '../components/ui.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useData } from '../lib/store.jsx'
import { useLang } from '../lib/i18n.jsx'
import { useToast } from '../lib/toast.jsx'
import { useDocumentTitle, useIsDesktop } from '../lib/hooks.js'
import { RECORD_TYPES, getRecord, isSelfAdded, recordAuthor, recordTitle, recordsOf } from '../lib/selectors.js'
import { deleteRecord, restoreRecord, setHidden } from '../lib/actions.js'
import { LAB_TESTS } from '../data/catalog.js'
import { cn } from '../lib/utils.js'

export default function RecordsPage() {
  const { L } = useLang()
  return (
    <Gate role="patient" reason={L('Your records are private. Log in as a patient to see them.', 'আপনার রেকর্ড ব্যক্তিগত। দেখতে রোগী হিসেবে লগইন করুন।')}>
      <Records />
    </Gate>
  )
}

function MemberSwitch() {
  const { user, switchMember } = useAuth()
  const { L, t } = useLang()
  if (user.members.length < 2) return null
  return (
    <div className="scroll-x -mx-2 gap-2.5 px-2 py-2">
      {user.members.map((m) => (
        <button
          key={m.id}
          onClick={() => switchMember(m.id)}
          className={cn(
            'flex shrink-0 items-center gap-2 rounded-full border py-1 pr-3.5 pl-1 text-[13.5px] font-semibold transition',
            m.id === user.patient.id ? 'border-transparent text-brand-700 shadow-inset' : 'border-transparent text-ink-700 shadow-card',
          )}
        >
          <Avatar src={m.photo} name={m.name.en} size={28} />
          {m.id === user.account.id ? L('Me', 'আমি') : t(m.name).split(' ')[0]}
        </button>
      ))}
    </div>
  )
}

function Records() {
  const { id } = useParams()
  const { db } = useData()
  const { user, switchMember } = useAuth()
  const { L, t, n, digits } = useLang()
  const desktop = useIsDesktop()
  const [params, setParams] = useSearchParams()
  const memberParam = params.get('member')
  useEffect(() => {
    if (!memberParam) return
    if (user.members.some((m) => m.id === memberParam) && user.patient.id !== memberParam) switchMember(memberParam)
    setParams({}, { replace: true })
  }, [memberParam, user, switchMember, setParams])
  const patient = user.patient
  const [type, setType] = useState('all')
  const [q, setQ] = useState('')
  useDocumentTitle(L('My records', 'আমার রেকর্ড'))

  const all = useMemo(() => recordsOf(db, patient.id), [db, patient.id])
  const counts = useMemo(() => {
    const c = {}
    for (const r of all) c[r.type] = (c[r.type] || 0) + 1
    return c
  }, [all])

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return all.filter((r) => {
      if (type !== 'all' && r.type !== type) return false
      if (!needle) return true
      const author = recordAuthor(db, r)
      const hay = [
        recordTitle(r).en, recordTitle(r).bn, r.dx?.en, r.dx?.bn, author.name?.en, author.name?.bn,
        ...(r.meds || []).map((m) => m.drug), ...(r.panels || []).map((p) => LAB_TESTS[p.test]?.short),
      ].filter(Boolean).join(' ').toLowerCase()
      return hay.includes(needle)
    })
  }, [all, type, q, db])

  const years = useMemo(() => {
    const out = []
    for (const r of list) {
      const y = r.date.slice(0, 4)
      if (!out.length || out[out.length - 1].year !== y) out.push({ year: y, items: [] })
      out[out.length - 1].items.push(r)
    }
    return out
  }, [list])

  const selected = id ? getRecord(db, id) : desktop ? list[0] : null
  const showDetailOnly = !desktop && id

  if (showDetailOnly) {
    return (
      <div className="mx-auto max-w-3xl px-3 pt-4 pb-10 sm:px-4">
        <RecordDetail record={selected} patient={patient} />
      </div>
    )
  }

  const first = all[all.length - 1]
  const types = Object.keys(RECORD_TYPES).filter((k) => counts[k])

  return (
    <div className="mx-auto max-w-[1200px] px-3 pt-4 pb-10 sm:px-4 lg:px-6 lg:pt-6">
      <PageHeader
        eyebrow={<span className="font-mono normal-case">{patient.id}</span>}
        title={user.isFamily ? L(`${patient.name.en}’s records`, `${patient.name.bn}-এর রেকর্ড`) : L('My health records', 'আমার স্বাস্থ্য রেকর্ড')}
        subtitle={first ? L(`${all.length} records since ${first.date.slice(0, 4)}, from every doctor and lab in one place`, `${digits(first.date.slice(0, 4))} সাল থেকে ${n(all.length)}টি রেকর্ড, সব ডাক্তার ও ল্যাবের, এক জায়গায়`) : null}
        actions={
          <>
            <Button variant="secondary" icon={Share2} to="/share" className="max-sm:hidden">{L('Share with doctor', 'ডাক্তারকে দেখান')}</Button>
            <Button icon={Plus} to="/records/new">{L('Add', 'যোগ করুন')}</Button>
          </>
        }
      />

      <div className="mt-4 space-y-3">
        <MemberSwitch />
        {patient.allergies?.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-alert-100 bg-alert-50 px-4 py-3 text-[13.5px] text-alert-800">
            <TriangleAlert className="size-[18px] shrink-0" />
            <b>{L('Allergy', 'অ্যালার্জি')}:</b>
            {patient.allergies.map((a) => <span key={a.id} className="font-semibold">{t(a.substance)}</span>)}
            {patient.conditions?.filter((c) => c.status === 'active').map((c) => (
              <Badge key={c.id} tone="ink" className="bg-canvas">{t(c.name)}</Badge>
            ))}
            <Link to="/health" className="ml-auto flex items-center gap-1 font-semibold text-brand-700 hover:underline"><Sparkles className="size-4" />{L('AI summary', 'এআই সারাংশ')}</Link>
          </div>
        )}
      </div>

      <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <div className="min-w-0">
          <div className="card overflow-hidden">
            <div className="space-y-3 border-b border-ink-100 p-3">
              <label className="relative block">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2 text-ink-400" />
                <input value={q} onChange={(e) => setQ(e.target.value)} className="field pl-10" placeholder={L('Search medicine, test, doctor…', 'ওষুধ, পরীক্ষা, ডাক্তার খুঁজুন…')} />
                {q && <button onClick={() => setQ('')} aria-label="Clear" className="absolute top-1/2 right-3 -translate-y-1/2 text-ink-400 hover:text-ink-700"><X className="size-4" /></button>}
              </label>
              <div className="scroll-x -mx-2 gap-2.5 px-2 py-2">
                <Chip active={type === 'all'} onClick={() => setType('all')} count={all.length}>{L('All', 'সব')}</Chip>
                {types.map((k) => <Chip key={k} active={type === k} onClick={() => setType(k)} count={counts[k]}>{t(RECORD_TYPES[k])}</Chip>)}
              </div>
            </div>
            {list.length === 0 ? (
              <EmptyState icon={FolderOpen} title={L('Nothing found', 'কিছু পাওয়া যায়নি')} body={L('Try another word or filter.', 'অন্য শব্দ বা ফিল্টার দিয়ে চেষ্টা করুন।')} />
            ) : (
              <div className="p-2 lg:max-h-[calc(100vh-290px)] lg:overflow-y-auto">
                {years.map((g) => (
                  <section key={g.year}>
                    <p className="sticky top-0 z-10 bg-canvas/95 px-3 pt-3 pb-1 text-[12px] font-bold tracking-wider text-ink-400 backdrop-blur">{digits(g.year)} · {L(`${g.items.length} records`, `${n(g.items.length)}টি`)}</p>
                    {g.items.map((r) => (
                      <RecordRow key={r.id} record={r} patient={patient} to={`/records/${r.id}`} active={desktop && selected?.id === r.id} />
                    ))}
                  </section>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="hidden min-w-0 lg:block">
          <div className="sticky top-[88px]">
            {selected ? <RecordDetail record={selected} patient={patient} embedded /> : <div className="card"><EmptyState icon={FolderOpen} title={L('Select a record', 'একটি রেকর্ড বেছে নিন')} /></div>}
          </div>
        </div>
      </div>
    </div>
  )
}

export function RecordDetail({ record, patient, embedded }) {
  const { db, update } = useData()
  const { L, t, dateTime } = useLang()
  const { toast, confirm } = useToast()
  const navigate = useNavigate()
  const [showHistory, setShowHistory] = useState(false)
  const [reporting, setReporting] = useState(false)

  if (!record || record.patientId !== patient.id) {
    return (
      <div className="card">
        <EmptyState icon={FolderOpen} title={L('Record not found', 'রেকর্ড পাওয়া যায়নি')} body={L('It may have been deleted, or it belongs to another family member.', 'হয়তো মুছে ফেলা হয়েছে, বা পরিবারের অন্য সদস্যের।')} action={<Button variant="secondary" to="/records">{L('All records', 'সব রেকর্ড')}</Button>} />
      </div>
    )
  }

  const own = isSelfAdded(record)
  const mistakes = db.corrections.filter((c) => c.recordId === record.id)
  const toggleHidden = () => {
    update((draft, now) => setHidden(draft, now, record.id, !record.hidden))
    toast(record.hidden ? L('Doctors can see it again', 'ডাক্তার আবার দেখতে পাবেন') : L('Hidden from doctors', 'ডাক্তারের কাছ থেকে লুকানো হয়েছে'), {
      body: record.hidden ? null : L('They will see only “1 record hidden”. Allergies are never hidden.', 'তারা শুধু “১টি রেকর্ড লুকানো” দেখবেন। অ্যালার্জি কখনো লুকানো যায় না।'),
    })
  }
  const onDelete = async () => {
    const ok = await confirm({
      title: L('Delete this record?', 'রেকর্ডটি মুছবেন?'),
      body: L('You added this yourself. You can undo for a few seconds.', 'এটি আপনি নিজে যোগ করেছেন। কয়েক সেকেন্ড পর্যন্ত ফিরিয়ে আনা যাবে।'),
      confirmLabel: L('Delete', 'মুছুন'),
      tone: 'danger',
    })
    if (!ok) return
    const res = update((draft, now) => deleteRecord(draft, now, record.id))
    navigate('/records', { replace: true })
    if (res) {
      toast(L('Record deleted', 'রেকর্ড মুছে ফেলা হয়েছে'), {
        duration: 7000,
        action: { label: L('Undo', 'ফিরিয়ে আনুন'), onClick: () => { update((draft) => restoreRecord(draft, res)); toast(L('Record restored', 'রেকর্ড ফিরে এসেছে')) } },
      })
    }
  }

  return (
    <article className={cn('card overflow-hidden', embedded && 'lg:max-h-[calc(100vh-110px)] lg:overflow-y-auto')}>
      <div className="no-print flex items-center gap-1 border-b border-ink-100 px-3 py-2">
        {!embedded && <IconButton icon={X} label={L('Close', 'বন্ধ')} onClick={() => navigate('/records')} />}
        <div className="flex-1" />
        <Button size="sm" variant="ghost" icon={record.hidden ? Eye : EyeOff} onClick={toggleHidden}>{record.hidden ? L('Show to doctors', 'ডাক্তারকে দেখান') : L('Hide', 'লুকান')}</Button>
        <Button size="sm" variant="ghost" icon={Printer} onClick={() => window.print()}>{L('Print', 'প্রিন্ট')}</Button>
        {own
          ? <Button size="sm" variant="ghost" icon={Trash2} className="!text-alert-700" onClick={onDelete}>{L('Delete', 'মুছুন')}</Button>
          : <Button size="sm" variant="ghost" icon={Flag} onClick={() => setReporting(true)}>{L('Mistake?', 'ভুল আছে?')}</Button>}
      </div>
      <div className="space-y-5 p-4 sm:p-5">
        <RecordHeader record={record} />
        {record.hidden && <InfoNote icon={EyeOff} tone="honey">{L('Hidden: doctors see only that one record is hidden.', 'লুকানো: ডাক্তার শুধু জানবেন একটি রেকর্ড লুকানো আছে।')}</InfoNote>}
        {mistakes.map((c) => (
          <div key={c.id} className="inset flex flex-wrap items-center gap-2 px-4 py-3 text-[14px]">
            <Flag className="size-4 shrink-0 text-ink-500" /><span className="min-w-0 flex-1">{c.text}{c.reply && <span className="block text-ink-500">{L('Reply', 'উত্তর')}: {c.reply}</span>}</span><MistakeStatus status={c.status} />
          </div>
        ))}
        {record.editedAt && (
          <InfoNote icon={History} tone="azure">
            {L(`Updated by the doctor on ${dateTime(record.editedAt)}.`, `ডাক্তার ${dateTime(record.editedAt)}-এ হালনাগাদ করেছেন।`)}{' '}
            {record.history?.length > 0 && <button className="font-semibold underline" onClick={() => setShowHistory((v) => !v)}>{showHistory ? L('Hide earlier version', 'আগের সংস্করণ লুকান') : L('See earlier version', 'আগের সংস্করণ দেখুন')}</button>}
          </InfoNote>
        )}
        {showHistory && record.history?.length > 0 && (
          <div className="rounded-2xl border border-dashed border-ink-300 p-3 opacity-80">
            <p className="eyebrow mb-2">{L('Earlier version', 'আগের সংস্করণ')}</p>
            <RecordBody record={{ ...record, ...record.history[record.history.length - 1], editedAt: null }} patient={patient} />
          </div>
        )}
        <RecordBody record={record} patient={patient} />
        {record.attachment && (
          <a href={record.attachment} target="_blank" rel="noreferrer" className="block overflow-hidden inset rounded-2xl">
            <img src={record.attachment} alt={L('Attached report', 'সংযুক্ত রিপোর্ট')} className="max-h-96 w-full object-contain" />
          </a>
        )}
        <p className="text-[12px] text-ink-400">{L('Record ID', 'রেকর্ড আইডি')}: <span className="font-mono">{record.id}</span> · {t(RECORD_TYPES[record.type])}</p>
      </div>
      {reporting && <MistakeModal record={record} onClose={() => setReporting(false)} />}
    </article>
  )
}
