import { useMemo } from 'react'
import { Link } from 'react-router'
import { CalendarCheck, Check, ChevronRight, Pill, Syringe } from 'lucide-react'
import { useData } from '../lib/store.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useLang } from '../lib/i18n.jsx'
import { useNow } from '../lib/hooks.js'
import { getDoctor, getFacility } from '../lib/selectors.js'
import { toggleMedTaken } from '../lib/actions.js'
import { snapshotWithDb } from '../lib/ai.js'
import { TIMINGS, LAB_TESTS } from '../data/catalog.js'
import { cn, isoDate } from '../lib/utils.js'

export function usePatientToday() {
  const { db } = useData()
  const { user } = useAuth()
  const now = useNow(30000)
  return useMemo(() => {
    if (user?.role !== 'patient') return null
    const snap = snapshotWithDb(db, user.patient.id, now)
    const today = isoDate(now)
    const taken = db.medLog[user.patient.id]?.[today] || []
    const appt = db.appointments
      .filter((a) => a.patientId === user.patient.id && a.date >= today && a.status === 'booked')
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0]
    const q = appt?.doctorId ? db.queue[appt.doctorId] : null
    return { snap, taken, today, appt, serving: q && q.date === appt.date ? q.serving : null, now }
  }, [db, user, now])
}

export function NextVisit({ data }) {
  const { L, t, date, time, n } = useLang()
  const { db } = useData()
  const { appt, serving, today } = data
  if (!appt) {
    return (
      <Link to="/find" className="card flex items-center gap-4 p-5">
        <span className="chip"><CalendarCheck className="size-5" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] text-ink-500">{L('Next visit', 'পরের ভিজিট')}</span>
          <span className="block text-[15.5px] font-semibold text-ink-900">{L('Book a serial', 'সিরিয়াল নিন')}</span>
        </span>
        <ChevronRight className="size-5 text-ink-400" />
      </Link>
    )
  }
  const doc = appt.doctorId ? getDoctor(db, appt.doctorId) : null
  return (
    <Link to="/me" className="card flex items-center gap-4 p-5">
      <span className="chip"><CalendarCheck className="size-5" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] text-ink-500">{L('Next visit', 'পরের ভিজিট')} · {appt.date === today ? L('today', 'আজ') : date(appt.date, 'weekday')}, {time(appt.time)}</span>
        <span className="block text-[15.5px] font-semibold text-ink-900">{t(doc?.name || getFacility(db, appt.facilityId)?.name)}</span>
        {appt.serial && (
          <span className="mt-0.5 block text-[13px] text-ink-600">
            {L('Your serial', 'আপনার সিরিয়াল')} <b className="num">{n(appt.serial)}</b>
            {serving ? <> · {L('now serving', 'এখন চলছে')} <b className="num">{n(serving)}</b></> : null}
          </span>
        )}
      </span>
      <ChevronRight className="size-5 shrink-0 text-ink-400" />
    </Link>
  )
}

export function TodayMedicines({ data, className }) {
  const { L, t, time, n } = useLang()
  const { update } = useData()
  const { user } = useAuth()
  const { snap, taken, today, now } = data
  const at = new Date(now)
  const nowMin = at.getHours() * 60 + at.getMinutes()
  const meds = snap.currentMeds.filter((m) => TIMINGS[m.timing]?.at && m.timing !== 'weekly')
  const done = meds.filter((m) => taken.includes(m.drug)).length
  return (
    <section className={cn('card p-5', className)}>
      <div className="flex items-center gap-3">
        <span className="chip chip--pink chip--sm"><Pill className="size-[18px]" /></span>
        <h2 className="flex-1 text-[16px]">{L('Today’s medicines', 'আজকের ওষুধ')}</h2>
        <span className="num text-[13px] font-semibold text-ink-500">{n(done)}/{n(meds.length)}</span>
      </div>
      {meds.length === 0 ? (
        <p className="mt-4 text-[14px] text-ink-500">{L('No daily medicines.', 'নিয়মিত কোনো ওষুধ নেই।')}</p>
      ) : (
        <>
          <div className="progress mt-4" role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={meds.length} aria-label={L('Medicines taken today', 'আজ খাওয়া ওষুধ')}>
            <div className="progress__fill" style={{ width: `${(done / meds.length) * 100}%` }} />
          </div>
          <ul className="mt-3">
            {meds.map((m) => {
              const isTaken = taken.includes(m.drug)
              const hour = TIMINGS[m.timing].at
              const [h, mm] = hour.split(':').map(Number)
              const late = !isTaken && nowMin > h * 60 + mm + 30
              return (
                <li key={m.drug}>
                  <button type="button" role="checkbox" aria-checked={isTaken} onClick={() => update((d) => toggleMedTaken(d, user.patient.id, today, m.drug))} className="flex w-full items-center gap-3.5 rounded-2xl px-1 py-2.5 text-left">
                    <span className={cn('grid size-8 shrink-0 place-items-center rounded-full transition duration-150', isTaken ? 'text-brand-600 shadow-inset' : 'shadow-card')}>{isTaken && <Check className="size-4" strokeWidth={3} />}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold text-ink-900">{m.drug} {m.strength}</span>
                      <span className={cn('block text-[13px]', late ? 'font-semibold text-honey-700' : 'text-ink-500')}>{time(hour)} · {t(TIMINGS[m.timing])}{late && ` · ${L('late', 'দেরি')}`}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
      {snap.due.length > 0 && (
        <div className="mt-3 space-y-1.5 border-t border-ink-150 pt-3">
          {snap.due.slice(0, 2).map((d) => (
            <p key={d.recordId + (d.test || '')} className="flex items-center gap-2 text-[13.5px] text-ink-600">
              <Syringe className="size-4 shrink-0" />
              <span className="truncate">{d.kind === 'vaccine' ? t(d.title) : t(LAB_TESTS[d.test].name)} · <b className={d.overdue ? 'text-alert-700' : 'text-ink-800'}>{d.overdue ? L('overdue', 'বাকি') : L('due', 'সময় হয়েছে')}</b></span>
            </p>
          ))}
        </div>
      )}
    </section>
  )
}
