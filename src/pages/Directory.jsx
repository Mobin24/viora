import { useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { Search, MapPin, Star, Phone, Clock, CalendarPlus, Plus, Check, Navigation, BadgeCheck, Stethoscope, Building2, FlaskConical, PenLine, Siren, Languages, Briefcase, LocateFixed, ArrowDownUp } from 'lucide-react'
import MapView from '../components/MapView.jsx'
import BookingSheet from '../components/BookingSheet.jsx'
import ReviewSheet from '../components/ReviewSheet.jsx'
import { PostCard, OfferBanner } from '../components/feed.jsx'
import { Avatar, Badge, Button, Chip, EmptyState, PageHeader, SectionTitle, Stars, Tabs } from '../components/ui.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useData } from '../lib/store.jsx'
import { useLang } from '../lib/i18n.jsx'
import { useToast } from '../lib/toast.jsx'
import { useDocumentTitle, useNow } from '../lib/hooks.js'
import { facilityTypeLabel, followerCount, getDoctor, getFacility, isFollowing, liveOffers, nextChamber, ratingOf, reviewsFor, specialtyLabel, testPriceList, userKey, withDistance } from '../lib/selectors.js'
import { toggleFollow } from '../lib/actions.js'
import { HOME_LOCATION, LAB_TESTS, SPECIALTIES } from '../data/catalog.js'
import { chamberDays } from '../lib/format.js'
import { cn, googleDirections, haversineKm, openState } from '../lib/utils.js'

// ---------------------------------------------------------------------------
// Shared bits
// ---------------------------------------------------------------------------
function useFollow(kind, id, name) {
  const { db, update } = useData()
  const { user, requireAuth } = useAuth()
  const { L } = useLang()
  const { toast } = useToast()
  const me = user ? userKey(user.role, user.role === 'patient' ? user.account.id : user.id) : null
  const target = `${kind}:${id}`
  const following = me ? isFollowing(db, me, target) : false
  const toggle = () => {
    if (!requireAuth({ reason: { en: `Log in to follow ${name.en}`, bn: `${name.bn}-কে ফলো করতে লগইন করুন` } })) return
    update((d) => toggleFollow(d, me, target))
    toast(following ? L('Unfollowed', 'আনফলো করা হয়েছে') : L(`Following ${name.en}`, `${name.bn}-কে ফলো করছেন`))
  }
  return { following, toggle, self: me === target }
}

function usePatientAction() {
  const { requireAuth } = useAuth()
  return (reason) => requireAuth({ role: 'patient', reason })
}

function OpenBadge({ facility, now }) {
  const { L, time } = useLang()
  const s = openState(facility, now)
  if (s.always) return <Badge size="xs" tone="mint">{L('Open 24 hours', '২৪ ঘণ্টা খোলা')}</Badge>
  return s.open
    ? <Badge size="xs" tone="mint">{L(`Open · closes ${time(s.closes)}`, `খোলা · বন্ধ ${time(s.closes)}`)}</Badge>
    : <Badge size="xs" tone="ink">{L(`Closed · opens ${time(s.opens)}`, `বন্ধ · খুলবে ${time(s.opens)}`)}</Badge>
}

export function DoctorCard({ doctor, onBook }) {
  const { db } = useData()
  const { L, t, n, money, date } = useLang()
  const now = useNow(60000)
  const r = ratingOf(db, 'doctor', doctor.id)
  const f = getFacility(db, doctor.facilityId)
  const next = nextChamber(doctor, now)
  return (
    <div className="card flex gap-3 p-4">
      <Link to={`/doctor/${doctor.id}`}><Avatar src={doctor.photo} name={doctor.name.en} size={64} verified /></Link>
      <div className="min-w-0 flex-1">
        <Link to={`/doctor/${doctor.id}`} className="text-[15.5px] font-bold text-ink-900 hover:underline">{t(doctor.name)}</Link>
        <p className="text-[13px] text-ink-600">{t(specialtyLabel(doctor.specialty))} · {doctor.degrees}</p>
        <p className="truncate text-[12.5px] text-ink-500">{f && t(f.name)}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-ink-600">
          <span className="flex items-center gap-1"><Star className="size-3.5 fill-honey-400 text-honey-400" /><b>{n(Number(r.avg.toFixed(1)))}</b> ({n(r.count)})</span>
          {doctor.fee && <span>{L('Fee', 'ফি')} {money(doctor.fee.new)}</span>}
          {next && <span className="text-mint-700">{next.offset === 0 ? L('Today', 'আজ') : next.offset === 1 ? L('Tomorrow', 'আগামীকাল') : date(next.date, 'wd')}</span>}
        </div>
      </div>
      {doctor.chambers.length > 0 && <Button size="sm" className="self-center" icon={CalendarPlus} onClick={() => onBook(doctor)}>{L('Book', 'বুক')}</Button>}
    </div>
  )
}

export function FacilityCard({ facility, now, compact }) {
  const { db } = useData()
  const { L, t, n } = useLang()
  const r = ratingOf(db, 'facility', facility.id)
  const km = haversineKm(HOME_LOCATION, facility)
  return (
    <Link to={`/facility/${facility.id}`} className={cn('card flex gap-3 p-3.5 transition hover:shadow-raised', compact && 'shadow-none')}>
      <Avatar name={facility.name.en} short={facility.short} color={facility.color} size={52} square />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-bold text-ink-900">{t(facility.name)}</p>
        <p className="truncate text-[12.5px] text-ink-500">{t(facilityTypeLabel(facility.type))} · {t(facility.address).split(',').slice(-2, -1)[0]}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-[12.5px] text-ink-600">
          <span className="flex items-center gap-1"><Star className="size-3.5 fill-honey-400 text-honey-400" />{n(Number(r.avg.toFixed(1)))}</span>
          <span>{L(`${km.toFixed(1)} km`, `${n(Number(km.toFixed(1)))} কিমি`)}</span>
          <OpenBadge facility={facility} now={now} />
          {facility.emergency && <Badge size="xs" tone="alert" icon={Siren}>{L('Emergency', 'জরুরি')}</Badge>}
        </div>
      </div>
    </Link>
  )
}

// ---------------------------------------------------------------------------
// /find
// ---------------------------------------------------------------------------
export function FindPage() {
  const { db } = useData()
  const { L, t, n, money } = useLang()
  const now = useNow(60000)
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'doctors'
  const q = params.get('q') || ''
  const [spec, setSpec] = useState('all')
  const [booking, setBooking] = useState(null)
  const canBook = usePatientAction()
  useDocumentTitle(L('Find care', 'খুঁজুন'))
  const setQ = (v) => { const p = new URLSearchParams(params); if (v) p.set('q', v); else p.delete('q'); setParams(p, { replace: true }) }
  const setTab = (v) => { const p = new URLSearchParams(params); p.set('tab', v); setParams(p, { replace: true }) }
  const needle = q.trim().toLowerCase()
  const match = (...xs) => !needle || xs.filter(Boolean).join(' ').toLowerCase().includes(needle)

  const doctors = db.doctors.filter((d) => (spec === 'all' || d.specialty === spec) && match(d.name.en, d.name.bn, specialtyLabel(d.specialty).en, specialtyLabel(d.specialty).bn, d.degrees, getFacility(db, d.facilityId)?.name.en))
  const facilities = withDistance(db.facilities, HOME_LOCATION).filter((f) => match(f.name.en, f.name.bn, f.address.en, facilityTypeLabel(f.type).en))
  const testKeys = Object.keys(LAB_TESTS).filter((k) => match(LAB_TESTS[k].name.en, LAB_TESTS[k].name.bn, LAB_TESTS[k].short, k))
  const offers = liveOffers(db, now).filter((o) => match(o.title.en, o.title.bn, o.subtitle?.en, ...o.tests.map((k) => LAB_TESTS[k]?.short)))
  const specs = Object.keys(SPECIALTIES).filter((k) => db.doctors.some((d) => d.specialty === k))
  const book = (d) => { if (canBook({ en: 'Log in as a patient to book a serial', bn: 'সিরিয়াল নিতে রোগী হিসেবে লগইন করুন' })) setBooking(d) }

  return (
    <div className="mx-auto max-w-[1100px] px-3 pt-4 pb-16 sm:px-4 lg:px-6 lg:pt-6">
      <PageHeader title={L('Find doctors, hospitals & tests', 'ডাক্তার, হাসপাতাল ও পরীক্ষা খুঁজুন')} subtitle={L('Compare test prices across labs near Mirpur.', 'মিরপুরের কাছের ল্যাবগুলোর পরীক্ষার দাম তুলনা করুন।')} />
      <label className="relative mt-4 block">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-ink-400" />
        <input className="field h-12 pl-11 text-[15px]" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L('Search: cardiology, CBC, Nodi…', 'খুঁজুন: কার্ডিওলজি, সিবিসি, নদী…')} />
      </label>
      <Tabs className="mt-4" value={tab} onChange={setTab} items={[
        { value: 'doctors', label: L('Doctors', 'ডাক্তার'), count: doctors.length, icon: Stethoscope },
        { value: 'facilities', label: L('Hospitals & labs', 'হাসপাতাল ও ল্যাব'), count: facilities.length, icon: Building2 },
        { value: 'tests', label: L('Tests & offers', 'পরীক্ষা ও অফার'), count: testKeys.length + offers.length, icon: FlaskConical },
      ]} />

      {tab === 'doctors' && (
        <>
          <div className="scroll-x mt-3 gap-1.5">
            <Chip active={spec === 'all'} onClick={() => setSpec('all')}>{L('All', 'সব')}</Chip>
            {specs.map((k) => <Chip key={k} active={spec === k} onClick={() => setSpec(k)}>{t(SPECIALTIES[k])}</Chip>)}
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-2">{doctors.map((d) => <DoctorCard key={d.id} doctor={d} onBook={book} />)}</div>
          {!doctors.length && <EmptyState icon={Stethoscope} title={L('No doctors found', 'কোনো ডাক্তার পাওয়া যায়নি')} />}
        </>
      )}
      {tab === 'facilities' && (
        <div className="mt-4 grid gap-3 md:grid-cols-2">{facilities.map((f) => <FacilityCard key={f.id} facility={f} now={now} />)}</div>
      )}
      {tab === 'tests' && (
        <div className="mt-4 space-y-5">
          {offers.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2">
              {offers.map((o) => (
                <Link key={o.id} to={`/facility/${o.facilityId}?tab=offers`} className="block transition hover:opacity-95"><OfferBanner offer={o} facility={getFacility(db, o.facilityId)} /></Link>
              ))}
            </div>
          )}
          <section className="card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-ink-100 p-4"><ArrowDownUp className="size-4 text-ink-400" /><h2 className="text-[15px] font-bold text-ink-900">{L('Price comparison', 'দাম তুলনা')}</h2></div>
            <div className="divide-y divide-ink-100">
              {testKeys.map((k) => {
                const list = testPriceList(db, k)
                if (!list.length) return null
                const lo = list[0].price
                const hi = list.at(-1).price
                return (
                  <details key={k} className="group" open={!!needle && testKeys.length < 4}>
                    <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-ink-50">
                      <div className="min-w-0 flex-1"><p className="text-[14.5px] font-semibold text-ink-900">{t(LAB_TESTS[k].name)}</p><p className="text-[12.5px] text-ink-500">{L(`${list.length} places`, `${n(list.length)}টি জায়গা`)}</p></div>
                      <p className="num text-right text-[14px] font-bold text-ink-900">{money(lo)}{hi > lo && <span className="font-normal text-ink-400"> – {money(hi)}</span>}</p>
                    </summary>
                    <ul className="bg-ink-50/60 px-4 pb-3">
                      {list.map(({ facility, price }, i) => (
                        <li key={facility.id} className="flex items-center gap-3 py-1.5 text-[13.5px]">
                          <Link to={`/facility/${facility.id}?tab=tests`} className="min-w-0 flex-1 truncate text-ink-700 hover:text-brand-700 hover:underline">{t(facility.name)}</Link>
                          {i === 0 && list.length > 1 && <Badge size="xs" tone="mint">{L('Lowest', 'সবচেয়ে কম')}</Badge>}
                          <span className="num font-semibold text-ink-900">{money(price)}</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                )
              })}
            </div>
          </section>
        </div>
      )}
      <BookingSheet open={!!booking} onClose={() => setBooking(null)} doctor={booking} facility={booking ? getFacility(db, booking.facilityId) : null} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Profile pieces
// ---------------------------------------------------------------------------
function Reviews({ kind, id, name }) {
  const { db } = useData()
  const { L, t, n, rel } = useLang()
  const now = useNow(60000)
  const canAct = usePatientAction()
  const [open, setOpen] = useState(false)
  const list = reviewsFor(db, kind, id)
  const r = ratingOf(db, kind, id)
  return (
    <section className="card p-4 sm:p-5">
      <SectionTitle
        title={L('Patient reviews', 'রোগীদের রিভিউ')}
        action={<Button size="sm" variant="secondary" icon={PenLine} onClick={() => canAct({ en: 'Log in as a patient to write a review', bn: 'রিভিউ লিখতে রোগী হিসেবে লগইন করুন' }) && setOpen(true)}>{L('Write a review', 'রিভিউ লিখুন')}</Button>}
      />
      <div className="mb-4 flex items-center gap-3">
        <p className="num text-[34px] font-extrabold text-ink-900">{n(Number(r.avg.toFixed(1)))}</p>
        <div><Stars value={r.avg} size={16} /><p className="text-[12.5px] text-ink-500">{L(`${r.count.toLocaleString()} ratings`, `${n(r.count)}টি রেটিং`)}</p></div>
      </div>
      <ul className="space-y-4">
        {list.map((rv) => (
          <li key={rv.id} className="border-t border-ink-100 pt-3">
            <div className="flex items-center gap-2"><Avatar name={rv.name.en} size={30} /><p className="text-[13.5px] font-semibold text-ink-900">{t(rv.name)}</p>{rv.verified && <Badge size="xs" tone="mint" icon={BadgeCheck}>{L('Verified visit', 'যাচাইকৃত ভিজিট')}</Badge>}<span className="ml-auto text-[12px] text-ink-400">{rel(rv.at, now)}</span></div>
            <Stars value={rv.rating} size={13} className="mt-1.5" />
            <p className="mt-1 text-[14px] text-ink-700">{t(rv.text)}</p>
          </li>
        ))}
        {!list.length && <p className="text-[14px] text-ink-500">{L('No written reviews yet.', 'এখনো লেখা রিভিউ নেই।')}</p>}
      </ul>
      <ReviewSheet open={open} onClose={() => setOpen(false)} target={{ kind, id }} name={name} />
    </section>
  )
}

function ProfileHero({ cover, avatar, title, sub, meta, actions }) {
  return (
    <div className="card overflow-hidden">
      <div className="relative h-36 bg-ink-800 sm:h-52">
        {cover && <img src={cover} alt="" className="size-full object-cover" />}
        <div className="absolute inset-0 bg-linear-to-t from-ink-900/50 to-transparent" />
      </div>
      <div className="px-4 pb-4 sm:px-6">
        <div className="-mt-12 flex flex-wrap items-end gap-4 sm:-mt-14">
          <div className="rounded-full bg-white p-1 shadow-raised">{avatar}</div>
          <div className="flex flex-1 flex-wrap justify-end gap-2 pb-1">{actions}</div>
        </div>
        <h1 className="mt-3 text-[23px] font-extrabold tracking-tight text-ink-900">{title}</h1>
        <p className="text-[14px] text-ink-600">{sub}</p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink-500">{meta}</div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// /doctor/:id
// ---------------------------------------------------------------------------
export function DoctorProfilePage() {
  const { id } = useParams()
  const { db } = useData()
  const { L, t, n, money, time, bn, date } = useLang()
  const now = useNow(60000)
  const doctor = getDoctor(db, id)
  const [booking, setBooking] = useState(false)
  const canBook = usePatientAction()
  const follow = useFollow('doctor', id, doctor?.name || { en: '', bn: '' })
  useDocumentTitle(doctor ? t(doctor.name) : L('Doctor', 'ডাক্তার'))
  if (!doctor) return <div className="mx-auto max-w-xl px-4 py-16"><div className="card"><EmptyState title={L('Doctor not found', 'ডাক্তার পাওয়া যায়নি')} action={<Button to="/find">{L('Find doctors', 'ডাক্তার খুঁজুন')}</Button>} /></div></div>
  const r = ratingOf(db, 'doctor', id)
  const posts = db.posts.filter((p) => p.author.kind === 'doctor' && p.author.id === id).sort((a, b) => b.at.localeCompare(a.at))
  const next = nextChamber(doctor, now)

  return (
    <div className="mx-auto max-w-[1100px] px-3 pt-4 pb-16 sm:px-4 lg:px-6 lg:pt-6">
      <ProfileHero
        cover={doctor.cover}
        avatar={<Avatar src={doctor.photo} name={doctor.name.en} size={104} verified />}
        title={t(doctor.name)}
        sub={`${t(doctor.title)} · ${doctor.degrees}`}
        meta={<>
          <span className="flex items-center gap-1"><Star className="size-4 fill-honey-400 text-honey-400" /><b className="text-ink-800">{n(Number(r.avg.toFixed(1)))}</b> ({n(r.count)})</span>
          <span>{L(`${followerCount(db, 'doctor', id).toLocaleString()} followers`, `${n(followerCount(db, 'doctor', id))} ফলোয়ার`)}</span>
          <span className="flex items-center gap-1"><Briefcase className="size-4" />{L(`${doctor.experience} yrs`, `${n(doctor.experience)} বছর`)}</span>
          <span>BMDC {doctor.bmdc}</span>
        </>}
        actions={!follow.self && <>
          <Button variant={follow.following ? 'secondary' : 'outline'} icon={follow.following ? Check : Plus} onClick={follow.toggle}>{follow.following ? L('Following', 'ফলো করছেন') : L('Follow', 'ফলো')}</Button>
          {doctor.chambers.length > 0 && <Button icon={CalendarPlus} onClick={() => canBook({ en: 'Log in as a patient to book a serial', bn: 'সিরিয়াল নিতে রোগী হিসেবে লগইন করুন' }) && setBooking(true)}>{L('Book serial', 'সিরিয়াল নিন')}</Button>}
        </>}
      />
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
          <section className="card p-4 sm:p-5">
            <SectionTitle title={L('About', 'পরিচিতি')} />
            <p className="text-[14.5px] leading-relaxed text-ink-700">{t(doctor.bio)}</p>
            <p className="mt-3 flex items-center gap-2 text-[13px] text-ink-500"><Languages className="size-4" />{doctor.languages.join(', ')}</p>
          </section>
          <Reviews kind="doctor" id={id} name={doctor.name} />
          {posts.map((p) => <PostCard key={p.id} post={p} />)}
        </div>
        <aside className="min-w-0 space-y-5">
          {doctor.chambers.length > 0 && doctor.fee && <section className="card p-4">
            <SectionTitle title={L('Chambers', 'চেম্বার')} />
            {doctor.chambers.map((ch, i) => {
              const f = getFacility(db, ch.facilityId)
              return (
                <div key={i} className="rounded-xl bg-ink-50 p-3 text-[13.5px]">
                  <Link to={`/facility/${f.id}`} className="font-semibold text-ink-900 hover:underline">{t(f.name)}</Link>
                  <p className="text-ink-600">{L('Room', 'রুম')} {ch.room} · {chamberDays(ch.days, bn)}</p>
                  <p className="text-ink-600"><Clock className="inline size-3.5" /> {time(ch.from)} – {time(ch.to)}</p>
                  <a href={googleDirections(f.lat, f.lng)} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 font-semibold text-brand-700"><Navigation className="size-3.5" />{L('Directions', 'পথ')}</a>
                </div>
              )
            })}
            <div className="mt-3 grid grid-cols-2 gap-2 text-center">
              <div className="rounded-xl border border-ink-150 p-2"><p className="num text-[16px] font-bold">{money(doctor.fee.new)}</p><p className="text-[11.5px] text-ink-500">{L('New patient', 'নতুন রোগী')}</p></div>
              <div className="rounded-xl border border-ink-150 p-2"><p className="num text-[16px] font-bold">{money(doctor.fee.followUp)}</p><p className="text-[11.5px] text-ink-500">{L('Follow-up', 'ফলো-আপ')}</p></div>
            </div>
            {next && <p className="mt-3 text-center text-[13px] font-semibold text-mint-700">{L('Next available:', 'পরের সুযোগ:')} {next.offset === 0 ? L('today', 'আজ') : next.offset === 1 ? L('tomorrow', 'আগামীকাল') : date(next.date, 'wd')}</p>}
          </section>}
          {!doctor.chambers.length && (
            <section className="card p-4 text-[13.5px] text-ink-600">
              <SectionTitle title={L('Works at', 'কর্মস্থল')} />
              {getFacility(db, doctor.facilityId) && <Link to={`/facility/${doctor.facilityId}`} className="font-semibold text-brand-700 hover:underline">{t(getFacility(db, doctor.facilityId).name)}</Link>}
              <p className="mt-1">{L('Does not see patients in a chamber. Reports are signed here.', 'চেম্বারে রোগী দেখেন না। এখানে রিপোর্ট স্বাক্ষর করেন।')}</p>
            </section>
          )}
        </aside>
      </div>
      <BookingSheet open={booking} onClose={() => setBooking(false)} doctor={doctor} facility={getFacility(db, doctor.facilityId)} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// /facility/:id
// ---------------------------------------------------------------------------
export function FacilityProfilePage() {
  const { id } = useParams()
  const { db } = useData()
  const { L, t, n, money, digits } = useLang()
  const now = useNow(60000)
  const [params, setParams] = useSearchParams()
  const facility = getFacility(db, id)
  const [booking, setBooking] = useState(null)
  const canBook = usePatientAction()
  const follow = useFollow('facility', id, facility?.name || { en: '', bn: '' })
  useDocumentTitle(facility ? t(facility.name) : L('Hospital', 'হাসপাতাল'))
  if (!facility) return <div className="mx-auto max-w-xl px-4 py-16"><div className="card"><EmptyState title={L('Not found', 'পাওয়া যায়নি')} action={<Button to="/find?tab=facilities">{L('Find hospitals', 'হাসপাতাল খুঁজুন')}</Button>} /></div></div>
  const tab = params.get('tab') || 'about'
  const r = ratingOf(db, 'facility', id)
  const offers = liveOffers(db, now).filter((o) => o.facilityId === id)
  const doctors = db.doctors.filter((d) => d.chambers.some((c) => c.facilityId === id))
  const posts = db.posts.filter((p) => p.author.kind === 'facility' && p.author.id === id).sort((a, b) => b.at.localeCompare(a.at))
  const km = haversineKm(HOME_LOCATION, facility)
  const book = (payload) => { if (canBook({ en: 'Log in as a patient to book', bn: 'বুক করতে রোগী হিসেবে লগইন করুন' })) setBooking(payload) }

  return (
    <div className="mx-auto max-w-[1100px] px-3 pt-4 pb-16 sm:px-4 lg:px-6 lg:pt-6">
      <ProfileHero
        cover={facility.cover}
        avatar={<Avatar name={facility.name.en} short={facility.short} color={facility.color} size={96} square />}
        title={t(facility.name)}
        sub={t(facility.tagline)}
        meta={<>
          <span className="flex items-center gap-1"><Star className="size-4 fill-honey-400 text-honey-400" /><b className="text-ink-800">{n(Number(r.avg.toFixed(1)))}</b> ({n(r.count)})</span>
          <span>{L(`${followerCount(db, 'facility', id).toLocaleString()} followers`, `${n(followerCount(db, 'facility', id))} ফলোয়ার`)}</span>
          <span className="flex items-center gap-1"><MapPin className="size-4" />{L(`${km.toFixed(1)} km away`, `${n(Number(km.toFixed(1)))} কিমি দূরে`)}</span>
          <OpenBadge facility={facility} now={now} />
        </>}
        actions={!follow.self && <>
          <Button variant={follow.following ? 'secondary' : 'outline'} icon={follow.following ? Check : Plus} onClick={follow.toggle}>{follow.following ? L('Following', 'ফলো করছেন') : L('Follow', 'ফলো')}</Button>
          <Button variant="secondary" icon={Phone} href={`tel:${facility.phone}`}>{digits(facility.phone)}</Button>
        </>}
      />
      <Tabs className="mt-4" value={tab} onChange={(v) => setParams({ tab: v }, { replace: true })} items={[
        { value: 'about', label: L('About', 'পরিচিতি') },
        { value: 'tests', label: L('Tests & prices', 'পরীক্ষা ও দাম'), count: Object.keys(facility.tests).length },
        { value: 'offers', label: L('Offers', 'অফার'), count: offers.length },
        { value: 'doctors', label: L('Doctors', 'ডাক্তার'), count: doctors.length },
        { value: 'reviews', label: L('Reviews', 'রিভিউ') },
      ]} />
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
          {tab === 'about' && (
            <>
              <section className="card p-4 sm:p-5">
                <p className="text-[14.5px] leading-relaxed text-ink-700">{t(facility.about)}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">{(facility.services || []).map((s, i) => <Badge key={i} tone="ink">{t(s)}</Badge>)}</div>
              </section>
              {posts.map((p) => <PostCard key={p.id} post={p} />)}
            </>
          )}
          {tab === 'tests' && (
            <section className="card overflow-hidden">
              <ul className="divide-y divide-ink-100">
                {Object.entries(facility.tests).filter(([k]) => LAB_TESTS[k]).sort((a, b) => a[1] - b[1]).map(([k, price]) => {
                  const cheapest = testPriceList(db, k)[0]?.price === price
                  return (
                    <li key={k} className="flex items-center gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1"><p className="text-[14.5px] font-semibold text-ink-900">{t(LAB_TESTS[k].name)}</p>{cheapest && <Badge size="xs" tone="mint">{L('Lowest nearby', 'কাছে সবচেয়ে কম')}</Badge>}</div>
                      <span className="num text-[15px] font-bold text-ink-900">{money(price)}</span>
                      <Button size="sm" variant="soft" onClick={() => book({ tests: [k] })}>{L('Book', 'বুক')}</Button>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
          {tab === 'offers' && (
            offers.length ? offers.map((o) => (
              <div key={o.id} className="card overflow-hidden">
                <OfferBanner offer={o} facility={facility} flush />
                <div className="flex items-center gap-3 p-4"><p className="min-w-0 flex-1 text-[14px] text-ink-600">{t(o.subtitle)}</p><Button onClick={() => book({ offer: o })}>{o.price ? L(`Book · ${money(o.price)}`, `বুক · ${money(o.price)}`) : L('Register free', 'ফ্রি রেজিস্টার')}</Button></div>
              </div>
            )) : <div className="card"><EmptyState title={L('No live offers', 'চালু অফার নেই')} /></div>
          )}
          {tab === 'doctors' && <div className="grid gap-3">{doctors.map((d) => <DoctorCard key={d.id} doctor={d} onBook={(doc) => book({ doctor: doc })} />)}{!doctors.length && <div className="card"><EmptyState title={L('No doctors listed', 'ডাক্তারের তালিকা নেই')} /></div>}</div>}
          {tab === 'reviews' && <Reviews kind="facility" id={id} name={facility.name} />}
        </div>
        <aside className="min-w-0 space-y-4">
          <section className="card overflow-hidden">
            <div className="h-48"><MapView facilities={[facility]} you={HOME_LOCATION} selectedId={facility.id} interactive={false} now={now} /></div>
            <div className="space-y-1.5 p-4 text-[13.5px] text-ink-700">
              <p className="flex gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-ink-400" />{t(facility.address)}</p>
              <p className="flex gap-2"><Phone className="mt-0.5 size-4 shrink-0 text-ink-400" />{digits(facility.phone)}</p>
              <Button block variant="secondary" className="mt-2" icon={Navigation} href={googleDirections(facility.lat, facility.lng)}>{L('Get directions', 'পথ দেখুন')}</Button>
            </div>
          </section>
        </aside>
      </div>
      <BookingSheet open={!!booking} onClose={() => setBooking(null)} doctor={booking?.doctor || null} facility={facility} offer={booking?.offer || null} tests={booking?.tests} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// /map
// ---------------------------------------------------------------------------
export function MapPage() {
  const { db } = useData()
  const { L, t } = useLang()
  const { toast } = useToast()
  const now = useNow(60000)
  const [type, setType] = useState('all')
  const [openNow, setOpenNow] = useState(false)
  const [selected, setSelected] = useState(null)
  const [you, setYou] = useState(HOME_LOCATION)
  useDocumentTitle(L('Nearby', 'কাছাকাছি'))
  const list = useMemo(() => withDistance(db.facilities, you)
    .filter((f) => (type === 'all' || (type === 'emergency' ? f.emergency : f.type === type)))
    .filter((f) => !openNow || openState(f, now).open), [db.facilities, you, type, openNow, now])

  const locate = () => {
    if (!navigator.geolocation) return toast(L('Location not available', 'লোকেশন পাওয়া যায়নি'), { tone: 'error' })
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const loc = { lat: p.coords.latitude, lng: p.coords.longitude, label: { en: 'Your location', bn: 'আপনার অবস্থান' } }
        if (haversineKm(loc, HOME_LOCATION) > 60) {
          toast(L('You’re outside the demo area', 'আপনি ডেমো এলাকার বাইরে'), { tone: 'info', body: L('Showing Mirpur, Dhaka instead.', 'মিরপুর, ঢাকা দেখানো হচ্ছে।') })
          return
        }
        setYou(loc)
      },
      () => toast(L('Location permission denied', 'লোকেশনের অনুমতি দেওয়া হয়নি'), { tone: 'error', body: L('Showing Mirpur 10.', 'মিরপুর ১০ দেখানো হচ্ছে।') }),
    )
  }

  return (
    <div className="mx-auto max-w-[1300px] px-3 pt-4 pb-6 sm:px-4 lg:px-6 lg:pt-6">
      <PageHeader title={L('Hospitals & labs near you', 'আপনার কাছের হাসপাতাল ও ল্যাব')} subtitle={<span className="flex items-center gap-1"><MapPin className="size-4" />{t(you.label)}</span>} actions={<Button variant="secondary" icon={LocateFixed} onClick={locate}>{L('Use my location', 'আমার লোকেশন')}</Button>} />
      <div className="scroll-x mt-4 gap-1.5">
        {[['all', L('All', 'সব')], ['emergency', L('Emergency', 'জরুরি')], ['hospital', L('Hospitals', 'হাসপাতাল')], ['diagnostic', L('Diagnostic', 'ডায়াগনস্টিক')], ['clinic', L('Clinics', 'ক্লিনিক')]].map(([v, label]) => <Chip key={v} active={type === v} onClick={() => setType(v)}>{label}</Chip>)}
        <Chip active={openNow} onClick={() => setOpenNow((x) => !x)} icon={Clock}>{L('Open now', 'এখন খোলা')}</Chip>
      </div>
      <div className="mt-4 grid gap-4 lg:h-[calc(100vh-250px)] lg:grid-cols-[380px_minmax(0,1fr)]">
        <div className="order-2 space-y-2 lg:order-1 lg:overflow-y-auto lg:pr-1">
          {list.map((f) => (
            <div key={f.id} onMouseEnter={() => setSelected(f.id)} className={cn('rounded-2xl', selected === f.id && 'ring-2 ring-brand-500')}><FacilityCard facility={f} now={now} /></div>
          ))}
          {!list.length && <EmptyState icon={MapPin} title={L('Nothing matches', 'কিছু মেলেনি')} />}
        </div>
        <div className="order-1 h-[52vh] overflow-hidden rounded-2xl shadow-card lg:order-2 lg:h-full">
          <MapView facilities={list} you={you} selectedId={selected} onSelect={setSelected} now={now} fit />
        </div>
      </div>
    </div>
  )
}
