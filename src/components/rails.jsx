import { useMemo } from 'react'
import { Link } from 'react-router'
import {
  BadgeCheck, BadgePercent, Building2, CalendarCheck, ChevronRight, CircleCheck, FileText, HeartPulse, KeyRound, MapPin,
  Phone, Pill, Plus, Search, Siren, Sparkles, Stethoscope, Syringe, Users, ClipboardList, CloudUpload, Megaphone, ShieldCheck,
} from 'lucide-react'
import MapView from './MapView.jsx'
import { ActorAvatar, Avatar, Badge, Button } from './ui.jsx'
import { useData } from '../lib/store.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useLang } from '../lib/i18n.jsx'
import { useToast } from '../lib/toast.jsx'
import { useNow } from '../lib/hooks.js'
import {
  actorInfo, discountPct, facilityTypeLabel, followerCount, getFacility, isFollowing, liveGrantsOfPatient, liveOffers,
  specialtyLabel, userKey, withDistance, ratingOf, campaignStats,
} from '../lib/selectors.js'
import { toggleFollow, toggleMedTaken } from '../lib/actions.js'
import { snapshotWithDb } from '../lib/ai.js'
import { TIMINGS, HOME_LOCATION, LAB_TESTS } from '../data/catalog.js'
import { cn, isoDate, openState } from '../lib/utils.js'
import { DEMO_ACCOUNTS } from '../data/seed.js'

export function GuestIntro({ className }) {
  const { L } = useLang()
  const { openLogin } = useAuth()
  return (
    <div className={cn('brand-gradient relative overflow-hidden rounded-2xl text-white', className)}>
      <div className="dot-grid absolute inset-0" />
      <div className="relative p-5">
        <img src="/brand/viora-wordmark-white.png" alt="Viora" className="h-7" />
        <h1 className="mt-4 text-[22px] leading-tight font-extrabold tracking-tight">{L('Your health history, in one place, for life.', 'আপনার সারা জীবনের স্বাস্থ্য-ইতিহাস, এক জায়গায়।')}</h1>
        <ul className="mt-3 space-y-1.5 text-[13.5px] text-white/85">
          <li className="flex gap-2"><BadgeCheck className="mt-0.5 size-4 shrink-0 text-mint-300" />{L('One Health ID from your NID', 'এনআইডি দিয়ে একটি হেলথ আইডি')}</li>
          <li className="flex gap-2"><KeyRound className="mt-0.5 size-4 shrink-0 text-mint-300" />{L('Doctors see it only with your code', 'আপনার কোড ছাড়া ডাক্তার দেখতে পারেন না')}</li>
          <li className="flex gap-2"><Sparkles className="mt-0.5 size-4 shrink-0 text-mint-300" />{L('AI summary and allergy alerts', 'এআই সারাংশ ও অ্যালার্জি সতর্কতা')}</li>
        </ul>
        <div className="mt-5 flex gap-2">
          <Button variant="white" size="sm" to="/register">{L('Create Health ID', 'হেলথ আইডি খুলুন')}</Button>
          <Button size="sm" className="border border-white/40 bg-white/10 hover:bg-white/20" onClick={() => openLogin()}>{L('Log in', 'লগইন')}</Button>
        </div>
      </div>
    </div>
  )
}

