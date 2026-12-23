import { Link } from 'react-router'
import { CalendarDays, ChevronRight, FlaskConical, MapPin, UserCheck } from 'lucide-react'
import { Badge, Button } from './ui.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useData } from '../lib/store.jsx'
import { useLang } from '../lib/i18n.jsx'
import { getFacility } from '../lib/selectors.js'
import { noticeImage, noticesFor } from '../lib/notices.js'
import { LAB_TESTS } from '../data/catalog.js'
import { cn } from '../lib/utils.js'

export function NoticeCard({ notice, wide, children }) {
  const { db } = useData()
  const { L, t, date } = useLang()
  const place = notice.facilityId ? getFacility(db, notice.facilityId) : null
  return (
    <article className={cn('card flex flex-col overflow-hidden', wide && 'md:flex-row')}>
      <div className={cn('relative aspect-[2/1] shrink-0', wide && 'md:aspect-auto md:min-h-60 md:w-[44%]')}>
        <img src={noticeImage(notice.image)} alt="" loading="lazy" className={cn('absolute inset-0 size-full object-cover', notice.image === 'eye-exam' && 'object-[50%_32%]')} />
        <span className="absolute top-3 left-3"><Badge tone="ink">{L('Demo notice', 'ডেমো বার্তা')}</Badge></span>
      </div>
      <div className={cn('flex flex-1 flex-col p-5', wide && 'md:justify-center md:p-7')}>
        {notice.reason && <p className="mb-2 flex items-start gap-2 text-[14px] font-semibold text-brand-700"><UserCheck className="mt-0.5 size-4 shrink-0" />{notice.reason}</p>}
        <h3 className="text-[18px] leading-snug">{t(notice.title)}</h3>
        <p className="mt-1.5 text-[14.5px]">{t(notice.body)}</p>
        <div className="mt-3 mb-4 space-y-1 text-[13.5px] text-ink-600">
          {notice.date && <p className="flex items-center gap-2"><CalendarDays className="size-4 shrink-0" />{date(notice.date, 'full')}</p>}
          {place && <p className="flex items-center gap-2"><MapPin className="size-4 shrink-0" />{t(place.name)}</p>}
        </div>
        <div className={wide ? '' : 'mt-auto'}>
          {children || (notice.test
            ? <Button size="sm" icon={FlaskConical} to={`/find?tab=tests&q=${encodeURIComponent(LAB_TESTS[notice.test].short)}`}>{L('See test price', 'পরীক্ষার দাম দেখুন')}</Button>
            : place && <Button size="sm" icon={MapPin} to={`/facility/${place.id}`}>{L('See the place', 'জায়গা দেখুন')}</Button>)}
        </div>
      </div>
    </article>
  )
}

// Home shows one notice only: the one that fits this patient best.
export function HomeNotice({ data }) {
  const { db } = useData()
  const { user } = useAuth()
  const i = useLang()
  const top = noticesFor(db, { snap: data.snap, members: user.members }, i, data.now)[0]
  if (!top) return null
  return (
    <section className="min-w-0 lg:order-last lg:col-span-2">
      <div className="mb-3 flex items-center justify-between gap-3 px-1">
        <h2 className="text-[16px]">{i.L('Health notices', 'স্বাস্থ্য বার্তা')}</h2>
        <Link to="/notices" className="inline-flex items-center gap-1 py-1 text-[13.5px] font-semibold text-brand-700">{i.L('See all', 'সব দেখুন')}<ChevronRight className="size-4" /></Link>
      </div>
      <NoticeCard notice={top} wide />
    </section>
  )
}
