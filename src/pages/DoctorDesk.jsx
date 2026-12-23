import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { BellRing, ChevronRight, KeyRound, Megaphone, PhoneCall, Users, Clock, CircleCheck, FileText, ShieldCheck, Siren } from 'lucide-react'
import Gate from '../components/Gate.jsx'
import { Avatar, Badge, Button, EmptyState, InfoNote, PageHeader, Ring, SectionTitle, Stat } from '../components/ui.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useData } from '../lib/store.jsx'
import { useLang } from '../lib/i18n.jsx'
import { useToast } from '../lib/toast.jsx'
import { useDocumentTitle, useNow } from '../lib/hooks.js'
import { getPatient, grantIsLive, liveGrantFor, liveGrantsOfDoctor } from '../lib/selectors.js'
import { callNext, generateShare, redeemShare, requestAccess } from '../lib/actions.js'
import { cn, digitsOnly, MIN, normalizePid } from '../lib/utils.js'
import { patientAge } from '../lib/format.js'

export default function DoctorDeskPage() {
  return <Gate role="doctor"><DoctorDesk /></Gate>
}

function DoctorDesk() {
  const { db, update } = useData()
  const { user } = useAuth()
  const { L, t, n, dur, time } = useLang()
  const { toast } = useToast()
  const now = useNow(15000)
  useDocumentTitle(L('My patients', 'আমার রোগী'))
  const q = db.queue[user.id]
  const items = q?.items || []
  const serving = items.find((i) => i.status === 'serving')
  const waiting = items.filter((i) => i.status === 'waiting')
  const done = items.filter((i) => i.status === 'done')
  const grants = liveGrantsOfDoctor(db, user.id, now)

  const recent = []
  for (const l of [...db.accessLog].sort((a, b) => b.at.localeCompare(a.at))) {
    if (l.actor.kind === 'doctor' && l.actor.id === user.id && !recent.some((r) => r.patientId === l.patientId)) recent.push(l)
    if (recent.length >= 6) break
  }

  const ask = (pid) => {
    update((d, at) => requestAccess(d, at, { doctorId: user.id, patientId: pid }))
    toast(L('Request sent to the patient’s phone', 'রোগীর ফোনে অনুরোধ পাঠানো হয়েছে'), { body: L('They’ll share a one-time code with you.', 'তিনি আপনাকে একটি এককালীন কোড দেবেন।') })
  }

  return (
    <div className="mx-auto max-w-[1200px] px-3 pt-4 pb-16 sm:px-4 lg:px-6 lg:pt-6">
      <PageHeader
        eyebrow={L('Chamber today', 'আজকের চেম্বার')}
        title={t(user.doctor.name)}
        actions={<Button icon={KeyRound} to="/open">{L('Open a record', 'রেকর্ড খুলুন')}</Button>}
      />

      <div className="mt-5 grid grid-cols-3 gap-3">
        <Stat label={L('Now serving', 'এখন চলছে')} value={q ? `#${n(q.serving)}` : '—'} icon={Megaphone} />
        <Stat label={L('Waiting', 'অপেক্ষায়')} value={n(waiting.length)} icon={Users} tone="pink" />
        <Stat label={L('Seen today', 'আজ দেখেছেন')} value={n(done.length)} icon={CircleCheck} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="card min-w-0 overflow-hidden">
          <div className="flex items-center gap-3 border-b border-ink-100 p-4">
            <div className="min-w-0 flex-1">
              <h2 className="text-[16px] font-bold text-ink-900">{L('Today’s serial', 'আজকের সিরিয়াল')}</h2>
            </div>
            <Button
              icon={PhoneCall}
              disabled={!waiting.length}
              onClick={() => {
                const next = update((d) => callNext(d, user.id))
                if (next) toast(L(`Calling #${next.serial}: ${next.name.en}`, `#${n(next.serial)} ডাকা হচ্ছে: ${next.name.bn}`), { tone: 'info' })
              }}
            >
              {L('Call next', 'পরের জন')}
            </Button>
          </div>
          {!items.length ? <EmptyState icon={Users} title={L('No serial today', 'আজ কোনো সিরিয়াল নেই')} /> : (
            <ul className="divide-y divide-ink-100">
              {[serving, ...waiting, ...done].filter(Boolean).map((it) => {
                const grant = it.patientId ? liveGrantFor(db, user.id, it.patientId, now) : null
                const pending = it.patientId && !grant && db.notifications.some((x) => x.link?.includes(`for=${user.id}&member=${it.patientId}`) && !x.read)
                return (
                  <li key={it.serial} className={cn('flex flex-wrap items-center gap-3 px-4 py-3', it.status === 'serving' && 'shadow-inset', it.status === 'done' && 'opacity-55')}>
                    <span className={cn('num grid size-10 shrink-0 place-items-center rounded-xl text-[15px] font-bold', it.status === 'serving' ? 'text-brand-700 shadow-inset' : 'text-ink-700 shadow-card')}>{n(it.serial)}</span>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 text-[14.5px] font-semibold text-ink-900">
                        {t(it.name)}
                        <span className="text-[12.5px] font-normal text-ink-500">{it.sex === 'M' ? L('M', 'পু') : L('F', 'ম')}, {n(it.age)}</span>
                        {it.status === 'serving' && <Badge size="xs" tone="brand" solid>{L('In chamber', 'চেম্বারে')}</Badge>}
                        {it.patientId && <Badge size="xs" tone="mint" icon={ShieldCheck}>Viora</Badge>}
                      </p>
                      <p className="text-[13px] text-ink-500">{t(it.reason)} · {time(it.booked)}</p>
                      {it.vitals && <p className="num text-[13px] font-semibold text-ink-700">{[it.vitals.bp && `BP ${it.vitals.bp}`, it.vitals.weight && `${it.vitals.weight} kg`, it.vitals.temp && `${it.vitals.temp}°F`].filter(Boolean).join(' · ')}</p>}
                    </div>
                    {it.status !== 'done' && it.patientId && (
                      grant ? (
                        <Button size="sm" icon={FileText} to={`/chart/${it.patientId}`}>{L('Open chart', 'চার্ট খুলুন')}</Button>
                      ) : (
                        <div className="flex gap-1.5">
                          <Button size="sm" variant={pending ? 'soft' : 'secondary'} icon={BellRing} onClick={() => ask(it.patientId)}>{pending ? L('Asked', 'চাওয়া হয়েছে') : L('Ask for code', 'কোড চান')}</Button>
                          <Button size="sm" variant="ghost" icon={KeyRound} to={`/open?pid=${it.patientId}`}>{L('Enter', 'দিন')}</Button>
                        </div>
                      )
                    )}
                    {it.status === 'done' && <CircleCheck className="size-5 text-mint-600" />}
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <div className="min-w-0 space-y-5">
          <section className="card p-4">
            <SectionTitle title={L('Records open to you', 'আপনার জন্য খোলা রেকর্ড')} />
            {!grants.length ? <p className="text-[13.5px] text-ink-500">{L('None right now. A patient’s code gives you time-limited access.', 'এখন কোনোটি নেই। রোগীর কোডে নির্দিষ্ট সময়ের জন্য অ্যাক্সেস পান।')}</p> : (
              <div className="space-y-2">
                {grants.map((g) => {
                  const p = getPatient(db, g.patientId)
                  const left = new Date(g.expiresAt).getTime() - now
                  const total = new Date(g.expiresAt).getTime() - new Date(g.grantedAt).getTime()
                  return (
                    <Link key={g.id} to={`/chart/${p.id}`} className="flex items-center gap-3 button rounded-2xl p-3">
                      <Ring value={left / total} size={46} stroke={4} tone={left < 5 * MIN ? 'alert' : 'mint'}><Avatar src={p.photo} name={p.name.en} size={34} /></Ring>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-bold text-ink-900">{t(p.name)}</p>
                        <p className="text-[12.5px] text-ink-500">{L(`${dur(left / MIN)} left`, `${dur(left / MIN)} বাকি`)}</p>
                      </div>
                      <ChevronRight className="size-4 text-ink-400" />
                    </Link>
                  )
                })}
              </div>
            )}
          </section>
          <section className="card p-4">
            <SectionTitle title={L('Recent patients', 'সাম্প্রতিক রোগী')} />
            <ul className="space-y-1">
              {recent.map((l) => {
                const p = getPatient(db, l.patientId)
                if (!p) return null
                const live = db.grants.some((g) => g.patientId === p.id && g.actor.id === user.id && grantIsLive(g, now))
                return (
                  <li key={l.id}>
                    <Link to={live ? `/chart/${p.id}` : `/open?pid=${p.id}`} className="flex items-center gap-3 rounded-xl p-2 hover:bg-ink-50">
                      <Avatar src={p.photo} name={p.name.en} size={36} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-semibold text-ink-900">{t(p.name)}</p>
                        <p className="text-[12px] text-ink-500"><span className="font-mono">{p.id}</span> · {patientAge(p.dob, now)}{L('y', ' ব.')}</p>
                      </div>
                      {live ? <Badge size="xs" tone="mint">{L('Open', 'খোলা')}</Badge> : <Badge size="xs" tone="ink" icon={Clock}>{L('Locked', 'বন্ধ')}</Badge>}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// /open: patient ID + one-time code
// ---------------------------------------------------------------------------
export function OpenRecordPage() {
  return <Gate role="doctor"><OpenRecord /></Gate>
}

const ERR = {
  'no-patient': { en: 'No patient with this Viora ID.', bn: 'এই আইডিতে কোনো রোগী নেই।' },
  'wrong-code': { en: 'That code doesn’t match. Ask the patient to check it.', bn: 'কোড মেলেনি। রোগীকে আবার দেখতে বলুন।' },
  used: { en: 'This code was already used. Ask for a new one.', bn: 'এই কোড ব্যবহার হয়ে গেছে। নতুন কোড চান।' },
  cancelled: { en: 'The patient cancelled this code.', bn: 'রোগী কোডটি বাতিল করেছেন।' },
  locked: { en: 'Too many wrong codes. Locked for 15 minutes.', bn: 'অনেকবার ভুল কোড। ১৫ মিনিটের জন্য বন্ধ।' },
  expired: { en: 'The code expired (codes last 5 minutes). Ask for a new one.', bn: 'কোডের মেয়াদ শেষ (৫ মিনিট)। নতুন কোড চান।' },
}

function OpenRecord() {
  const { db, update } = useData()
  const { user } = useAuth()
  const { L, t, digits } = useLang()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [pid, setPid] = useState(params.get('pid') || '')
  const [code, setCode] = useState(digitsOnly(params.get('code')).slice(0, 6))
  const [error, setError] = useState(null)
  const [left, setLeft] = useState(null)
  const [busy, setBusy] = useState(false)
  useDocumentTitle(L('Open a record', 'রেকর্ড খুলুন'))
  const id = normalizePid(pid)
  const known = getPatient(db, id)

  const submit = (e) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    setTimeout(() => {
      const res = update((d, at) => redeemShare(d, at, { patientId: id, code, doctorId: user.id }))
      setBusy(false)
      setLeft(res.left)
      if (!res.ok) { setCode(''); return setError(res.error) }
      toast(L('Record opened', 'রেকর্ড খোলা হয়েছে'))
      navigate(`/chart/${id}`)
    }, 500)
  }
  const simulate = () => {
    if (!known) return setError('no-patient')
    const s = update((d, at) => generateShare(d, at, { patientId: id, minutes: 30, forDoctorId: user.id }))
    setCode(s.code)
    setError(null)
    toast(L(`${known.name.en.split(' ')[0]} shared a code`, `${known.name.bn.split(' ')[0]} একটি কোড দিয়েছেন`), { tone: 'info', body: L('Demo: as if read out from the patient’s phone.', 'ডেমো: যেন রোগীর ফোন থেকে বলা হলো।') })
  }

  return (
    <div className="mx-auto max-w-lg px-3 pt-4 pb-16 sm:px-4 lg:pt-10">
      <PageHeader back="/doctor" title={L('Open a patient’s record', 'রোগীর রেকর্ড খুলুন')} subtitle={L('Ask for their Viora ID and the 6-digit code on their phone.', 'রোগীর ভায়োরা আইডি ও ফোনের ৬ সংখ্যার কোড চেয়ে নিন।')} />
      <form onSubmit={submit} className="card mt-5 space-y-4 p-5">
        <div>
          <label className="label" htmlFor="pid">{L('Patient ID', 'রোগীর আইডি')}</label>
          <input id="pid" className="field font-mono text-[16px] tracking-wide uppercase" value={pid} onChange={(e) => setPid(e.target.value)} placeholder="VR-2049-1187" autoComplete="off" />
          {known && <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-mint-700"><ShieldCheck className="size-4" />{t(known.name).split(' ')[0]} {t(known.name).split(' ').slice(1).map((w) => `${w[0]}.`).join(' ')} · {L('verified by NID', 'এনআইডি যাচাইকৃত')}</p>}
        </div>
        <div>
          <label className="label" htmlFor="otp">{L('One-time code', 'এককালীন কোড')}</label>
          <input
            id="otp" inputMode="numeric" maxLength={6} autoComplete="one-time-code"
            className={cn('field text-center font-mono text-[28px] font-bold tracking-[0.5em]', error && 'border-alert-400')}
            value={digits(code)} onChange={(e) => setCode(digitsOnly(e.target.value).slice(0, 6))} placeholder="••••••"
          />
        </div>
        {error && <InfoNote tone="alert">{t(ERR[error])}{error === 'wrong-code' && left ? ` ${L(`${left} tries left.`, `আর ${digits(left)} বার চেষ্টা করা যাবে।`)}` : ''}</InfoNote>}
        <Button type="submit" block size="lg" loading={busy} disabled={!known || code.length !== 6} icon={KeyRound}>{L('Open record', 'রেকর্ড খুলুন')}</Button>
        <div className="inset rounded-xl p-3 text-[13px] text-ink-600">
          <p className="font-semibold text-ink-800">{L('Demo', 'ডেমো')}</p>
          <p className="mt-0.5">{L('Try Rahim Uddin: VR-2049-1187. First code of a fresh demo is 482913.', 'রহিম উদ্দিন দিয়ে দেখুন: VR-2049-1187। নতুন ডেমোতে প্রথম কোড ৪৮২৯১৩।')}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {!pid && <Button size="xs" variant="secondary" onClick={() => setPid('VR-2049-1187')}>{L('Fill Rahim’s ID', 'রহিমের আইডি দিন')}</Button>}
            <Button size="xs" variant="secondary" disabled={!known} onClick={simulate}>{L('Patient shares a code', 'রোগী কোড দিচ্ছেন')}</Button>
          </div>
        </div>
      </form>
      <Link to={`/emergency-access${known ? `?pid=${id}` : ''}`} className="card mt-6 flex items-center gap-4 p-5">
        <span className="chip chip--pink"><Siren className="size-5 text-alert-700" /></span>
        <span className="min-w-0 flex-1"><span className="block text-[15.5px] font-semibold text-ink-900">{L('Patient cannot give a code?', 'রোগী কোড দিতে পারছেন না?')}</span><span className="block text-[13.5px] text-ink-500">{L('Emergency access, with a written reason', 'জরুরি অ্যাক্সেস, লিখিত কারণসহ')}</span></span>
        <ChevronRight className="size-5 text-ink-400" />
      </Link>
    </div>
  )
}