export function DemoAccounts({ className }) {
  const { L } = useLang()
  const { openLogin } = useAuth()
  const roles = [
    { role: 'patient', icon: HeartPulse, label: L('Patient', 'রোগী'), tone: 'bg-brand-50 text-brand-700' },
    { role: 'doctor', icon: Stethoscope, label: L('Doctor', 'ডাক্তার'), tone: 'bg-azure-50 text-azure-700' },
    { role: 'facility', icon: Building2, label: L('Hospital', 'হাসপাতাল'), tone: 'bg-honey-50 text-honey-700' },
  ]
  return (
    <div className={cn('card p-4', className)}>
      <p className="text-[14px] font-bold text-ink-900">{L('Try a demo account', 'ডেমো অ্যাকাউন্টে দেখুন')}</p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {roles.map((r) => (
          <button key={r.role} onClick={() => openLogin({ role: r.role })} className="flex flex-col items-center gap-1.5 rounded-xl border border-ink-150 py-3 text-[12.5px] font-semibold text-ink-700 transition hover:bg-ink-50">
            <span className={cn('grid size-9 place-items-center rounded-xl', r.tone)}><r.icon className="size-[18px]" /></span>
            {r.label}
          </button>
        ))}
      </div>
      <p className="mt-3 font-mono text-[11px] leading-relaxed text-ink-500">
        {DEMO_ACCOUNTS.patient.id} / {DEMO_ACCOUNTS.patient.password}<br />
        {DEMO_ACCOUNTS.doctor.id} / {DEMO_ACCOUNTS.doctor.password}<br />
        {DEMO_ACCOUNTS.facility.id} / {DEMO_ACCOUNTS.facility.password}
      </p>
    </div>
  )
}

export function usePatientToday() {
  const { db } = useData()
  const { user } = useAuth()
  const now = useNow(30000)
  return useMemo(() => {
    if (user?.role !== 'patient') return null
    const snap = snapshotWithDb(db, user.patient.id, now)
    const today = isoDate(now)
    const taken = db.medLog[user.patient.id]?.[today] || []
    const appt = db.appointments.filter((a) => user.members.some((m) => m.id === a.patientId) && a.date >= today && a.status === 'booked').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0]
    const q = appt?.doctorId ? db.queue[appt.doctorId] : null
    return { snap, taken, today, appt, serving: q && q.date === appt.date ? q.serving : null, now }
  }, [db, user, now])
}

