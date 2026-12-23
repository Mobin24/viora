import { lazy, Suspense, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { Search, MapPin, Phone, Clock, CalendarPlus, Navigation, Stethoscope, Building2, FlaskConical, Siren, LocateFixed, Map as MapIcon, ChevronDown } from 'lucide-react'
import BookingSheet from '../components/BookingSheet.jsx'
import { Avatar, Badge, Button, Chip, EmptyState, PageHeader, SectionTitle, Segmented, Tabs } from '../components/ui.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useData } from '../lib/store.jsx'
import { useLang } from '../lib/i18n.jsx'
import { useToast } from '../lib/toast.jsx'
import { useDocumentTitle, useNow } from '../lib/hooks.js'
import { facilityTypeLabel, getDoctor, getFacility, nextChamber, specialtyLabel, testPrice, testPriceList, withDistance } from '../lib/selectors.js'
import { HOME_LOCATION, LAB_TESTS, SPECIALTIES } from '../data/catalog.js'
import { chamberDays } from '../lib/format.js'
import { cn, googleDirections, haversineKm, openState } from '../lib/utils.js'

// Leaflet is heavy, so the map loads only when someone opens it.
const MapView = lazy(() => import('../components/MapView.jsx'))
const MapBox = (props) => <Suspense fallback={<div className="skeleton size-full" />}><MapView {...props} /></Suspense>

// Browsing is open to everyone; booking needs a patient account.
function useBooking() {
  const { requireAuth } = useAuth()
  const [target, setTarget] = useState(null)
  const book = (t) => {
    if (requireAuth({ role: 'patient', reason: { en: 'Log in as a patient to book', bn: 'বুক করতে রোগী হিসেবে লগইন করুন' } })) setTarget(t)
  }
  const sheet = <BookingSheet open={!!target} onClose={() => setTarget(null)} doctor={target?.doctor || null} facility={target?.facility || null} tests={target?.tests} />
  return { book, sheet }
}

function OpenBadge({ facility, now }) {
  const { L, time } = useLang()
  const s = openState(facility, now)
  if (s.always) return <Badge tone="mint">{L('Open 24 hours', '২৪ ঘণ্টা খোলা')}</Badge>
  return s.open
    ? <Badge tone="mint">{L(`Open till ${time(s.closes)}`, `খোলা, ${time(s.closes)} পর্যন্ত`)}</Badge>
    : <Badge tone="ink">{L(`Opens ${time(s.opens)}`, `খুলবে ${time(s.opens)}`)}</Badge>
}

function DoctorCard({ doctor, onBook }) {
  const { db } = useData()
  const { L, t, money, date } = useLang()
  const now = useNow(60000)
  const f = getFacility(db, doctor.facilityId)
  const next = nextChamber(doctor, now)
  return (
    <div className="card flex items-center gap-4 p-5">
      <Avatar src={doctor.photo} name={doctor.name.en} size={60} verified />
      <div className="min-w-0 flex-1">
        <Link to={`/doctor/${doctor.id}`} className="text-[16px] font-semibold text-ink-900 hover:underline">{t(doctor.name)}</Link>
        <p className="text-[13.5px] text-ink-600">{t(specialtyLabel(doctor.specialty))}</p>
        <p className="truncate text-[13px] text-ink-500">{f && t(f.name)}</p>
        <p className="mt-1 text-[13px] text-ink-600">
          {doctor.fee && <b className="num">{money(doctor.fee.new)}</b>}
          {next && <span className="text-mint-700"> · {next.offset === 0 ? L('sits today', 'আজ বসবেন') : next.offset === 1 ? L('tomorrow', 'আগামীকাল') : date(next.date, 'wd')}</span>}
        </p>
      </div>
      {doctor.chambers.length > 0 && <Button size="sm" onClick={() => onBook({ doctor })}>{L('Book', 'সিরিয়াল')}</Button>}
    </div>
  )
}

function FacilityCard({ facility, km, now }) {
  const { L, t, n } = useLang()
  const dist = km ?? haversineKm(HOME_LOCATION, facility)
  return (
    <Link to={`/facility/${facility.id}`} className="card flex items-center gap-4 p-5">
      <Avatar name={facility.name.en} short={facility.short} color={facility.color} size={52} square />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15.5px] font-semibold text-ink-900">{t(facility.name)}</p>
        <p className="text-[13px] text-ink-500">{t(facilityTypeLabel(facility.type))} · {L(`${dist.toFixed(1)} km`, `${n(Number(dist.toFixed(1)))} কিমি`)}</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          <OpenBadge facility={facility} now={now} />
          {facility.emergency && <Badge tone="alert" icon={Siren}>{L('Emergency', 'জরুরি')}</Badge>}
        </div>
      </div>
    </Link>
  )
}

