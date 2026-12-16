import { useRef, useState } from 'react'
import { Link } from 'react-router'
import {
  BadgeCheck, Bookmark, CalendarCheck, Ellipsis, EyeOff, Globe, Heart, Image as ImageIcon, Info, Link2, MessageCircle,
  Plus, Send, ShieldCheck, Sparkles, ThumbsUp, Trash2, X, Megaphone, BadgePercent, ImagePlus, Check,
} from 'lucide-react'
import { ActorAvatar, Avatar, Badge, Button, MenuItem, Modal, Popover, Stars, Chip } from './ui.jsx'
import BookingSheet from './BookingSheet.jsx'
import { useData } from '../lib/store.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useLang } from '../lib/i18n.jsx'
import { useToast } from '../lib/toast.jsx'
import { useNow } from '../lib/hooks.js'
import { actorInfo, discountPct, getDoctor, getFacility, getOffer, isFollowing, specialtyLabel, userKey } from '../lib/selectors.js'
import { addComment, createPost, deletePost, toggleFollow, toggleLike, toggleSave } from '../lib/actions.js'
import { chamberDays } from '../lib/format.js'
import { INTERESTS } from '../data/catalog.js'
import { cn, copyText, fileToDataUrl } from '../lib/utils.js'

// ---------------------------------------------------------------------------
// Banners: designed like the offer posters Bangladeshi hospitals share online,
// but rendered from data so they stay sharp and translatable.
// ---------------------------------------------------------------------------
export function OfferBanner({ offer, facility, flush, className }) {
  const { L, t, bn, money, date, time, n, digits } = useLang()
  const pct = discountPct(offer)
  const free = offer.price === 0
  const [from, to] = (offer.eventTime || '').split('–')
  return (
    <div className={cn('@container relative overflow-hidden bg-ink-900 select-none', !flush && 'rounded-2xl', className)} style={{ aspectRatio: '1.91 / 1' }}>
      <img src={offer.image} alt="" className="absolute inset-0 size-full object-cover" loading="lazy" />
      <div className="absolute inset-0" style={{ background: `linear-gradient(100deg, ${facility.color} 0%, ${facility.color}f2 32%, ${facility.color}b8 50%, ${facility.color}00 76%)` }} />
      <div className="absolute inset-x-0 top-0 flex flex-col" style={{ bottom: '6.4cqw', padding: '4.2cqw 5cqw 3cqw' }}>
        <span className="inline-flex items-center self-start rounded-full bg-white/95 font-bold text-ink-900" style={{ padding: '0.7cqw 2.2cqw 0.7cqw 0.7cqw', gap: '1.2cqw', fontSize: '2.4cqw' }}>
          <span className="grid place-items-center rounded-full text-white" style={{ background: facility.color, width: '4.4cqw', height: '4.4cqw', fontSize: '1.8cqw' }}>{facility.short}</span>
          {t(facility.name)}
        </span>
        <div className="mt-auto max-w-[64%]">
          <p className="font-extrabold text-white" style={{ fontSize: '6.4cqw', lineHeight: 1.14 }}>{offer.title.bn}</p>
          {!bn && <p className="font-bold text-white/90" style={{ fontSize: '2.9cqw', marginTop: '0.6cqw' }}>{offer.title.en}</p>}
          <p className="text-white/80" style={{ fontSize: '2.3cqw', marginTop: '1cqw', lineHeight: 1.35 }}>{t(offer.subtitle)}</p>
          <div className="flex items-baseline" style={{ gap: '1.8cqw', marginTop: '1.6cqw' }}>
            {free ? (
              <span className="rounded-lg bg-honey-300 font-extrabold text-ink-900" style={{ fontSize: '4cqw', padding: '0.3cqw 1.8cqw' }}>{L('Free', 'বিনামূল্যে')}</span>
            ) : (
              <>
                <span className="num font-extrabold text-white" style={{ fontSize: '6cqw', lineHeight: 1 }}>{money(offer.price)}</span>
                <span className="num text-white/70 line-through" style={{ fontSize: '3cqw' }}>{money(offer.was)}</span>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="absolute grid place-items-center rounded-full bg-honey-300 text-center font-extrabold text-ink-900 shadow-lg" style={{ top: '4.5cqw', right: '5cqw', width: '16cqw', height: '16cqw', transform: 'rotate(-9deg)', boxShadow: '0 0 0 0.8cqw rgb(255 255 255 / .35)' }}>
        {free ? (
          <span style={{ fontSize: '3.6cqw', lineHeight: 1.05 }}>{L('FREE', 'ফ্রি')}</span>
        ) : (
          <span style={{ lineHeight: 1 }}>
            <span className="num block" style={{ fontSize: '5.2cqw' }}>{n(pct)}%</span>
            <span className="block" style={{ fontSize: '2.5cqw', marginTop: '0.3cqw' }}>{L('OFF', 'ছাড়')}</span>
          </span>
        )}
      </div>
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-black/50 font-semibold text-white backdrop-blur-sm" style={{ height: '6.4cqw', padding: '0 5cqw', fontSize: '2.3cqw' }}>
        <span>{offer.eventDate ? `${date(offer.eventDate, 'weekday')} · ${time(from)}–${time(to)}` : `${L('Valid till', 'মেয়াদ')} ${date(offer.validUntil, 'short')}`}</span>
        <span className="num">☎ {digits(facility.phone)}</span>
      </div>
    </div>
  )
}

export function ChamberBanner({ doctor, facility, flush }) {
  const { L, t, bn, time, digits } = useLang()
  const ch = doctor.chambers[0]
  return (
    <div className={cn('@container relative overflow-hidden bg-white select-none', !flush && 'rounded-2xl border border-ink-150')} style={{ aspectRatio: '1.91 / 1' }}>
      <div className="dot-grid-dark absolute inset-0" />
      <div className="absolute inset-y-0 left-0 w-[40%] overflow-hidden bg-brand-100">
        {doctor.photo ? (
          <img src={doctor.photo} alt="" className="size-full object-cover" />
        ) : (
          <span className="grid size-full place-items-center font-extrabold text-brand-700" style={{ fontSize: '12cqw' }}>{doctor.name.en.split(' ').slice(-2).map((w) => w[0]).join('')}</span>
        )}
        <div className="absolute inset-y-0 right-0 w-2/5 bg-linear-to-r from-transparent to-white" />
      </div>
      <div className="absolute top-0 right-0 flex w-[63%] flex-col justify-center" style={{ bottom: '6.4cqw', padding: '3cqw 5cqw 3cqw 1cqw' }}>
        <span className="self-start rounded-full bg-brand-600 font-bold text-white" style={{ fontSize: '2.2cqw', padding: '0.5cqw 1.9cqw' }}>
          {bn ? `${specialtyLabel(doctor.specialty).bn} বিশেষজ্ঞ` : `${specialtyLabel(doctor.specialty).en} specialist`}
        </span>
        <p className="font-extrabold text-brand-900" style={{ fontSize: '5.2cqw', lineHeight: 1.15, marginTop: '1.4cqw' }}>{doctor.name.bn}</p>
        {!bn && <p className="font-bold text-ink-700" style={{ fontSize: '2.8cqw' }}>{doctor.name.en}</p>}
        <p className="text-ink-600" style={{ fontSize: '2.2cqw', marginTop: '0.6cqw' }}>{doctor.degrees}</p>
        <div className="border-t border-ink-200" style={{ marginTop: '1.6cqw', paddingTop: '1.4cqw', fontSize: '2.4cqw', lineHeight: 1.4 }}>
          <p className="font-bold text-ink-900">{t(facility.name)}</p>
          <p className="text-ink-600">{chamberDays(ch.days, bn)} · {time(ch.from)}–{time(ch.to)}</p>
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-brand-800 font-semibold text-white" style={{ height: '6.4cqw', padding: '0 5cqw', fontSize: '2.3cqw' }}>
        <span>{L('Book your serial on Viora', 'সিরিয়াল: ভায়োরা অ্যাপে')}</span>
        <span className="num">☎ {digits(facility.phone)}</span>
      </div>
    </div>
  )
}

export function PromoBanner({ facility, image, title, subtitle, flush }) {
  const { L, t, bn, digits } = useLang()
  return (
    <div className={cn('@container relative overflow-hidden bg-ink-900 select-none', !flush && 'rounded-2xl')} style={{ aspectRatio: '1.91 / 1' }}>
      <img src={image} alt="" className="absolute inset-y-0 right-0 h-full w-[55%] object-cover" />
      <div className="absolute inset-0" style={{ background: `linear-gradient(90deg, ${facility.color} 0%, ${facility.color} 45%, ${facility.color}00 75%)` }} />
      <div className="absolute inset-x-0 top-0 flex flex-col justify-center" style={{ bottom: '6.4cqw', padding: '4cqw 5cqw' }}>
        <span className="self-start rounded-full bg-honey-300 font-extrabold text-ink-900" style={{ fontSize: '2.3cqw', padding: '0.5cqw 1.9cqw' }}>{L('NEW', 'নতুন')}</span>
        <p className="max-w-[56%] font-extrabold text-white" style={{ fontSize: '6cqw', lineHeight: 1.12, marginTop: '1.6cqw' }}>{title.bn}</p>
        {!bn && <p className="max-w-[56%] font-bold text-white/90" style={{ fontSize: '2.9cqw', marginTop: '0.6cqw' }}>{title.en}</p>}
        {subtitle && <p className="max-w-[54%] text-white/80" style={{ fontSize: '2.4cqw', marginTop: '1.4cqw' }}>{t(subtitle)}</p>}
      </div>
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-black/50 font-semibold text-white" style={{ height: '6.4cqw', padding: '0 5cqw', fontSize: '2.3cqw' }}>
        <span>{t(facility.name)}</span>
        <span className="num">☎ {digits(facility.phone)}</span>
      </div>
    </div>
  )
}

function ReviewEmbed({ review }) {
  const { db } = useData()
  const { L, t } = useLang()
  const target = actorInfo(db, review.target)
  if (!target) return null
  return (
    <Link to={target.link} className="mx-4 mt-3 flex items-center gap-3 rounded-2xl border border-ink-150 bg-ink-50/70 p-3 transition hover:bg-ink-50">
      <ActorAvatar info={target} size={44} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-bold text-ink-900">{t(target.name)}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-2">
          <Stars value={review.rating} />
          {review.verified && <Badge tone="mint" icon={ShieldCheck} size="xs">{L('Verified visit', 'যাচাইকৃত ভিজিট')}</Badge>}
        </div>
      </div>
    </Link>
  )
}

// ---------------------------------------------------------------------------
// Post card
// ---------------------------------------------------------------------------
function CommentList({ post }) {
  const { db, update } = useData()
  const { user, requireAuth } = useAuth()
  const { L, t, rel } = useLang()
  const now = useNow(60000)
  const [text, setText] = useState('')
  const me = user ? actorInfo(db, { kind: user.role, id: user.role === 'patient' ? user.account.id : user.id }) : null

  const submit = (e) => {
    e.preventDefault()
    if (!requireAuth({ reason: { en: 'Log in to comment', bn: 'মন্তব্য করতে লগইন করুন' } })) return
    if (!text.trim()) return
    update((draft, ts) => addComment(draft, ts, post.id, { kind: user.role, id: user.role === 'patient' ? user.account.id : user.id }, text.trim()))
    setText('')
  }

  return (
    <div className="border-t border-ink-100 px-4 pt-3 pb-4">
      <form onSubmit={submit} className="flex items-center gap-2.5">
        {me ? <ActorAvatar info={me} size={34} /> : <Avatar name="?" size={34} />}
        <input
          className="h-10 min-w-0 flex-1 rounded-full border border-ink-200 bg-white px-4 text-[14px] outline-none placeholder:text-ink-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
          placeholder={L('Add a comment…', 'মন্তব্য লিখুন…')}
          value={text}
          onFocus={() => requireAuth({ reason: { en: 'Log in to comment', bn: 'মন্তব্য করতে লগইন করুন' } })}
          onChange={(e) => setText(e.target.value)}
        />
        {text.trim() && <Button type="submit" size="sm">{L('Post', 'পোস্ট')}</Button>}
      </form>
      <div className="mt-3 space-y-3">
        {post.comments.map((c) => {
          const a = actorInfo(db, c.author)
          return (
            <div key={c.id} className="flex gap-2.5">
              <ActorAvatar info={a} size={34} />
              <div className="min-w-0 flex-1 rounded-2xl rounded-tl-md bg-ink-50 px-3.5 py-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate text-[13.5px] font-bold text-ink-900">
                    {t(a?.name)}
                    {a?.kind === 'doctor' && <BadgeCheck className="ml-1 inline size-3.5 text-brand-600" />}
                  </p>
                  <span className="shrink-0 text-[11.5px] text-ink-400">{rel(c.at, now)}</span>
                </div>
                <p className="mt-0.5 text-[14px] leading-snug text-ink-700">{t(c.text)}</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function PostCard({ post, onHide }) {
  const { db, update } = useData()
  const { user, requireAuth } = useAuth()
  const { L, t, rel, n, money, date } = useLang()
  const { toast } = useToast()
  const now = useNow(60000)
  const [expanded, setExpanded] = useState(false)
  const [showComments, setShowComments] = useState(false)
  const [booking, setBooking] = useState(null)

  const info = actorInfo(db, post.author)
  if (!info) return null
  const offer = post.offerId ? getOffer(db, post.offerId) : null
  const campaign = post.sponsored ? db.campaigns.find((c) => c.id === post.sponsored && c.status === 'active') : null
  const review = post.reviewId ? db.reviews.find((r) => r.id === post.reviewId) : null
  const authorDoctor = post.author.kind === 'doctor' ? getDoctor(db, post.author.id) : null
  const authorFacility = post.author.kind === 'facility' ? getFacility(db, post.author.id) : null
  const offerFacility = offer ? getFacility(db, offer.facilityId) : null

  const viewerId = user ? (user.role === 'patient' ? user.account.id : user.id) : null
  const myKey = user ? userKey(user.role, viewerId) : null
  const liked = !!myKey && post.likedBy.includes(myKey)
  const likeCount = post.likes + post.likedBy.length
  const saved = !!myKey && db.saved[myKey]?.includes(post.id)
  const isMine = user && post.author.kind === user.role && post.author.id === viewerId
  const targetKey = userKey(post.author.kind, post.author.id)
  const canFollow = (post.author.kind === 'doctor' || post.author.kind === 'facility') && !isMine && !(myKey && isFollowing(db, myKey, targetKey))

  const text = t(post.text)
  const long = text.length > 240

  const like = () => {
    if (!requireAuth({ reason: { en: 'Log in to react to posts', bn: 'পোস্টে রিঅ্যাক্ট করতে লগইন করুন' } })) return
    update((draft) => toggleLike(draft, post.id, myKey))
  }
  const follow = () => {
    if (!requireAuth({ reason: { en: `Log in to follow ${info.name.en}`, bn: `${info.name.bn}-কে ফলো করতে লগইন করুন` } })) return
    update((draft) => toggleFollow(draft, myKey, targetKey))
    toast(L(`You’re following ${info.name.en}`, `আপনি ${info.name.bn}-কে ফলো করছেন`))
  }
  const save = () => {
    if (!requireAuth({ reason: { en: 'Log in to save posts', bn: 'পোস্ট সেভ করতে লগইন করুন' } })) return
    update((draft) => toggleSave(draft, myKey, post.id))
    toast(saved ? L('Removed from saved', 'সেভ থেকে সরানো হয়েছে') : L('Saved', 'সেভ হয়েছে'))
  }
  const share = async () => {
    const ok = await copyText(`${window.location.origin}/post/${post.id}`)
    toast(ok ? L('Link copied', 'লিংক কপি হয়েছে') : L('Share link ready', 'শেয়ার লিংক তৈরি'), { body: `${window.location.host}/post/${post.id}` })
  }
  const book = (target) => {
    if (!requireAuth({ role: 'patient', reason: { en: 'Log in as a patient to book', bn: 'বুক করতে রোগী হিসেবে লগইন করুন' } })) return
    setBooking(target)
  }

  let media = null
  if (offer && offerFacility) media = <div className="mt-3"><OfferBanner offer={offer} facility={offerFacility} flush /></div>
  else if (post.banner === 'chamber' && authorDoctor) media = <div className="mt-3"><ChamberBanner doctor={authorDoctor} facility={getFacility(db, authorDoctor.chambers[0]?.facilityId || authorDoctor.facilityId)} flush /></div>
  else if (post.banner === 'clinic' && authorFacility) media = <div className="mt-3"><PromoBanner facility={authorFacility} image={post.image} title={campaign?.headline || post.text} subtitle={{ en: 'Dr. Arif Hossain · Sat–Thu, 4–8 PM', bn: 'ডা. আরিফ হোসেন · শনি–বৃহঃ, বিকাল ৪টা–রাত ৮টা' }} flush /></div>
  else if (review) media = <ReviewEmbed review={review} />
  else if (post.image) media = <img src={post.image} alt="" loading="lazy" className="mt-3 max-h-[560px] w-full bg-ink-100 object-cover" />

  let cta = null
  if (offer && offerFacility) {
    cta = (
      <div className="flex items-center gap-3 border-b border-ink-100 bg-ink-50/70 px-4 py-2.5">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-bold text-ink-900">{t(offer.title)}</p>
          <p className="truncate text-[12.5px] text-ink-500">
            {offer.price === 0 ? L('Free', 'ফ্রি') : <><span className="num font-semibold text-mint-700">{money(offer.price)}</span> <span className="num line-through">{money(offer.was)}</span></>}
            {' · '}{offer.eventDate ? date(offer.eventDate, 'weekday') : `${L('till', 'মেয়াদ')} ${date(offer.validUntil, 'short')}`}
          </p>
        </div>
        {user && user.role !== 'patient' ? (
          <Button size="sm" variant="secondary" to={`/facility/${offerFacility.id}`}>{L('View', 'দেখুন')}</Button>
        ) : (
          <Button size="sm" icon={CalendarCheck} onClick={() => book({ facility: offerFacility, offer })}>{offer.kind === 'event' ? L('Reserve', 'রিজার্ভ') : L('Book test', 'বুক করুন')}</Button>
        )}
      </div>
    )
  } else if (post.banner === 'chamber' && authorDoctor) {
    cta = (
      <div className="flex items-center gap-3 border-b border-ink-100 bg-ink-50/70 px-4 py-2.5">
        <p className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-ink-700">{t(authorDoctor.name)} · {t(specialtyLabel(authorDoctor.specialty))}</p>
        {user && user.role !== 'patient' ? (
          <Button size="sm" variant="secondary" to={`/doctor/${authorDoctor.id}`}>{L('Profile', 'প্রোফাইল')}</Button>
        ) : (
          <Button size="sm" icon={CalendarCheck} onClick={() => book({ doctor: authorDoctor })}>{L('Book serial', 'সিরিয়াল নিন')}</Button>
        )}
      </div>
    )
  } else if (post.banner === 'clinic' && authorFacility) {
    cta = (
      <div className="flex items-center gap-3 border-b border-ink-100 bg-ink-50/70 px-4 py-2.5">
        <p className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-ink-700">{t(authorFacility.name)}</p>
        <Button size="sm" variant="secondary" to={`/facility/${authorFacility.id}`}>{L('Visit page', 'পেজ দেখুন')}</Button>
      </div>
    )
  }

  const subline = post.kind === 'review' && review ? L('shared a review', 'একটি রিভিউ শেয়ার করেছেন') : t(info.sub)

  return (
    <article className="card overflow-hidden animate-rise">
      <header className="flex items-start gap-3 px-4 pt-4">
        {info.link ? <Link to={info.link} className="shrink-0"><ActorAvatar info={info} size={46} /></Link> : <ActorAvatar info={info} size={46} />}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            {info.link ? (
              <Link to={info.link} className="truncate text-[15px] font-bold text-ink-900 hover:text-brand-700 hover:underline">{t(info.name)}</Link>
            ) : (
              <span className="truncate text-[15px] font-bold text-ink-900">{t(info.name)}</span>
            )}
            {info.verified && <BadgeCheck className="size-4 shrink-0 text-brand-600" />}
          </div>
          <p className="truncate text-[12.5px] leading-snug text-ink-500">{subline}</p>
          <p className="mt-0.5 flex items-center gap-1 text-[12px] text-ink-400">
            {campaign ? <span className="font-semibold text-ink-500">{L('Sponsored', 'স্পন্সরড')}</span> : rel(post.at, now)}
            <span>·</span>
            <Globe className="size-3" />
          </p>
        </div>
        {canFollow && (
          <button onClick={follow} className="mt-0.5 inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2.5 text-[13.5px] font-bold text-brand-700 hover:bg-brand-50">
            <Plus className="size-4" strokeWidth={2.6} /> {L('Follow', 'ফলো')}
          </button>
        )}
        <Popover
          trigger={({ toggle }) => (
            <button onClick={toggle} aria-label={L('More', 'আরও')} className="-mr-2 grid size-8 shrink-0 place-items-center rounded-full text-ink-500 hover:bg-ink-100">
              <Ellipsis className="size-5" />
            </button>
          )}
        >
          <MenuItem icon={Bookmark} onClick={save}>{saved ? L('Unsave', 'সেভ সরান') : L('Save', 'সেভ করুন')}</MenuItem>
          <MenuItem icon={Link2} onClick={share}>{L('Copy link to post', 'পোস্টের লিংক কপি')}</MenuItem>
          {campaign && (
            <MenuItem icon={Info} onClick={() => toast(L('Why you see this ad', 'কেন এই বিজ্ঞাপন দেখছেন'), { tone: 'info', duration: 7000, body: L('It targets people in this area interested in this topic. Viora never uses health records for ads.', 'এটি এই এলাকার এবং এই বিষয়ে আগ্রহী মানুষদের জন্য। ভায়োরা কখনো স্বাস্থ্য রেকর্ড বিজ্ঞাপনে ব্যবহার করে না।') })}>
              {L('Why am I seeing this ad?', 'কেন এই বিজ্ঞাপন দেখছি?')}
            </MenuItem>
          )}
          {onHide && !isMine && <MenuItem icon={EyeOff} onClick={() => onHide(post.id)}>{L('Not interested', 'আগ্রহী নই')}</MenuItem>}
          {isMine && (
            <MenuItem icon={Trash2} danger onClick={() => { update((draft) => deletePost(draft, post.id)); toast(L('Post deleted', 'পোস্ট মুছে ফেলা হয়েছে')) }}>
              {L('Delete post', 'পোস্ট মুছুন')}
            </MenuItem>
          )}
        </Popover>
      </header>

      <div className="px-4 pt-3 text-[14.5px] leading-relaxed whitespace-pre-line text-ink-800">
        {long && !expanded ? (
          <>
            {text.slice(0, 220).trimEnd()}…{' '}
            <button onClick={() => setExpanded(true)} className="font-semibold text-ink-500 hover:text-brand-700 hover:underline">{L('more', 'আরও')}</button>
          </>
        ) : (
          text
        )}
      </div>

      {media}
      {cta}

      {(likeCount > 0 || post.comments.length > 0 || post.reposts > 0) && (
        <div className="flex items-center gap-2 px-4 pt-2.5 pb-2 text-[12.5px] text-ink-500">
          {likeCount > 0 && (
            <span className="flex items-center gap-1.5">
              <span className="flex -space-x-1">
                <span className="grid size-[18px] place-items-center rounded-full bg-brand-600 ring-2 ring-white"><ThumbsUp className="size-2.5 text-white" fill="currentColor" /></span>
                <span className="grid size-[18px] place-items-center rounded-full bg-coral-500 ring-2 ring-white"><Heart className="size-2.5 text-white" fill="currentColor" /></span>
              </span>
              <span className="num">{n(likeCount)}</span>
            </span>
          )}
          <span className="ml-auto flex gap-2">
            {post.comments.length > 0 && <button onClick={() => setShowComments((v) => !v)} className="hover:text-brand-700 hover:underline">{L(`${post.comments.length} comment${post.comments.length > 1 ? 's' : ''}`, `${n(post.comments.length)}টি মন্তব্য`)}</button>}
            {post.reposts > 0 && <span>{L(`${n(post.reposts)} shares`, `${n(post.reposts)} শেয়ার`)}</span>}
          </span>
        </div>
      )}

      <div className="mx-3 grid grid-cols-4 border-t border-ink-100 py-1">
        {[
          { icon: ThumbsUp, label: L('Like', 'লাইক'), onClick: like, active: liked },
          { icon: MessageCircle, label: L('Comment', 'মন্তব্য'), onClick: () => setShowComments((v) => !v) },
          { icon: Send, label: L('Share', 'শেয়ার'), onClick: share },
          { icon: Bookmark, label: L('Save', 'সেভ'), onClick: save, active: saved },
        ].map((a) => (
          <button key={a.label} onClick={a.onClick} className={cn('flex h-11 items-center justify-center gap-1.5 rounded-lg text-[13px] font-semibold transition hover:bg-ink-100', a.active ? 'text-brand-700' : 'text-ink-600')}>
            <a.icon className="size-[18px]" fill={a.active ? 'currentColor' : 'none'} strokeWidth={a.active ? 1.6 : 2} />
            <span className="hidden min-[400px]:inline">{a.label}</span>
          </button>
        ))}
      </div>

      {showComments && <CommentList post={post} />}
      <BookingSheet open={!!booking} onClose={() => setBooking(null)} doctor={booking?.doctor} facility={booking?.facility} offer={booking?.offer} />
    </article>
  )
}

// ---------------------------------------------------------------------------
// Composer
// ---------------------------------------------------------------------------
const LIBRARY = ['bp-check', 'consult', 'lab-tech', 'lab-tubes', 'lab-sample', 'ward-1', 'ward-2', 'child-vaccine', 'vaccine', 'eye-exam', 'ultrasound', 'xray-doctor', 'doctor-winter', 'hospital-exterior', 'dhaka-street', 'dhaka-skyline'].map((k) => `/images/photos/${k}.jpg`)

function ComposeBody({ onClose }) {
  const { db, update } = useData()
  const { user } = useAuth()
  const { L, t } = useLang()
  const { toast } = useToast()
  const [text, setText] = useState('')
  const [image, setImage] = useState(null)
  const [tags, setTags] = useState([])
  const [library, setLibrary] = useState(false)
  const fileRef = useRef(null)
  const authorId = user.role === 'patient' ? user.account.id : user.id
  const me = actorInfo(db, { kind: user.role, id: authorId })

  const placeholder =
    user.role === 'doctor' ? L('Share a health tip with patients…', 'রোগীদের জন্য একটি স্বাস্থ্য পরামর্শ লিখুন…')
      : user.role === 'facility' ? L('Tell patients about a service or an update…', 'নতুন সেবা বা আপডেট জানান…')
        : L('Share your experience or ask a health question…', 'আপনার অভিজ্ঞতা বা স্বাস্থ্য প্রশ্ন লিখুন…')

  const pick = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const url = await fileToDataUrl(file)
    if (url) setImage(url)
    else toast(L('Please choose an image', 'একটি ছবি বেছে নিন'), { tone: 'error' })
  }

  const post = () => {
    update((draft, now) => createPost(draft, now, { author: { kind: user.role, id: authorId }, text: { en: text.trim(), bn: text.trim() }, image, tags }))
    toast(L('Posted to the feed', 'ফিডে পোস্ট হয়েছে'))
    onClose()
  }

  return (
    <div>
      <div className="flex items-center gap-3">
        <ActorAvatar info={me} size={46} />
        <div>
          <p className="text-[15px] font-bold text-ink-900">{t(me.name)}</p>
          <span className="mt-0.5 inline-flex items-center gap-1 rounded-full border border-ink-200 px-2 py-0.5 text-[12px] font-semibold text-ink-600"><Globe className="size-3" /> {L('Anyone', 'সবাই')}</span>
        </div>
      </div>
      <textarea autoFocus value={text} onChange={(e) => setText(e.target.value)} rows={5} placeholder={placeholder} className="mt-4 w-full resize-none border-0 bg-transparent text-[16px] leading-relaxed text-ink-900 outline-none placeholder:text-ink-400" />
      {image && (
        <div className="relative mt-2 overflow-hidden rounded-2xl">
          <img src={image} alt="" className="max-h-72 w-full object-cover" />
          <button onClick={() => setImage(null)} className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-ink-900/70 text-white hover:bg-ink-900" aria-label="Remove photo"><X className="size-4" /></button>
        </div>
      )}
      {library && !image && (
        <div className="mt-2 grid grid-cols-4 gap-1.5">
          {LIBRARY.map((src) => (
            <button key={src} onClick={() => { setImage(src); setLibrary(false) }} className="aspect-square overflow-hidden rounded-lg ring-brand-600 hover:ring-2">
              <img src={src} alt="" className="size-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}
      <div className="mt-4">
        <p className="eyebrow mb-2">{L('Topics', 'বিষয়')}</p>
        <div className="flex flex-wrap gap-1.5">
          {INTERESTS.map((it) => (
            <Chip key={it.id} active={tags.includes(it.id)} onClick={() => setTags((v) => (v.includes(it.id) ? v.filter((x) => x !== it.id) : [...v, it.id]))} className="h-8 px-3 text-[12.5px]">
              {tags.includes(it.id) && <Check className="size-3.5" />} {t(it)}
            </Chip>
          ))}
        </div>
      </div>
      <div className="mt-5 flex items-center gap-1 border-t border-ink-150 pt-3">
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={pick} />
        <button onClick={() => fileRef.current?.click()} className="grid size-10 place-items-center rounded-full text-azure-600 hover:bg-azure-50" title={L('Photo from device', 'ডিভাইস থেকে ছবি')}><ImagePlus className="size-5" /></button>
        <button onClick={() => setLibrary((v) => !v)} className="grid size-10 place-items-center rounded-full text-mint-600 hover:bg-mint-50" title={L('Photo library', 'ছবির লাইব্রেরি')}><ImageIcon className="size-5" /></button>
        {user.role === 'facility' && <Button variant="ghost" size="sm" icon={BadgePercent} to="/offers?new=1" onClick={onClose}>{L('Make it an offer', 'অফার হিসেবে দিন')}</Button>}
        {user.role === 'doctor' && <Button variant="ghost" size="sm" icon={Megaphone} to="/promote" onClick={onClose}>{L('Promote', 'প্রচার')}</Button>}
        <Button className="ml-auto" disabled={!text.trim()} onClick={post}>{L('Post', 'পোস্ট করুন')}</Button>
      </div>
    </div>
  )
}

export function Composer() {
  const { db } = useData()
  const { user, requireAuth } = useAuth()
  const { L } = useLang()
  const [open, setOpen] = useState(false)
  const me = user ? actorInfo(db, { kind: user.role, id: user.role === 'patient' ? user.account.id : user.id }) : null
  const start = () => {
    if (requireAuth({ reason: { en: 'Log in to post on Viora', bn: 'ভায়োরায় পোস্ট করতে লগইন করুন' } })) setOpen(true)
  }
  const actions =
    user?.role === 'doctor'
      ? [{ icon: ImageIcon, label: L('Photo', 'ছবি'), tone: 'text-azure-600', onClick: start }, { icon: Sparkles, label: L('Health tip', 'পরামর্শ'), tone: 'text-honey-600', onClick: start }, { icon: Megaphone, label: L('Promote', 'প্রচার'), tone: 'text-coral-600', to: '/promote' }]
      : user?.role === 'facility'
        ? [{ icon: ImageIcon, label: L('Photo', 'ছবি'), tone: 'text-azure-600', onClick: start }, { icon: BadgePercent, label: L('Offer', 'অফার'), tone: 'text-coral-600', to: '/offers?new=1' }, { icon: Megaphone, label: L('Promote', 'প্রচার'), tone: 'text-honey-600', to: '/promote' }]
        : [{ icon: ImageIcon, label: L('Photo', 'ছবি'), tone: 'text-azure-600', onClick: start }, { icon: MessageCircle, label: L('Ask', 'প্রশ্ন'), tone: 'text-honey-600', onClick: start }, { icon: ShieldCheck, label: L('Review', 'রিভিউ'), tone: 'text-mint-600', to: '/find' }]

  return (
    <div className="card px-4 pt-3.5 pb-2">
      <div className="flex items-center gap-3">
        {me ? <ActorAvatar info={me} size={44} /> : <span className="grid size-11 place-items-center rounded-full bg-ink-100"><img src="/brand/viora-mark.png" alt="" className="w-7" /></span>}
        <button onClick={start} className="h-12 min-w-0 flex-1 truncate rounded-full border border-ink-200 px-5 text-left text-[14.5px] font-medium text-ink-500 transition hover:bg-ink-50">
          {user ? L('Start a post', 'পোস্ট লিখুন') : L('Log in to post, comment and book', 'পোস্ট, মন্তব্য ও বুকিং করতে লগইন করুন')}
        </button>
      </div>
      <div className="mt-1.5 flex justify-around">
        {actions.map((a) =>
          a.to ? (
            <Link key={a.label} to={a.to} onClick={(e) => { if (!requireAuth({ reason: { en: 'Log in to continue', bn: 'চালিয়ে যেতে লগইন করুন' } })) e.preventDefault() }} className="flex h-10 items-center gap-2 rounded-lg px-3 text-[13.5px] font-semibold text-ink-600 hover:bg-ink-100">
              <a.icon className={cn('size-5', a.tone)} /> {a.label}
            </Link>
          ) : (
            <button key={a.label} onClick={a.onClick} className="flex h-10 items-center gap-2 rounded-lg px-3 text-[13.5px] font-semibold text-ink-600 hover:bg-ink-100">
              <a.icon className={cn('size-5', a.tone)} /> {a.label}
            </button>
          ),
        )}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title={L('Create a post', 'পোস্ট তৈরি করুন')} size="lg">
        {open && <ComposeBody onClose={() => setOpen(false)} />}
      </Modal>
    </div>
  )
}
