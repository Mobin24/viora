import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { CalendarCheck, CircleCheck, Clock, Home, KeyRound, MapPin } from 'lucide-react'
import { Modal, Button, Avatar, Badge, Field, InfoNote } from './ui.jsx'
import { useData } from '../lib/store.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useLang } from '../lib/i18n.jsx'
import { useNow } from '../lib/hooks.js'
import { bookAppointment } from '../lib/actions.js'
import { getFacility, specialtyLabel } from '../lib/selectors.js'
import { LAB_TESTS } from '../data/catalog.js'
import { cn, isoDate } from '../lib/utils.js'

function slotsBetween(from, to, step) {
  const [fh, fm] = from.split(':').map(Number)
  const [th, tm] = to.split(':').map(Number)
  const out = []
  for (let m = fh * 60 + fm; m < th * 60 + tm; m += step) out.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`)
  return out
}

function isFull(date, time) {
  let h = 0
  for (const ch of date + time) h = (h * 33 + ch.charCodeAt(0)) >>> 0
  return h % 5 === 0
}

function BookingBody({ onClose, doctor, facility, offer, preset }) {
  const { L, t, date: fmtDate, time, money, n, digits } = useLang()
  const { db, update } = useData()
  const { user } = useAuth()
  const now = useNow(60000)
  const [memberId, setMemberId] = useState(user.patient.id)
  const [day, setDay] = useState(null)
  const [slot, setSlot] = useState(null)
  const [reason, setReason] = useState(offer ? t(offer.title) : preset?.length ? preset.map((k) => LAB_TESTS[k]?.short).join(', ') : '')
  const [home, setHome] = useState(false)
  const [done, setDone] = useState(null)

  const place = doctor ? getFacility(db, doctor.chambers[0]?.facilityId || doctor.facilityId) : facility

  const days = useMemo(() => {
    const out = []
    const d0 = new Date(now)
    for (let i = 0; out.length < 7 && i < 14; i++) {
      const d = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i)
      if (doctor) {
        const ch = doctor.chambers.find((c) => c.days.includes(d.getDay()))
        if (ch) out.push({ iso: isoDate(d.getTime()), d, chamber: ch })
      } else if (offer?.eventDate) {
        if (isoDate(d.getTime()) === offer.eventDate) out.push({ iso: offer.eventDate, d })
      } else {
        out.push({ iso: isoDate(d.getTime()), d })
      }
    }
    return out
  }, [now, doctor, offer])

  const selectedDay = days.find((d) => d.iso === (day ?? days[0]?.iso))
  const slots = useMemo(() => {
    if (!selectedDay) return []
    const list = doctor
      ? slotsBetween(selectedDay.chamber.from, selectedDay.chamber.to, 15)
      : offer?.eventTime
        ? slotsBetween(offer.eventTime.split('–')[0], offer.eventTime.split('–')[1], 30)
        : slotsBetween('07:30', '20:00', 30)
    const isToday = selectedDay.iso === isoDate(now)
    const nowMin = new Date(now).getHours() * 60 + new Date(now).getMinutes()
    return list.map((s) => {
      const [h, m] = s.split(':').map(Number)
      return { time: s, past: isToday && h * 60 + m <= nowMin + 10, full: isFull(selectedDay.iso, s) }
    })
  }, [selectedDay, doctor, offer, now])

  const member = user.members.find((m) => m.id === memberId) || user.patient
  const seenBefore = doctor && db.records.some((r) => r.patientId === memberId && r.doctorId === doctor.id)
  const fee = doctor ? (seenBefore ? doctor.fee?.followUp : doctor.fee?.new) : null
  const tests = offer ? offer.tests : []
  const testTotal = offer ? offer.price : 0
  const total = doctor ? fee : testTotal + (home ? 200 : 0)

  const confirm = () => {
    const appt = update((draft, ts) =>
      bookAppointment(draft, ts, {
        patientId: memberId, doctorId: doctor?.id || null, facilityId: doctor ? place?.id : facility.id, offerId: offer?.id || null,
        date: selectedDay.iso, time: slot, reason: { en: reason || 'Consultation', bn: reason || 'পরামর্শ' },
      }),
    )
    setDone(appt)
  }

  if (done) {
    return (
      <div className="pb-2 text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-mint-50 text-mint-600 animate-pop">
          <CircleCheck className="size-9" />
        </span>
        <h3 className="mt-4 text-[20px] font-extrabold text-ink-900">{doctor ? L('Serial booked', 'সিরিয়াল নিশ্চিত') : L('Test booked', 'টেস্ট বুক হয়েছে')}</h3>
        <div className="mx-auto mt-4 max-w-sm rounded-2xl border border-ink-150 bg-ink-50 p-4 text-left">
          {doctor && done.serial != null && (
            <p className="text-[13px] font-semibold text-ink-500">
              {L('Serial', 'সিরিয়াল')} <span className="num ml-1 text-[28px] font-extrabold text-brand-700">#{digits(done.serial)}</span>
            </p>
          )}
          <p className="mt-1 text-[15px] font-bold text-ink-900">{doctor ? t(doctor.name) : t(facility.name)}</p>
          <p className="mt-1 flex items-center gap-1.5 text-[13.5px] text-ink-600"><CalendarCheck className="size-4" /> {fmtDate(done.date, 'weekday')} · {time(done.time)}</p>
          {place && <p className="mt-1 flex items-center gap-1.5 text-[13.5px] text-ink-600"><MapPin className="size-4" /> {t(place.name)}{doctor && selectedDay?.chamber?.room ? ` · ${L('Room', 'কক্ষ')} ${selectedDay.chamber.room}` : ''}</p>}
          <p className="mt-1 text-[13.5px] text-ink-600">{L('For', 'রোগী')}: <b className="text-ink-800">{t(member.name)}</b></p>
        </div>
        {doctor && (
          <InfoNote icon={KeyRound} className="mx-auto mt-4 max-w-sm text-left">
            {L('At the chamber, the doctor will ask for a one-time code so they can see your history. You can make one in Share.', 'চেম্বারে ডাক্তার আপনার ইতিহাস দেখতে একটি এককালীন কোড চাইবেন। শেয়ার পেজ থেকে কোড তৈরি করতে পারবেন।')}
          </InfoNote>
        )}
        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
          {doctor && <Button variant="secondary" to="/share" onClick={onClose}>{L('Prepare a code', 'কোড তৈরি করুন')}</Button>}
          <Button onClick={onClose}>{L('Done', 'ঠিক আছে')}</Button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center gap-3 rounded-2xl border border-ink-150 p-3">
        {doctor ? <Avatar src={doctor.photo} name={doctor.name.en} size={48} verified /> : <Avatar name={facility.name.en} color={facility.color} short={facility.short} square size={48} />}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-bold text-ink-900">{doctor ? t(doctor.name) : offer ? t(offer.title) : t(facility.name)}</p>
          <p className="truncate text-[13px] text-ink-500">{doctor ? `${t(specialtyLabel(doctor.specialty))} · ${t(place?.name)}` : t(facility.name)}</p>
        </div>
        {total != null && (
          <div className="text-right">
            <p className="num text-[17px] font-extrabold text-ink-900">{total === 0 ? L('Free', 'ফ্রি') : money(total)}</p>
            {doctor && <p className="text-[11.5px] text-ink-500">{seenBefore ? L('Follow-up fee', 'ফলো-আপ ফি') : L('New patient fee', 'নতুন রোগীর ফি')}</p>}
          </div>
        )}
      </div>

      {user.members.length > 1 && (
        <div className="mt-5">
          <p className="label">{L('Booking for', 'কার জন্য')}</p>
          <div className="scroll-x">
            {user.members.map((m) => (
              <button key={m.id} type="button" onClick={() => setMemberId(m.id)} className={cn('flex shrink-0 items-center gap-2 rounded-full border py-1 pr-3.5 pl-1 text-[13px] font-semibold transition', m.id === memberId ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-ink-200 text-ink-700 hover:bg-ink-50')}>
                <Avatar name={m.name.en} size={26} />
                {t(m.name).split(' ')[0]}
                {m.id === user.account.id && <span className="text-ink-400">({L('me', 'আমি')})</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5">
        <p className="label">{L('Day', 'দিন')}</p>
        {days.length === 0 ? (
          <p className="text-[14px] text-ink-500">{L('No days available in the next two weeks.', 'আগামী দুই সপ্তাহে কোনো দিন খালি নেই।')}</p>
        ) : (
          <div className="scroll-x">
            {days.map((d) => {
              const active = d.iso === selectedDay?.iso
              return (
                <button key={d.iso} type="button" onClick={() => { setDay(d.iso); setSlot(null) }} className={cn('flex w-[68px] shrink-0 flex-col items-center rounded-2xl border py-2.5 transition', active ? 'border-brand-600 bg-brand-600 text-white' : 'border-ink-200 bg-white text-ink-800 hover:border-ink-300')}>
                  <span className={cn('text-[12px] font-semibold', active ? 'text-white/80' : 'text-ink-500')}>{d.iso === isoDate(now) ? L('Today', 'আজ') : fmtDate(d.iso, 'wd')}</span>
                  <span className="num text-[20px] leading-tight font-extrabold">{n(d.d.getDate())}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {selectedDay && (
        <div className="mt-5">
          <p className="label flex items-center gap-1.5"><Clock className="size-4 text-ink-400" /> {doctor ? L('Time (serials every 15 min)', 'সময় (প্রতি ১৫ মিনিটে সিরিয়াল)') : L('Time', 'সময়')}</p>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
            {slots.map((s) => (
              <button
                key={s.time}
                type="button"
                disabled={s.past || s.full}
                onClick={() => setSlot(s.time)}
                className={cn(
                  'h-10 rounded-xl border text-[13px] font-semibold transition',
                  slot === s.time ? 'border-brand-600 bg-brand-50 text-brand-800 ring-2 ring-brand-600/20' : 'border-ink-200 text-ink-700 hover:border-ink-300',
                  (s.past || s.full) && 'border-ink-100 bg-ink-50 text-ink-300 line-through hover:border-ink-100',
                )}
              >
                {time(s.time).replace(/ (AM|PM)$/, (m) => m.toLowerCase())}
              </button>
            ))}
          </div>
        </div>
      )}

      {offer && tests.length > 0 && (
        <div className="mt-5 rounded-2xl border border-ink-150">
          {tests.map((k) => (
            <div key={k} className="flex items-center justify-between border-b border-ink-100 px-3.5 py-2.5 text-[13.5px] last:border-0">
              <span className="text-ink-700">{t(LAB_TESTS[k].name)}</span>
              <span className="num text-ink-400 line-through">{facility.tests[k] ? money(facility.tests[k]) : ''}</span>
            </div>
          ))}
          <div className="flex items-center justify-between bg-ink-50 px-3.5 py-2.5 text-[14px] font-bold">
            <span>{L('Offer price', 'অফার মূল্য')}</span>
            <span className="num text-mint-700">{testTotal === 0 ? L('Free', 'ফ্রি') : money(testTotal)}</span>
          </div>
        </div>
      )}
      {!doctor && !offer?.eventDate && (
        <button type="button" onClick={() => setHome((v) => !v)} className={cn('mt-3 flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition', home ? 'border-brand-600 bg-brand-50' : 'border-ink-200 hover:bg-ink-50')}>
          <Home className="size-5 text-brand-700" />
          <span className="flex-1 text-[14px] font-semibold text-ink-800">{L('Home sample collection', 'বাসা থেকে নমুনা সংগ্রহ')}</span>
          <Badge tone="ink">+{money(200)}</Badge>
        </button>
      )}

      <Field label={doctor ? L('Reason for visit', 'কী সমস্যা') : L('Note for the lab', 'ল্যাবের জন্য নোট')} optional className="mt-5">
        <input className="field" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={doctor ? L('e.g. Fever for 2 days', 'যেমন: ২ দিন ধরে জ্বর') : ''} />
      </Field>

      <Button size="lg" block className="mt-6" disabled={!slot || !selectedDay} onClick={confirm} icon={CalendarCheck}>
        {slot ? `${L('Confirm', 'নিশ্চিত করুন')} · ${fmtDate(selectedDay.iso, 'short')}, ${time(slot)}` : L('Pick a time', 'সময় বেছে নিন')}
      </Button>
      <p className="mt-3 text-center text-[12.5px] text-ink-500">{L('Pay at the counter. Free cancellation until 2 hours before.', 'কাউন্টারে পরিশোধ করুন। ২ ঘণ্টা আগে পর্যন্ত বিনা খরচে বাতিল।')}</p>
      {doctor && (
        <p className="mt-2 text-center text-[12.5px] text-ink-400">
          <Link to={`/doctor/${doctor.id}`} onClick={onClose} className="hover:underline">{L('View doctor’s profile', 'ডাক্তারের প্রোফাইল দেখুন')}</Link>
        </p>
      )}
    </div>
  )
}

export default function BookingSheet({ open, onClose, doctor, facility, offer, tests }) {
  const { L } = useLang()
  const { user } = useAuth()
  if (!open || user?.role !== 'patient') return null
  return (
    <Modal open onClose={onClose} title={doctor ? L('Book a serial', 'সিরিয়াল নিন') : L('Book a test', 'টেস্ট বুক করুন')} size="lg">
      <BookingBody onClose={onClose} doctor={doctor} facility={facility} offer={offer} preset={tests} />
    </Modal>
  )
}