// ---------------------------------------------------------------------------
// /find: doctors, hospitals (list or map), test prices
// ---------------------------------------------------------------------------
export function FindPage() {
  const { L } = useLang()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'doctors'
  const q = params.get('q') || ''
  const { book, sheet } = useBooking()
  useDocumentTitle(L('Find care', 'সেবা খুঁজুন'))
  const setParam = (key, value) => { const p = new URLSearchParams(params); if (value) p.set(key, value); else p.delete(key); setParams(p, { replace: true }) }
  const needle = q.trim().toLowerCase()
  const match = (...xs) => !needle || xs.filter(Boolean).join(' ').toLowerCase().includes(needle)
  const hint = { doctors: L('Doctor or problem area', 'ডাক্তার বা বিভাগ'), facilities: L('Hospital or lab name', 'হাসপাতাল বা ল্যাবের নাম'), tests: L('Test name, e.g. CBC', 'পরীক্ষার নাম, যেমন CBC') }[tab]

  return (
    <div className="mx-auto max-w-[1100px] px-4 pt-6 lg:px-6 lg:pt-8">
      <PageHeader title={L('Find care', 'সেবা খুঁজুন')} subtitle={L('Doctors, hospitals and test prices near Mirpur, Dhaka', 'মিরপুর, ঢাকার কাছে ডাক্তার, হাসপাতাল ও পরীক্ষার দাম')} />
      <Tabs className="mt-4" value={tab} onChange={(v) => { const p = new URLSearchParams(); p.set('tab', v); setParams(p, { replace: true }) }} items={[
        { value: 'doctors', label: L('Doctors', 'ডাক্তার'), icon: Stethoscope },
        { value: 'facilities', label: L('Hospitals', 'হাসপাতাল'), icon: Building2 },
        { value: 'tests', label: L('Test prices', 'পরীক্ষার দাম'), icon: FlaskConical },
      ]} />
      <label className="relative mt-3 block">
        <span className="sr-only">{hint}</span>
        <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-400" />
        <input className="field pl-12" value={q} onChange={(e) => setParam('q', e.target.value)} placeholder={hint} />
      </label>
      <div className="mt-6">
        {tab === 'doctors' && <Doctors match={match} book={book} />}
        {tab === 'facilities' && <Facilities match={match} asMap={params.get('view') === 'map'} setMap={(v) => setParam('view', v ? 'map' : '')} />}
        {tab === 'tests' && <TestPrices match={match} needle={needle} book={book} />}
      </div>
      {sheet}
    </div>
  )
}

function Doctors({ match, book }) {
  const { db } = useData()
  const { L, t } = useLang()
  const [spec, setSpec] = useState('all')
  const specs = Object.keys(SPECIALTIES).filter((k) => db.doctors.some((d) => d.specialty === k && d.chambers.length))
  const list = db.doctors.filter((d) => d.chambers.length && (spec === 'all' || d.specialty === spec) && match(d.name.en, d.name.bn, specialtyLabel(d.specialty).en, specialtyLabel(d.specialty).bn, getFacility(db, d.facilityId)?.name.en))
  return (
    <>
      <div className="scroll-x -mx-2 gap-2.5 px-2 py-2">
        <Chip active={spec === 'all'} onClick={() => setSpec('all')}>{L('All', 'সব')}</Chip>
        {specs.map((k) => <Chip key={k} active={spec === k} onClick={() => setSpec(k)}>{t(SPECIALTIES[k])}</Chip>)}
      </div>
      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2">{list.map((d) => <DoctorCard key={d.id} doctor={d} onBook={book} />)}</div>
      {!list.length && <EmptyState icon={Stethoscope} title={L('No doctors found', 'কোনো ডাক্তার পাওয়া যায়নি')} body={L('Try another name or department.', 'অন্য নাম বা বিভাগ দিয়ে দেখুন।')} />}
    </>
  )
}

