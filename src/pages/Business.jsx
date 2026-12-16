import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Plus, Tag, Megaphone, Pause, Play, Eye, MousePointerClick, CalendarCheck, Rocket, CircleCheck, Users, MapPin } from 'lucide-react'
import Gate from '../components/Gate.jsx'
import { OfferBanner } from '../components/feed.jsx'
import { Badge, Button, EmptyState, Field, Modal, PageHeader, Stat, Switch, Tabs } from '../components/ui.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useData } from '../lib/store.jsx'
import { useLang } from '../lib/i18n.jsx'
import { useToast } from '../lib/toast.jsx'
import { useDocumentTitle, useNow } from '../lib/hooks.js'
import { actorInfo, campaignStats, discountPct, estimateReach, offerIsLive } from '../lib/selectors.js'
import { createCampaign, createOffer, endOffer, setCampaignStatus } from '../lib/actions.js'
import { AREAS, INTERESTS, LAB_TESTS } from '../data/catalog.js'
import { addDays, cn, isoDate } from '../lib/utils.js'

const PHOTOS = ['lab-tech.jpg', 'lab-tubes.jpg', 'lab-scientist.jpg', 'bp-check.jpg', 'ultrasound.jpg', 'xray-doctor.jpg', 'vaccine.jpg', 'eye-exam.jpg', 'mosquito.jpg', 'hospital-exterior.jpg']

// ---------------------------------------------------------------------------
// /offers (hospitals & labs)
// ---------------------------------------------------------------------------
export function OffersPage() {
  return <Gate role="facility"><Offers /></Gate>
}