export function TodayPanel({ className }) {
  const { L, t, date, time, n } = useLang()
  const { db, update } = useData()
  const { user } = useAuth()
  const data = usePatientToday()
  if (!data) return null
  const { snap, taken, today, appt, serving, now } = data
  const doc = appt?.doctorId ? db.doctors.find((d) => d.id === appt.doctorId) : null
  const hourNow = new Date(now).getHours() * 60 + new Date(now).getMinutes()
  const meds = snap.currentMeds.filter((m) => TIMINGS[m.timing]?.at && m.timing !== 'weekly')
  return (
    <div className={cn('card overflow-hidden', className)}>
      {appt && (
        <Link to="/me" className="flex items-center gap-3 border-b border-ink-100 bg-azure-50/60 p-4 hover:bg-azure-50">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white text-azure-700 shadow-card"><CalendarCheck className="size-5" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-semibold text-azure-700">{appt.date === today ? L('Today', 'আজ') : date(appt.date, 'weekday')} · {time(appt.time)}</p>
            <p className="truncate text-[14px] font-bold text-ink-900">{doc ? t(doc.name) : t(getFacility(db, appt.facilityId)?.name)}</p>
            {appt.serial && <p className="text-[12.5px] text-ink-600">{L('Your serial', 'আপনার সিরিয়াল')} <b>#{n(appt.serial)}</b>{serving ? <> · {L('now serving', 'এখন চলছে')} <b>#{n(serving)}</b></> : null}</p>}
          </div>
          <ChevronRight className="size-5 text-ink-300" />
        </Link>
      )}
      <div className="p-4">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 text-[14px] font-bold text-ink-900"><Pill className="size-4 text-brand-600" /> {L('Today’s medicines', 'আজকের ওষুধ')}</p>
          <span className="num text-[12.5px] font-semibold text-ink-500">{n(meds.filter((m) => taken.includes(m.drug)).length)}/{n(meds.length)}</span>
        </div>
        {meds.length === 0 ? (
          <p className="mt-2 text-[13px] text-ink-500">{L('No daily medicines.', 'নিয়মিত কোনো ওষুধ নেই।')}</p>
        ) : (
          <ul className="mt-2 space-y-1">
            {meds.map((m) => {
              const done = taken.includes(m.drug)
              const at = TIMINGS[m.timing].at
              const [h, mm] = at.split(':').map(Number)
              const late = !done && hourNow > h * 60 + mm + 30
              return (
                <li key={m.drug}>
                  <button onClick={() => update((draft) => toggleMedTaken(draft, user.patient.id, today, m.drug))} className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-ink-50">
                    <span className={cn('grid size-6 shrink-0 place-items-center rounded-full border-2 transition', done ? 'border-mint-500 bg-mint-500 text-white' : late ? 'border-honey-400' : 'border-ink-300')}>{done && <CircleCheck className="size-4" />}</span>
                    <span className="min-w-0 flex-1">
                      <span className={cn('block truncate text-[13.5px] font-semibold', done ? 'text-ink-400 line-through' : 'text-ink-800')}>{m.drug} {m.strength}</span>
                      <span className={cn('block text-[12px]', late ? 'font-semibold text-honey-700' : 'text-ink-500')}>{time(at)} · {t(TIMINGS[m.timing])}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
      {snap.due.length > 0 && (
        <div className="border-t border-ink-100 px-4 py-3">
          {snap.due.slice(0, 2).map((d) => (
            <p key={d.recordId + (d.test || '')} className="flex items-center gap-2 py-0.5 text-[12.5px] text-ink-600">
              <Syringe className="size-3.5 shrink-0 text-iris-600" />
              <span className="truncate">{d.kind === 'vaccine' ? t(d.title) : t(LAB_TESTS[d.test].name)} · <b className={d.overdue ? 'text-alert-600' : 'text-ink-800'}>{d.overdue ? L('overdue', 'বাকি') : L('due', 'সময় হয়েছে')}</b></span>
            </p>
          ))}
        </div>
      )}
    </div>
  )
}

export function ProfileCard() {
  const { L, t, n } = useLang()
  const { db } = useData()
  const { user } = useAuth()
  const now = useNow(30000)
  if (!user) return null
  const id = user.role === 'patient' ? user.account.id : user.id
  const info = actorInfo(db, { kind: user.role, id })
  let stats
  let actions
  if (user.role === 'patient') {
    const p = user.patient
    const recs = db.records.filter((r) => r.patientId === p.id).length
    const live = liveGrantsOfPatient(db, [p.id], now).length
    stats = [[L('Records', 'রেকর্ড'), n(recs), '/records'], [L('Family', 'পরিবার'), n(user.members.length - 1), '/me'], [L('Doctors with access', 'অ্যাক্সেসে ডাক্তার'), n(live), '/share']]
    actions = (
      <div className="grid grid-cols-3 gap-1 border-t border-ink-100 p-2">
        {[[FileText, L('Records', 'রেকর্ড'), '/records'], [Sparkles, L('Ask AI', 'এআই'), '/health'], [KeyRound, L('Share', 'শেয়ার'), '/share']].map(([Icon, label, to]) => (
          <Link key={to} to={to} className="flex flex-col items-center gap-1 rounded-xl py-2 text-[12px] font-semibold text-ink-600 hover:bg-ink-50"><Icon className="size-[18px] text-brand-600" />{label}</Link>
        ))}
      </div>
    )
  } else if (user.role === 'doctor') {
    const q = db.queue[user.id]
    const waiting = q ? q.items.filter((i) => i.status === 'waiting').length : 0
    stats = [[L('Followers', 'ফলোয়ার'), n(followerCount(db, 'doctor', user.id)), `/doctor/${user.id}`], [L('Waiting today', 'আজ অপেক্ষায়'), n(waiting), '/doctor'], [L('Now serving', 'এখন চলছে'), q ? `#${n(q.serving)}` : '—', '/doctor']]
    actions = <div className="flex gap-2 border-t border-ink-100 p-3"><Button size="sm" block to="/doctor" icon={Users}>{L('Queue', 'সিরিয়াল')}</Button><Button size="sm" variant="secondary" block to="/open" icon={KeyRound}>{L('Open record', 'রেকর্ড খুলুন')}</Button></div>
  } else {
    const ups = db.uploads.filter((u) => u.facilityId === user.id)
    const offers = db.offers.filter((o) => o.facilityId === user.id && o.status === 'active')
    stats = [[L('Waiting results', 'রিপোর্ট বাকি'), n(ups.filter((u) => u.status === 'waiting').length), '/lab'], [L('Live offers', 'চালু অফার'), n(offers.length), '/offers'], [L('Bookings', 'বুকিং'), n(offers.reduce((s, o) => s + o.bookings, 0)), '/offers']]
    actions = <div className="flex gap-2 border-t border-ink-100 p-3"><Button size="sm" block to="/lab/upload" icon={CloudUpload}>{L('Upload', 'আপলোড')}</Button><Button size="sm" variant="secondary" block to="/offers?new=1" icon={BadgePercent}>{L('Offer', 'অফার')}</Button></div>
  }
  return (
    <div className="card overflow-hidden">
      <div className="brand-gradient h-14" />
      <div className="-mt-8 px-4 pb-3">
        <ActorAvatar info={info} size={64} className="ring-4 ring-white" />
        <p className="mt-2 text-[16px] font-bold text-ink-900">{t(user.role === 'patient' ? user.account.name : info.name)}</p>
        <p className="text-[12.5px] text-ink-500">
          {user.role === 'patient' ? <span className="font-mono">{user.account.id}</span> : t(info.sub)}
        </p>
        {user.role === 'patient' && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {user.patient.blood && <Badge tone="alert">{L('Blood', 'রক্ত')} {user.patient.blood}</Badge>}
            {user.patient.allergies.map((a) => <Badge key={a.id} tone="alert" solid>{L('Allergy', 'অ্যালার্জি')}: {t(a.substance)}</Badge>)}
          </div>
        )}
      </div>
      <div className="border-t border-ink-100 py-1.5">
        {stats.map(([label, value, to]) => (
          <Link key={label} to={to} className="flex items-center justify-between px-4 py-1.5 text-[13px] hover:bg-ink-50">
            <span className="text-ink-500">{label}</span><span className="num font-bold text-brand-700">{value}</span>
          </Link>
        ))}
      </div>
      {actions}
    </div>
  )
}

export function NearbyCard({ className }) {
  const { L, t, n } = useLang()
  const { db } = useData()
  const now = useNow(60000)
  const list = useMemo(() => withDistance(db.facilities, HOME_LOCATION), [db.facilities])
  return (
    <div className={cn('card overflow-hidden', className)}>
      <div className="flex items-center justify-between px-4 pt-4 pb-3">
        <div>
          <p className="text-[15px] font-bold text-ink-900">{L('Nearby care', 'কাছের হাসপাতাল')}</p>
          <p className="flex items-center gap-1 text-[12.5px] text-ink-500"><MapPin className="size-3.5" /> {t(HOME_LOCATION.label)}</p>
        </div>
        <Button size="xs" variant="soft" to="/map">{L('Open map', 'ম্যাপ')}</Button>
      </div>
      <Link to="/map" className="block h-40 border-y border-ink-100">
        <MapView facilities={list.slice(0, 5)} you={HOME_LOCATION} interactive={false} now={now} />
      </Link>
      <ul className="divide-y divide-ink-100">
        {list.slice(0, 3).map((f) => {
          const st = openState(f, now)
          return (
            <li key={f.id}>
              <Link to={`/facility/${f.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-ink-50">
                <Avatar name={f.name.en} color={f.color} short={f.short} square size={36} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-semibold text-ink-900">{t(f.name)}</p>
                  <p className="text-[12px] text-ink-500">{t(facilityTypeLabel(f.type))} · {n(f.km.toFixed(1))} {L('km', 'কিমি')}</p>
                </div>
                <span className={cn('text-[11.5px] font-bold', st.open ? 'text-mint-700' : 'text-alert-600')}>{st.always ? '24/7' : st.open ? L('Open', 'খোলা') : L('Closed', 'বন্ধ')}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function OffersRail({ className, limit = 4 }) {
  const { L, t, money, n } = useLang()
  const { db } = useData()
  const now = useNow(60000)
  const offers = liveOffers(db, now).slice(0, limit)
  return (
    <div className={cn('card p-4', className)}>
      <div className="mb-2 flex items-center justify-between">
        <p className="flex items-center gap-2 text-[15px] font-bold text-ink-900"><BadgePercent className="size-[18px] text-coral-500" /> {L('Test offers', 'টেস্টে ছাড়')}</p>
        <Link to="/find?tab=tests" className="text-[12.5px] font-semibold text-brand-700 hover:underline">{L('All', 'সব')}</Link>
      </div>
      <ul className="space-y-1">
        {offers.map((o) => {
          const f = getFacility(db, o.facilityId)
          return (
            <li key={o.id}>
              <Link to={`/facility/${f.id}`} className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-ink-50">
                <Avatar name={f.name.en} color={f.color} short={f.short} square size={36} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-semibold text-ink-900">{t(o.title)}</p>
                  <p className="truncate text-[12px] text-ink-500">{t(f.name)}</p>
                </div>
                <div className="text-right">
                  <p className="num text-[13px] font-bold text-mint-700">{o.price === 0 ? L('Free', 'ফ্রি') : money(o.price)}</p>
                  {o.was > 0 && o.price > 0 && <p className="num text-[11px] font-semibold text-coral-600">-{n(discountPct(o))}%</p>}
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function OffersCarousel() {
  const { L, t, money, n } = useLang()
  const { db } = useData()
  const now = useNow(60000)
  const offers = liveOffers(db, now)
  return (
    <div className="card py-4">
      <div className="mb-3 flex items-center justify-between px-4">
        <p className="flex items-center gap-2 text-[15px] font-bold text-ink-900"><BadgePercent className="size-[18px] text-coral-500" /> {L('Test discounts this week', 'এই সপ্তাহের টেস্ট ছাড়')}</p>
        <Link to="/find?tab=tests" className="text-[12.5px] font-semibold text-brand-700 hover:underline">{L('See all', 'সব দেখুন')}</Link>
      </div>
      <div className="scroll-x px-4 scroll-px-4">
        {offers.map((o) => {
          const f = getFacility(db, o.facilityId)
          return (
            <Link key={o.id} to={`/facility/${f.id}`} className="w-[210px] shrink-0 snap-start overflow-hidden rounded-2xl border border-ink-150 bg-white transition hover:shadow-raised">
              <div className="relative h-24">
                <img src={o.image} alt="" className="size-full object-cover" loading="lazy" />
                <span className="absolute top-2 left-2 rounded-full bg-honey-300 px-2 py-0.5 text-[11px] font-extrabold text-ink-900">{o.price === 0 ? L('FREE', 'ফ্রি') : `-${n(discountPct(o))}%`}</span>
              </div>
              <div className="p-3">
                <p className="truncate text-[13.5px] font-bold text-ink-900">{t(o.title)}</p>
                <p className="truncate text-[12px] text-ink-500">{t(f.name)}</p>
                <p className="mt-1.5 text-[13px]"><span className="num font-extrabold text-mint-700">{o.price === 0 ? L('Free', 'ফ্রি') : money(o.price)}</span>{o.was > 0 && <span className="num ml-1.5 text-ink-400 line-through">{money(o.was)}</span>}</p>
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

export function SuggestedDoctors({ layout = 'list', className }) {
  const { L, t } = useLang()
  const { db, update } = useData()
  const { user, requireAuth } = useAuth()
  const { toast } = useToast()
  const me = user ? userKey(user.role, user.role === 'patient' ? user.account.id : user.id) : null
  const docs = db.doctors.filter((d) => d.photo && d.id !== user?.id && !(me && isFollowing(db, me, `doctor:${d.id}`))).slice(0, layout === 'list' ? 4 : 8)
  const follow = (d) => {
    if (!requireAuth({ reason: { en: `Log in to follow ${d.name.en}`, bn: `${d.name.bn}-কে ফলো করতে লগইন করুন` } })) return
    update((draft) => toggleFollow(draft, me, `doctor:${d.id}`))
    toast(L(`Following ${d.name.en}`, `${d.name.bn}-কে ফলো করছেন`))
  }
  if (!docs.length) return null
  if (layout === 'carousel') {
    return (
      <div className={cn('card py-4', className)}>
        <p className="mb-3 px-4 text-[15px] font-bold text-ink-900">{L('Doctors you may want to follow', 'যাদের ফলো করতে পারেন')}</p>
        <div className="scroll-x px-4 scroll-px-4">
          {docs.map((d) => {
            const r = ratingOf(db, 'doctor', d.id)
            return (
              <div key={d.id} className="flex w-[168px] shrink-0 snap-start flex-col items-center rounded-2xl border border-ink-150 p-3 text-center">
                <Link to={`/doctor/${d.id}`}><Avatar src={d.photo} name={d.name.en} size={72} verified /></Link>
                <Link to={`/doctor/${d.id}`} className="mt-2 line-clamp-1 text-[13.5px] font-bold text-ink-900 hover:underline">{t(d.name)}</Link>
                <p className="line-clamp-1 text-[12px] text-ink-500">{t(specialtyLabel(d.specialty))}</p>
                <p className="mt-0.5 text-[11.5px] text-ink-400">★ {r.avg.toFixed(1)}</p>
                <Button size="xs" variant="outline" className="mt-2.5 w-full" icon={Plus} onClick={() => follow(d)}>{L('Follow', 'ফলো')}</Button>
              </div>
            )
          })}
        </div>
      </div>
    )
  }
  return (
    <div className={cn('card p-4', className)}>
      <p className="mb-2 text-[15px] font-bold text-ink-900">{L('Doctors to follow', 'ফলো করুন')}</p>
      <ul className="space-y-3">
        {docs.map((d) => (
          <li key={d.id} className="flex items-center gap-3">
            <Link to={`/doctor/${d.id}`}><Avatar src={d.photo} name={d.name.en} size={42} verified /></Link>
            <div className="min-w-0 flex-1">
              <Link to={`/doctor/${d.id}`} className="block truncate text-[13.5px] font-bold text-ink-900 hover:underline">{t(d.name)}</Link>
              <p className="truncate text-[12px] text-ink-500">{t(specialtyLabel(d.specialty))} · {t(getFacility(db, d.facilityId)?.name)}</p>
            </div>
            <button onClick={() => follow(d)} className="grid size-8 shrink-0 place-items-center rounded-full border border-ink-300 text-ink-700 hover:bg-ink-50" aria-label="Follow"><Plus className="size-4" /></button>
          </li>
        ))}
      </ul>
      <Link to="/find" className="mt-3 flex items-center gap-1 text-[13px] font-semibold text-ink-600 hover:text-brand-700">{L('Find more doctors', 'আরও ডাক্তার খুঁজুন')} <ChevronRight className="size-4" /></Link>
    </div>
  )
}

export function QuickActions() {
  const { L } = useLang()
  const { user } = useAuth()
  const items =
    user?.role === 'patient'
      ? [[FileText, L('Records', 'রেকর্ড'), '/records', 'bg-brand-50 text-brand-700'], [KeyRound, L('Share code', 'কোড দিন'), '/share', 'bg-azure-50 text-azure-700'], [Sparkles, L('Ask AI', 'এআই'), '/health', 'bg-iris-50 text-iris-700'], [MapPin, L('Nearby', 'কাছাকাছি'), '/map', 'bg-mint-50 text-mint-700'], [Siren, L('Emergency', 'জরুরি'), '/emergency', 'bg-alert-50 text-alert-700']]
      : user?.role === 'doctor'
        ? [[Users, L('Queue', 'সিরিয়াল'), '/doctor', 'bg-azure-50 text-azure-700'], [KeyRound, L('Open record', 'রেকর্ড'), '/open', 'bg-brand-50 text-brand-700'], [Megaphone, L('Promote', 'প্রচার'), '/promote', 'bg-coral-50 text-coral-700'], [Search, L('Find', 'খুঁজুন'), '/find', 'bg-ink-100 text-ink-700']]
        : user?.role === 'facility'
          ? [[ClipboardList, L('Reports', 'রিপোর্ট'), '/lab', 'bg-honey-50 text-honey-700'], [CloudUpload, L('Upload', 'আপলোড'), '/lab/upload', 'bg-brand-50 text-brand-700'], [BadgePercent, L('Offers', 'অফার'), '/offers', 'bg-coral-50 text-coral-700'], [Megaphone, L('Promote', 'প্রচার'), '/promote', 'bg-iris-50 text-iris-700']]
          : [[Stethoscope, L('Doctors', 'ডাক্তার'), '/find', 'bg-azure-50 text-azure-700'], [Building2, L('Hospitals', 'হাসপাতাল'), '/find?tab=facilities', 'bg-brand-50 text-brand-700'], [BadgePercent, L('Offers', 'অফার'), '/find?tab=tests', 'bg-coral-50 text-coral-700'], [MapPin, L('Nearby', 'কাছাকাছি'), '/map', 'bg-mint-50 text-mint-700'], [Phone, L('999', '৯৯৯'), 'tel:999', 'bg-alert-50 text-alert-700']]
  return (
    <div className="flex justify-between gap-1 px-1">
      {items.map(([Icon, label, to, tone]) =>
        to.startsWith('tel:') ? (
          <a key={label} href={to} className="flex w-16 flex-col items-center gap-1.5 text-[11.5px] font-semibold text-ink-700"><span className={cn('grid size-12 place-items-center rounded-2xl', tone)}><Icon className="size-[22px]" /></span>{label}</a>
        ) : (
          <Link key={label} to={to} className="flex w-16 flex-col items-center gap-1.5 text-center text-[11.5px] font-semibold text-ink-700"><span className={cn('grid size-12 place-items-center rounded-2xl', tone)}><Icon className="size-[22px]" /></span>{label}</Link>
        ),
      )}
    </div>
  )
}

export function AdStatsCard() {
  const { L, t, n } = useLang()
  const { db } = useData()
  const { user } = useAuth()
  const now = useNow(60000)
  if (!user || user.role === 'patient') return null
  const mine = db.campaigns.filter((c) => c.owner.kind === user.role && c.owner.id === user.id && c.status !== 'ended')
  if (!mine.length) return null
  const c = mine[0]
  const s = campaignStats(c, now)
  return (
    <Link to="/promote" className="card block p-4 hover:shadow-raised">
      <p className="flex items-center gap-2 text-[14px] font-bold text-ink-900"><Megaphone className="size-4 text-coral-500" /> {L('Your ad', 'আপনার বিজ্ঞাপন')}</p>
      <p className="mt-1 truncate text-[13px] text-ink-500">{t(c.headline)}</p>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        {[[L('Reach', 'রিচ'), s.impressions], [L('Clicks', 'ক্লিক'), s.clicks], [L('Bookings', 'বুকিং'), s.bookings]].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-ink-50 py-2"><p className="num text-[16px] font-extrabold text-ink-900">{n(v)}</p><p className="text-[11px] text-ink-500">{k}</p></div>
        ))}
      </div>
    </Link>
  )
}

export function FooterLinks() {
  const { L } = useLang()
  return (
    <div className="px-2 text-[12px] leading-relaxed text-ink-400">
      <p className="flex flex-wrap gap-x-3 gap-y-1">
        <Link to="/about" className="hover:text-brand-700 hover:underline">{L('About Viora', 'ভায়োরা সম্পর্কে')}</Link>
        <Link to="/about#privacy" className="hover:text-brand-700 hover:underline">{L('Privacy', 'গোপনীয়তা')}</Link>
        <Link to="/register?as=pro" className="hover:text-brand-700 hover:underline">{L('For hospitals', 'হাসপাতালের জন্য')}</Link>
        <a href="tel:999" className="hover:text-brand-700 hover:underline">{L('Emergency 999', 'জরুরি ৯৯৯')}</a>
      </p>
      <p className="mt-2 flex items-center gap-1.5"><ShieldCheck className="size-3.5" /> {L('Every view of your record is logged.', 'আপনার রেকর্ডের প্রতিটি দেখা লগ হয়।')}</p>
      <p className="mt-1">© 2026 Viora · eHealth Hackathon BD</p>
    </div>
  )
}