function Facilities({ match, asMap, setMap }) {
  const { db } = useData()
  const { L } = useLang()
  const { toast } = useToast()
  const now = useNow(60000)
  const [type, setType] = useState('all')
  const [selected, setSelected] = useState(null)
  const [you, setYou] = useState(HOME_LOCATION)
  const list = withDistance(db.facilities, you).filter((f) => (type === 'all' || (type === 'emergency' ? f.emergency : f.type === type)) && match(f.name.en, f.name.bn, f.address.en, facilityTypeLabel(f.type).en))

  const locate = () => {
    if (!navigator.geolocation) return toast(L('Location not available', 'লোকেশন পাওয়া যায়নি'), { tone: 'error' })
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const loc = { lat: p.coords.latitude, lng: p.coords.longitude }
        if (haversineKm(loc, HOME_LOCATION) > 60) return toast(L('You are outside the demo area', 'আপনি ডেমো এলাকার বাইরে'), { tone: 'info', body: L('Showing Mirpur, Dhaka instead.', 'মিরপুর, ঢাকা দেখানো হচ্ছে।') })
        setYou(loc)
      },
      () => toast(L('Location permission denied', 'লোকেশনের অনুমতি দেওয়া হয়নি'), { tone: 'error', body: L('Showing Mirpur 10.', 'মিরপুর ১০ দেখানো হচ্ছে।') }),
    )
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <div className="scroll-x -mx-2 min-w-0 flex-1 gap-2.5 px-2 py-2">
          {[['all', L('All', 'সব')], ['emergency', L('Emergency', 'জরুরি')], ['hospital', L('Hospitals', 'হাসপাতাল')], ['diagnostic', L('Labs', 'ল্যাব')], ['clinic', L('Clinics', 'ক্লিনিক')]].map(([v, label]) => <Chip key={v} active={type === v} onClick={() => setType(v)}>{label}</Chip>)}
        </div>
        <Button size="sm" icon={MapIcon} variant="secondary" aria-pressed={asMap} onClick={() => setMap(!asMap)}>{asMap ? L('Show list', 'তালিকা') : L('Show map', 'ম্যাপ')}</Button>
      </div>
      {asMap ? (
        <div className="mt-4">
          <div className="card h-[60vh] overflow-hidden"><MapBox facilities={list} you={you} selectedId={selected} onSelect={setSelected} now={now} fit /></div>
          <Button className="mt-4" size="sm" variant="secondary" icon={LocateFixed} onClick={locate}>{L('Use my location', 'আমার লোকেশন')}</Button>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2">{list.map((f) => <FacilityCard key={f.id} facility={f} km={f.km} now={now} />)}</div>
      )}
      {!list.length && <EmptyState icon={MapPin} title={L('Nothing matches', 'কিছু মেলেনি')} />}
    </>
  )
}

function Price({ p }) {
  const { L, money, n } = useLang()
  return (
    <span className="flex shrink-0 items-center gap-2">
      {p.off > 0 && <Badge tone="mint">{L(`${p.off}% off`, `${n(p.off)}% ছাড়`)}</Badge>}
      {p.was && <s className="num text-[13px] text-ink-400">{money(p.was)}</s>}
      <b className="num text-[15px] text-ink-900">{money(p.price)}</b>
    </span>
  )
}