function Offers() {
  const { db, update } = useData()
  const { user } = useAuth()
  const { L, t, n, money, date } = useLang()
  const { toast, confirm } = useToast()
  const now = useNow(60000)
  const [params, setParams] = useSearchParams()
  const [tab, setTab] = useState('live')
  useDocumentTitle(L('Offers', 'অফার'))
  const mine = db.offers.filter((o) => o.facilityId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const live = mine.filter((o) => offerIsLive(o, now))
  const past = mine.filter((o) => !offerIsLive(o, now))
  const list = tab === 'live' ? live : past
  const creating = params.get('new') === '1'

  return (
    <div className="mx-auto max-w-[1100px] px-3 pt-4 pb-16 sm:px-4 lg:px-6 lg:pt-6">
      <PageHeader
        title={L('Discount offers', 'ছাড়ের অফার')}
        subtitle={L('Offers appear in the home feed, on your page and in “Tests near you”.', 'অফার দেখা যায় হোম ফিডে, আপনার পেজে আর “কাছের পরীক্ষা”-তে।')}
        actions={<Button icon={Plus} onClick={() => setParams({ new: '1' })}>{L('New offer', 'নতুন অফার')}</Button>}
      />
      <div className="mt-5 grid grid-cols-3 gap-3">
        <Stat label={L('Live offers', 'চালু অফার')} value={n(live.length)} icon={Tag} />
        <Stat label={L('Views', 'ভিউ')} value={n(live.reduce((s, o) => s + (o.views || 0), 0))} icon={Eye} tone="azure" />
        <Stat label={L('Bookings', 'বুকিং')} value={n(live.reduce((s, o) => s + (o.bookings || 0), 0))} icon={CalendarCheck} tone="mint" />
      </div>
      <Tabs className="mt-5" value={tab} onChange={setTab} items={[{ value: 'live', label: L('Live', 'চালু'), count: live.length }, { value: 'past', label: L('Ended', 'শেষ'), count: past.length }]} />
      {!list.length ? <div className="card mt-4"><EmptyState icon={Tag} title={L('No offers here', 'কোনো অফার নেই')} action={<Button icon={Plus} onClick={() => setParams({ new: '1' })}>{L('Create an offer', 'অফার তৈরি করুন')}</Button>} /></div> : (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {list.map((o) => (
            <article key={o.id} className="card overflow-hidden">
              <OfferBanner offer={o} facility={user.facility} flush />
              <div className="flex flex-wrap items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-bold text-ink-900">{t(o.title)}</p>
                  <p className="text-[12.5px] text-ink-500">{o.price ? `${money(o.price)} · ${L(`${discountPct(o)}% off`, `${n(discountPct(o))}% ছাড়`)}` : L('Free', 'ফ্রি')} · {L('till', 'পর্যন্ত')} {date(o.validUntil, 'short')}</p>
                  <p className="mt-1 text-[12.5px] text-ink-600">{L(`${o.views} views · ${o.bookings} bookings`, `${n(o.views)} ভিউ · ${n(o.bookings)} বুকিং`)}</p>
                </div>
                {offerIsLive(o, now) ? (
                  <Button size="sm" variant="danger-soft" onClick={async () => {
                    if (await confirm({ title: L('End this offer?', 'অফারটি শেষ করবেন?'), body: L('It disappears from the feed. Existing bookings stay.', 'ফিড থেকে সরে যাবে। আগের বুকিং থাকবে।'), confirmLabel: L('End offer', 'শেষ করুন'), tone: 'danger' })) {
                      update((d) => endOffer(d, o.id))
                      toast(L('Offer ended', 'অফার শেষ হয়েছে'))
                    }
                  }}>{L('End', 'শেষ')}</Button>
                ) : <Badge tone="ink">{L('Ended', 'শেষ')}</Badge>}
              </div>
            </article>
          ))}
        </div>
      )}
      <NewOffer open={creating} onClose={() => setParams({})} />
    </div>
  )
}

function NewOffer({ open, onClose }) {
  const { update } = useData()
  const { user } = useAuth()
  const { L, t, n, money } = useLang()
  const { toast } = useToast()
  const now = useNow(60000)
  const prices = user.facility.tests || {}
  const [f, setF] = useState({ titleEn: 'Winter full body check-up', titleBn: 'শীতকালীন ফুল বডি চেকআপ', tests: ['cbc', 'lipid', 'hba1c', 'creatinine'].filter((k) => prices[k]), pct: 35, days: 14, image: 'lab-tubes.jpg', code: '', boost: false, budget: 400, boostDays: 7, areas: [user.facility.area || 'mirpur'] })
  const set = (patch) => setF((d) => ({ ...d, ...patch }))
  const was = f.tests.reduce((s, k) => s + (prices[k] || 0), 0)
  const price = f.pct >= 100 ? 0 : Math.round((was * (100 - f.pct)) / 100 / 10) * 10
  const offer = {
    kind: 'package', style: 'full',
    title: { en: f.titleEn, bn: f.titleBn || f.titleEn },
    subtitle: { en: f.tests.map((k) => LAB_TESTS[k].short).join(' + '), bn: f.tests.map((k) => LAB_TESTS[k].short).join(' + ') },
    tests: f.tests, was, price, validUntil: addDays(isoDate(now), f.days), image: `/images/photos/${f.image}`, code: f.code || null, tags: ['tests'],
  }
  const reach = estimateReach(f.budget, f.boostDays, 4, f.areas.length)
  const ok = f.titleEn.trim() && f.tests.length && was > 0

  const publish = () => {
    update((d, at) => createOffer(d, at, {
      facilityId: user.id, offer,
      text: L(`${f.titleEn}: ${offer.subtitle.en} for ${price ? `৳${price} instead of ৳${was}` : 'free'}. Book on Viora.`, `${offer.title.bn}: ${offer.subtitle.bn} ${price ? `৳${price}-এ (আগে ৳${was})` : 'বিনামূল্যে'}। ভায়োরায় বুক করুন।`),
      boost: f.boost ? { budget: f.budget, days: f.boostDays, areas: f.areas, radiusKm: 4, interests: ['tests'], cta: 'offer' } : null,
    }))
    toast(L('Offer is live in the feed', 'অফার ফিডে চালু হয়েছে'), { body: f.boost ? L('Boosted to nearby people.', 'কাছের মানুষদের কাছে বুস্ট করা হয়েছে।') : null })
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} size="2xl" title={L('New discount offer', 'নতুন ছাড়ের অফার')}
      footer={<><Button variant="secondary" onClick={onClose}>{L('Cancel', 'বাতিল')}</Button><Button icon={Rocket} disabled={!ok} onClick={publish}>{L('Publish', 'প্রকাশ করুন')}</Button></>}
    >
      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <Field label={L('Title (English)', 'শিরোনাম (ইংরেজি)')}><input className="field" value={f.titleEn} onChange={(e) => set({ titleEn: e.target.value })} /></Field>
          <Field label={L('Title (Bangla)', 'শিরোনাম (বাংলা)')}><input className="field" value={f.titleBn} onChange={(e) => set({ titleBn: e.target.value })} /></Field>
          <div>
            <p className="label mb-1.5">{L('Tests in the package', 'প্যাকেজে পরীক্ষা')}</p>
            <div className="flex flex-wrap gap-1.5">
              {Object.keys(prices).filter((k) => LAB_TESTS[k]).map((k) => (
                <button key={k} type="button" onClick={() => set({ tests: f.tests.includes(k) ? f.tests.filter((x) => x !== k) : [...f.tests, k] })} className={cn('rounded-full border px-2.5 py-1 text-[12.5px] font-semibold', f.tests.includes(k) ? 'border-brand-600 bg-brand-600 text-white' : 'border-ink-200 bg-white text-ink-700')}>
                  {LAB_TESTS[k].short} <span className="opacity-70">{money(prices[k])}</span>
                </button>
              ))}
            </div>
          </div>
          <Field label={L(`Discount: ${f.pct}%`, `ছাড়: ${n(f.pct)}%`)}>
            <input type="range" min="10" max="100" step="5" value={f.pct} onChange={(e) => set({ pct: Number(e.target.value) })} className="w-full accent-brand-600" />
            <p className="mt-1 text-[13px] text-ink-600">{price ? <>{L('Patient pays', 'রোগী দেবেন')} <b>{money(price)}</b> {L('instead of', 'আগে')} <s>{money(was)}</s></> : <b>{L('Free camp', 'ফ্রি ক্যাম্প')}</b>}</p>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={L('Runs for', 'মেয়াদ')}>
              <select className="field" value={f.days} onChange={(e) => set({ days: Number(e.target.value) })}>{[7, 14, 30].map((d) => <option key={d} value={d}>{L(`${d} days`, `${n(d)} দিন`)}</option>)}</select>
            </Field>
            <Field label={L('Promo code', 'প্রোমো কোড')} optional><input className="field font-mono uppercase" value={f.code} onChange={(e) => set({ code: e.target.value.toUpperCase() })} placeholder="WINTER26" /></Field>
          </div>
          <div>
            <p className="label mb-1.5">{L('Photo', 'ছবি')}</p>
            <div className="grid grid-cols-5 gap-1.5">
              {PHOTOS.map((p) => (
                <button key={p} type="button" onClick={() => set({ image: p })} className={cn('aspect-square overflow-hidden rounded-lg ring-2', f.image === p ? 'ring-brand-600' : 'ring-transparent')}>
                  <img src={`/images/photos/${p}`} alt="" className="size-full object-cover" loading="lazy" />
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="space-y-4">
          <p className="label">{L('Preview in the feed', 'ফিডে যেমন দেখাবে')}</p>
          <div className="overflow-hidden rounded-2xl ring-1 ring-ink-150"><OfferBanner offer={{ ...offer, title: offer.title }} facility={user.facility} flush /></div>
          <div className="rounded-2xl border border-ink-150 p-3.5">
            <Switch checked={f.boost} onChange={(v) => set({ boost: v })} label={L('Boost to nearby people', 'কাছের মানুষদের কাছে বুস্ট')} description={L('Shown as “Sponsored” in the home feed. Health records are never used for targeting.', 'হোম ফিডে “স্পনসরড” হিসেবে দেখাবে। টার্গেটিংয়ে স্বাস্থ্য রেকর্ড কখনো ব্যবহার হয় না।')} />
            {f.boost && (
              <div className="mt-3 space-y-3">
                <Field label={L(`Daily budget: ${money(f.budget)}`, `দৈনিক বাজেট: ${money(f.budget)}`)}><input type="range" min="100" max="2000" step="50" value={f.budget} onChange={(e) => set({ budget: Number(e.target.value) })} className="w-full accent-brand-600" /></Field>
                <div className="flex flex-wrap gap-1.5">
                  {AREAS.slice(0, 8).map((a) => (
                    <button key={a.id} type="button" onClick={() => set({ areas: f.areas.includes(a.id) ? f.areas.filter((x) => x !== a.id) : [...f.areas, a.id] })} className={cn('rounded-full border px-2.5 py-0.5 text-[12.5px] font-semibold', f.areas.includes(a.id) ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-ink-200 text-ink-600')}>{t(a)}</button>
                  ))}
                </div>
                <p className="rounded-xl bg-brand-50 px-3 py-2 text-[13px] text-brand-900">{L(`About ${reach.low.toLocaleString()}–${reach.high.toLocaleString()} people in ${f.boostDays} days · total ${money(f.budget * f.boostDays)}`, `${f.boostDays} দিনে প্রায় ${n(reach.low)}–${n(reach.high)} জন · মোট ${money(f.budget * f.boostDays)}`)}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  )
}

// ---------------------------------------------------------------------------
// /promote (doctors & facilities): ad campaigns
// ---------------------------------------------------------------------------
export function PromotePage() {
  return <Gate role={['doctor', 'facility']}><Promote /></Gate>
}

function Promote() {
  const { db, update } = useData()
  const { user } = useAuth()
  const { L, t, n, money, date } = useLang()
  const { toast } = useToast()
  const now = useNow(60000)
  const [creating, setCreating] = useState(false)
  useDocumentTitle(L('Promote', 'প্রমোট'))
  const owner = { kind: user.role, id: user.id }
  const mine = db.campaigns.filter((c) => c.owner.kind === owner.kind && c.owner.id === owner.id).sort((a, b) => b.startAt.localeCompare(a.startAt))
  const totals = mine.reduce((s, c) => {
    const st = campaignStats(c, now)
    return { impressions: s.impressions + st.impressions, clicks: s.clicks + st.clicks, bookings: s.bookings + st.bookings, spent: s.spent + st.spent }
  }, { impressions: 0, clicks: 0, bookings: 0, spent: 0 })

  return (
    <div className="mx-auto max-w-[1100px] px-3 pt-4 pb-16 sm:px-4 lg:px-6 lg:pt-6">
      <PageHeader
        title={L('Promote on Viora', 'ভায়োরায় প্রচার')}
        subtitle={user.role === 'doctor' ? L('Let patients nearby find your chamber.', 'কাছের রোগীরা যেন আপনার চেম্বার খুঁজে পান।') : L('Reach people near you with your services and offers.', 'আপনার সেবা ও অফার কাছের মানুষের কাছে পৌঁছান।')}
        actions={<Button icon={Megaphone} onClick={() => setCreating(true)}>{L('Create ad', 'বিজ্ঞাপন দিন')}</Button>}
      />
      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={L('People reached', 'মানুষের কাছে')} value={n(totals.impressions)} icon={Users} />
        <Stat label={L('Clicks', 'ক্লিক')} value={n(totals.clicks)} icon={MousePointerClick} tone="azure" />
        <Stat label={L('Bookings', 'বুকিং')} value={n(totals.bookings)} icon={CalendarCheck} tone="mint" />
        <Stat label={L('Spent', 'খরচ')} value={money(totals.spent)} icon={Tag} tone="honey" />
      </div>
      <section className="card mt-5 overflow-hidden">
        <div className="border-b border-ink-100 p-4"><h2 className="text-[16px] font-bold text-ink-900">{L('Campaigns', 'ক্যাম্পেইন')}</h2></div>
        {!mine.length ? <EmptyState icon={Megaphone} title={L('No ads yet', 'এখনো বিজ্ঞাপন নেই')} body={L('Promote one of your posts to people nearby.', 'আপনার একটি পোস্ট কাছের মানুষের কাছে প্রচার করুন।')} action={<Button onClick={() => setCreating(true)}>{L('Create ad', 'বিজ্ঞাপন দিন')}</Button>} /> : (
          <ul className="divide-y divide-ink-100">
            {mine.map((c) => {
              const st = campaignStats(c, now)
              const status = st.ended ? 'ended' : c.status
              return (
                <li key={c.id} className="p-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 text-[15px] font-bold text-ink-900">{t(c.headline)} <Badge size="xs" tone={status === 'active' ? 'mint' : status === 'paused' ? 'honey' : 'ink'}>{status === 'active' ? L('Running', 'চলছে') : status === 'paused' ? L('Paused', 'বিরতি') : L('Ended', 'শেষ')}</Badge></p>
                      <p className="text-[12.5px] text-ink-500"><MapPin className="inline size-3.5" /> {c.areas.map((a) => t(AREAS.find((x) => x.id === a) || { en: a, bn: a })).join(', ')} · {money(c.budget)}/{L('day', 'দিন')} · {L('from', 'শুরু')} {date(c.startAt, 'short')}</p>
                    </div>
                    {status !== 'ended' && (
                      <Button size="sm" variant="secondary" icon={status === 'active' ? Pause : Play} onClick={() => { update((d, at) => setCampaignStatus(d, at, c.id, status === 'active' ? 'paused' : 'active')); toast(status === 'active' ? L('Ad paused', 'বিজ্ঞাপন বিরতিতে') : L('Ad resumed', 'বিজ্ঞাপন আবার চালু')) }}>
                        {status === 'active' ? L('Pause', 'বিরতি') : L('Resume', 'চালু')}
                      </Button>
                    )}
                  </div>
                  <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                    {[[L('Reached', 'পৌঁছেছে'), n(st.impressions)], [L('Clicks', 'ক্লিক'), n(st.clicks)], [L('Bookings', 'বুকিং'), n(st.bookings)], [L('Spent', 'খরচ'), money(st.spent)]].map(([k, v]) => (
                      <div key={k} className="rounded-xl bg-ink-50 py-2"><p className="num text-[15px] font-bold text-ink-900">{v}</p><p className="text-[11.5px] text-ink-500">{k}</p></div>
                    ))}
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-100"><div className="h-full rounded-full bg-brand-600" style={{ width: `${Math.round(st.progress * 100)}%` }} /></div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
      <NewCampaign open={creating} onClose={() => setCreating(false)} owner={owner} />
    </div>
  )
}

function NewCampaign({ open, onClose, owner }) {
  const { db, update } = useData()
  const { L, t, n, money } = useLang()
  const { toast } = useToast()
  const posts = db.posts.filter((p) => p.author.kind === owner.kind && p.author.id === owner.id && !p.sponsored)
  const info = actorInfo(db, owner)
  const [postId, setPostId] = useState(null)
  const [budget, setBudget] = useState(300)
  const [days, setDays] = useState(7)
  const [radius, setRadius] = useState(4)
  const [areas, setAreas] = useState(['mirpur'])
  const [interests, setInterests] = useState(['general'])
  const [done, setDone] = useState(false)
  const chosen = posts.find((p) => p.id === postId) || posts[0]
  const reach = estimateReach(budget, days, radius, areas.length)

  const launch = () => {
    update((d, at) => createCampaign(d, at, { owner, postId: chosen.id, headline: { en: chosen.text.en?.slice(0, 48) || t(info.name), bn: chosen.text.bn?.slice(0, 48) || t(info.name) }, budget, days, areas, radiusKm: radius, interests, cta: owner.kind === 'doctor' ? 'book' : 'offer' }))
    setDone(true)
    toast(L('Your ad is running', 'আপনার বিজ্ঞাপন চলছে'))
  }
  const close = () => { setDone(false); onClose() }

  return (
    <Modal open={open} onClose={close} size="xl" title={L('Create an ad', 'বিজ্ঞাপন তৈরি')}
      footer={done ? <Button onClick={close}>{L('Done', 'ঠিক আছে')}</Button> : <><Button variant="secondary" onClick={close}>{L('Cancel', 'বাতিল')}</Button><Button icon={Rocket} disabled={!chosen || !areas.length} onClick={launch}>{L(`Launch · ${money(budget * days)}`, `চালু করুন · ${money(budget * days)}`)}</Button></>}
    >
      {done ? (
        <div className="py-6 text-center">
          <CircleCheck className="mx-auto size-14 text-mint-600" />
          <p className="mt-3 text-[18px] font-bold text-ink-900">{L('Ad launched', 'বিজ্ঞাপন চালু হয়েছে')}</p>
          <p className="text-[14px] text-ink-500">{L('It now shows as “Sponsored” in nearby home feeds.', 'এখন কাছের হোম ফিডে “স্পনসরড” হিসেবে দেখাচ্ছে।')} <Link to="/" className="font-semibold text-brand-700 underline" onClick={close}>{L('See feed', 'ফিড দেখুন')}</Link></p>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <p className="label mb-1.5">{L('Which post?', 'কোন পোস্ট?')}</p>
            {!posts.length ? <p className="text-[13.5px] text-ink-500">{L('Write a post in the home feed first.', 'আগে হোম ফিডে একটি পোস্ট লিখুন।')}</p> : (
              <div className="max-h-48 space-y-1.5 overflow-y-auto">
                {posts.map((p) => (
                  <button key={p.id} type="button" onClick={() => setPostId(p.id)} className={cn('w-full rounded-xl border p-2.5 text-left text-[13px]', chosen?.id === p.id ? 'border-brand-600 bg-brand-50' : 'border-ink-150 hover:border-ink-300')}>
                    <span className="line-clamp-2 text-ink-700">{t(p.text)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div>
            <p className="label mb-1.5">{L('Areas', 'এলাকা')}</p>
            <div className="flex flex-wrap gap-1.5">{AREAS.map((a) => <button key={a.id} type="button" onClick={() => setAreas((x) => (x.includes(a.id) ? x.filter((y) => y !== a.id) : [...x, a.id]))} className={cn('rounded-full border px-2.5 py-0.5 text-[12.5px] font-semibold', areas.includes(a.id) ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-ink-200 text-ink-600')}>{t(a)}</button>)}</div>
          </div>
          <div>
            <p className="label mb-1.5">{L('Interests', 'আগ্রহ')}</p>
            <div className="flex flex-wrap gap-1.5">{INTERESTS.map((a) => <button key={a.id} type="button" onClick={() => setInterests((x) => (x.includes(a.id) ? x.filter((y) => y !== a.id) : [...x, a.id]))} className={cn('rounded-full border px-2.5 py-0.5 text-[12.5px] font-semibold', interests.includes(a.id) ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-ink-200 text-ink-600')}>{t(a)}</button>)}</div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label={L(`Daily budget ${money(budget)}`, `দৈনিক ${money(budget)}`)}><input type="range" min="100" max="2000" step="50" value={budget} onChange={(e) => setBudget(Number(e.target.value))} className="w-full accent-brand-600" /></Field>
            <Field label={L(`${days} days`, `${n(days)} দিন`)}><input type="range" min="1" max="30" value={days} onChange={(e) => setDays(Number(e.target.value))} className="w-full accent-brand-600" /></Field>
            <Field label={L(`Radius ${radius} km`, `ব্যাসার্ধ ${n(radius)} কিমি`)}><input type="range" min="1" max="15" value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full accent-brand-600" /></Field>
          </div>
          <div className="rounded-2xl bg-brand-50 p-4">
            <p className="text-[13px] text-brand-800">{L('Estimated reach', 'আনুমানিক পৌঁছানো')}</p>
            <p className="num text-[24px] font-extrabold text-brand-900">{n(reach.low)}–{n(reach.high)}</p>
            <p className="text-[12.5px] text-brand-800">{L(`people · total ${money(budget * days)}. Viora never uses health records to target ads.`, `জন · মোট ${money(budget * days)}। বিজ্ঞাপনে ভায়োরা কখনো স্বাস্থ্য রেকর্ড ব্যবহার করে না।`)}</p>
          </div>
        </div>
      )}
    </Modal>
  )
}