function TestPrices({ match, needle, book }) {
  const { db } = useData()
  const { L, t, n, money } = useLang()
  const [sort, setSort] = useState('price')
  const keys = Object.keys(LAB_TESTS).filter((k) => match(LAB_TESTS[k].name.en, LAB_TESTS[k].name.bn, LAB_TESTS[k].short, k))
  const [open, setOpen] = useState('cbc')
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-[14px] font-semibold text-ink-700">{L('Sort by', 'সাজান')}</p>
        <Segmented value={sort} onChange={setSort} items={[{ value: 'price', label: L('Lowest price', 'কম দাম') }, { value: 'distance', label: L('Nearest', 'কাছে') }]} />
      </div>
      <div className="card mt-5 divide-y divide-ink-150 px-5 py-2">
        {keys.map((k) => {
          const list = testPriceList(db, k, { sort })
          if (!list.length) return null
          const lowest = Math.min(...list.map((x) => x.price))
          const isOpen = open === k || (needle && keys.length < 3)
          return (
            <div key={k}>
              <button type="button" aria-expanded={!!isOpen} onClick={() => setOpen(open === k ? null : k)} className="flex w-full items-center gap-3 py-4 text-left">
                <span className="min-w-0 flex-1">
                  <span className="block text-[15.5px] font-semibold text-ink-900">{t(LAB_TESTS[k].name)}</span>
                  <span className="block text-[13px] text-ink-500">{L(`${list.length} places`, `${n(list.length)}টি জায়গা`)}</span>
                </span>
                <span className="text-[14px] text-ink-600">{L('from', 'শুরু')} <b className="num text-ink-900">{money(lowest)}</b></span>
                <ChevronDown className={cn('size-5 text-ink-400 transition-transform duration-150', isOpen && 'rotate-180')} />
              </button>
              {isOpen && (
                <ul className="inset mb-4 divide-y divide-ink-150 px-4">
                  {list.map((p) => (
                    <li key={p.facility.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                      <Link to={`/facility/${p.facility.id}`} className="min-w-0 flex-1 basis-44 text-[14.5px] font-semibold text-ink-800 hover:underline">
                        {t(p.facility.name)}
                        <span className="ml-2 text-[13px] font-normal text-ink-500">{L(`${p.km.toFixed(1)} km`, `${n(Number(p.km.toFixed(1)))} কিমি`)}</span>
                      </Link>
                      <Price p={p} />
                      <Button size="xs" onClick={() => book({ facility: p.facility, tests: [k] })}>{L('Book', 'বুক')}</Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        })}
        {!keys.length && <EmptyState icon={FlaskConical} title={L('No test with that name', 'এই নামে পরীক্ষা নেই')} />}
      </div>
      <p className="mt-4 text-[13px] text-ink-500">{L('Order depends only on price or distance. Labs cannot pay to appear first.', 'তালিকা শুধু দাম বা দূরত্ব দেখে সাজানো। টাকা দিয়ে কোনো ল্যাব ওপরে আসতে পারে না।')}</p>
    </>
  )
}

function Missing({ title }) {
  const { L } = useLang()
  return <div className="mx-auto max-w-xl px-4 py-16"><div className="card"><EmptyState title={title} action={<Button to="/find">{L('Find care', 'সেবা খুঁজুন')}</Button>} /></div></div>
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
  const { book, sheet } = useBooking()
  useDocumentTitle(doctor ? t(doctor.name) : L('Doctor', 'ডাক্তার'))
  if (!doctor) return <Missing title={L('Doctor not found', 'ডাক্তার পাওয়া যায়নি')} />
  const next = nextChamber(doctor, now)
  return (
    <div className="mx-auto max-w-[900px] space-y-6 px-4 pt-6 lg:pt-8">
      <section className="card flex flex-wrap items-center gap-5 p-6">
        <Avatar src={doctor.photo} name={doctor.name.en} size={96} verified />
        <div className="min-w-0 flex-1 basis-56">
          <h1 className="text-[26px] leading-tight">{t(doctor.name)}</h1>
          <p className="mt-1 text-[15px]">{t(specialtyLabel(doctor.specialty))}</p>
          <p className="text-[13.5px] text-ink-500">{doctor.degrees} · BMDC {doctor.bmdc} · {L(`${doctor.experience} years`, `${n(doctor.experience)} বছর`)}</p>
        </div>
        {doctor.chambers.length > 0 && <Button size="lg" icon={CalendarPlus} onClick={() => book({ doctor })}>{L('Book serial', 'সিরিয়াল নিন')}</Button>}
      </section>
      <div className="grid gap-6 md:grid-cols-2">
        <section className="card p-6">
          <SectionTitle title={L('About', 'পরিচিতি')} />
          <p className="text-[15px] leading-relaxed">{t(doctor.bio) || L('No description yet.', 'এখনো বিবরণ নেই।')}</p>
        </section>
        <section className="card p-6">
          <SectionTitle title={L('Chamber', 'চেম্বার')} />
          {doctor.chambers.map((ch, i) => {
            const f = getFacility(db, ch.facilityId)
            return (
              <div key={i} className="space-y-1 text-[14.5px]">
                <Link to={`/facility/${f.id}`} className="font-semibold text-ink-900 hover:underline">{t(f.name)}</Link>
                <p>{chamberDays(ch.days, bn)} · {time(ch.from)} – {time(ch.to)}</p>
                <p>{L('Room', 'রুম')} {ch.room}</p>
              </div>
            )
          })}
          {doctor.fee && doctor.chambers.length > 0 && (
            <dl className="inset mt-4 space-y-1.5 px-4 py-3 text-[14.5px]">
              <div className="flex justify-between"><dt>{L('New patient', 'নতুন রোগী')}</dt><dd className="num font-semibold text-ink-900">{money(doctor.fee.new)}</dd></div>
              <div className="flex justify-between"><dt>{L('Follow-up', 'ফলো-আপ')}</dt><dd className="num font-semibold text-ink-900">{money(doctor.fee.followUp)}</dd></div>
            </dl>
          )}
          {next && <p className="mt-3 text-[14px] font-semibold text-mint-700">{L('Next sitting:', 'পরের চেম্বার:')} {next.offset === 0 ? L('today', 'আজ') : next.offset === 1 ? L('tomorrow', 'আগামীকাল') : date(next.date, 'wd')}</p>}
          {!doctor.chambers.length && <p className="text-[14.5px]">{L('Signs reports only; does not see patients in a chamber.', 'শুধু রিপোর্টে সই করেন; চেম্বারে রোগী দেখেন না।')}</p>}
        </section>
      </div>
      {sheet}
    </div>
  )
}

// ---------------------------------------------------------------------------
// /facility/:id
// ---------------------------------------------------------------------------
export function FacilityProfilePage() {
  const { id } = useParams()
  const { db } = useData()
  const { L, t, n, digits } = useLang()
  const now = useNow(60000)
  const facility = getFacility(db, id)
  const { book, sheet } = useBooking()
  const [tab, setTab] = useState('tests')
  const tests = useMemo(() => (facility ? Object.keys(facility.tests).filter((k) => LAB_TESTS[k]).map((k) => ({ key: k, ...testPrice(facility, k) })).sort((a, b) => a.price - b.price) : []), [facility])
  useDocumentTitle(facility ? t(facility.name) : L('Hospital', 'হাসপাতাল'))
  if (!facility) return <Missing title={L('Not found', 'পাওয়া যায়নি')} />
  const doctors = db.doctors.filter((d) => d.chambers.some((c) => c.facilityId === id))
  const km = haversineKm(HOME_LOCATION, facility)
  return (
    <div className="mx-auto max-w-[1000px] space-y-6 px-4 pt-6 lg:pt-8">
      <section className="card flex flex-wrap items-center gap-5 p-6">
        <Avatar name={facility.name.en} short={facility.short} color={facility.color} size={80} square />
        <div className="min-w-0 flex-1 basis-56">
          <h1 className="text-[26px] leading-tight">{t(facility.name)}</h1>
          <p className="mt-1 text-[14.5px]">{t(facilityTypeLabel(facility.type))} · {L(`${km.toFixed(1)} km away`, `${n(Number(km.toFixed(1)))} কিমি দূরে`)}</p>
          <div className="mt-2"><OpenBadge facility={facility} now={now} /></div>
        </div>
        <Button variant="secondary" icon={Phone} href={`tel:${facility.phone}`}>{digits(facility.phone)}</Button>
      </section>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <Tabs value={tab} onChange={setTab} items={[
            { value: 'tests', label: L('Tests and prices', 'পরীক্ষা ও দাম'), count: n(tests.length) },
            { value: 'doctors', label: L('Doctors', 'ডাক্তার'), count: n(doctors.length) },
          ]} />
          <div className="mt-4">
            {tab === 'tests' && (tests.length ? (
              <ul className="card divide-y divide-ink-150 px-5">
                {tests.map((p) => (
                  <li key={p.key} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3.5">
                    <span className="min-w-0 flex-1 basis-40 text-[15px] font-semibold text-ink-900">{t(LAB_TESTS[p.key].name)}</span>
                    <Price p={p} />
                    <Button size="xs" onClick={() => book({ facility, tests: [p.key] })}>{L('Book', 'বুক')}</Button>
                  </li>
                ))}
              </ul>
            ) : <div className="card"><EmptyState title={L('No tests listed', 'কোনো পরীক্ষার তালিকা নেই')} /></div>)}
            {tab === 'doctors' && <div className="grid gap-5">{doctors.map((d) => <DoctorCard key={d.id} doctor={d} onBook={book} />)}{!doctors.length && <div className="card"><EmptyState title={L('No doctors listed', 'ডাক্তারের তালিকা নেই')} /></div>}</div>}
          </div>
        </div>
        <aside className="card self-start overflow-hidden">
          <div className="h-48"><MapBox facilities={[facility]} you={HOME_LOCATION} selectedId={facility.id} interactive={false} now={now} /></div>
          <div className="space-y-3 p-5 text-[14px]">
            <p className="flex gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-ink-400" />{t(facility.address)}</p>
            <p className="flex gap-2"><Clock className="mt-0.5 size-4 shrink-0 text-ink-400" /><OpenBadge facility={facility} now={now} /></p>
            <Button block variant="secondary" icon={Navigation} href={googleDirections(facility.lat, facility.lng)}>{L('Directions', 'পথ দেখুন')}</Button>
          </div>
        </aside>
      </div>
      {sheet}
    </div>
  )
}
