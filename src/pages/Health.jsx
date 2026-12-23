import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Sparkles, Pill, CalendarClock, Activity, Droplet, ShieldAlert, Share2 } from 'lucide-react'
import Gate from '../components/Gate.jsx'
import { AiChat, SummaryCards } from '../components/ai.jsx'
import { BpChart, LabChart } from '../components/charts.jsx'
import { Avatar, Badge, Button, Chip, EmptyState, SectionTitle } from '../components/ui.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useData } from '../lib/store.jsx'
import { useLang } from '../lib/i18n.jsx'
import { useDocumentTitle, useNow } from '../lib/hooks.js'
import { patientSummary, snapshotWithDb, paramDef } from '../lib/ai.js'
import { TIMINGS, LAB_TESTS } from '../data/catalog.js'
import { ageFrom, daysBetween } from '../lib/utils.js'

const TREND_KEYS = ['ldl', 'tc', 'hba1c', 'fbs', 'tsh', 'hb', 'creatinine', 'egfr', 'vitd', 'plt']

export default function HealthPage() {
  return <Gate role="patient"><Health /></Gate>
}

function Health() {
  const { db } = useData()
  const { user } = useAuth()
  const lang = useLang()
  const { L, t, n, date, digits } = lang
  const now = useNow(60000)
  const p = user.patient
  useDocumentTitle(L('My health', 'আমার স্বাস্থ্য'))

  const snap = useMemo(() => snapshotWithDb(db, p.id, now), [db, p.id, now])
  const summary = useMemo(() => patientSummary(snap, lang), [snap, lang])
  const trendKeys = TREND_KEYS.filter((k) => snap.labs[k]?.filter((x) => typeof x.value === 'number').length > 1)
  const [trend, setTrend] = useState(null)
  const activeKey = trendKeys.includes(trend) ? trend : trendKeys[0]
  const def = activeKey ? paramDef(activeKey) : null

  return (
    <div className="mx-auto max-w-[1200px] px-3 pt-4 pb-16 sm:px-4 lg:px-6 lg:pt-6">
      <div className="card flex flex-wrap items-center gap-4 p-4 sm:p-5">
        <Avatar src={p.photo} name={p.name.en} size={60} />
        <div className="min-w-0 flex-1">
          <p className="eyebrow">{L('Health summary', 'স্বাস্থ্য সারাংশ')}</p>
          <h1 className="text-[22px] font-bold tracking-tight text-ink-900">{t(p.name)}</h1>
          <p className="text-[13.5px] text-ink-500">
            {L(`${ageFrom(p.dob, now)} yrs`, `${n(ageFrom(p.dob, now))} বছর`)} · {p.sex === 'M' ? L('Male', 'পুরুষ') : L('Female', 'নারী')} · {L('Blood', 'রক্ত')} <b className="text-alert-600">{p.blood}</b> · <span className="font-mono">{p.id}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" icon={ShieldAlert} to="/emergency">{L('Emergency card', 'জরুরি কার্ড')}</Button>
          <Button icon={Share2} to="/share">{L('Share with doctor', 'ডাক্তারকে দেখান')}</Button>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-5">
          <section className="card p-4 sm:p-5">
            <SectionTitle
              title={<span className="flex items-center gap-2"><Sparkles className="size-[18px] text-brand-600" />{L('What your records say', 'আপনার রেকর্ড যা বলছে')}</span>}
              sub={L(`Made automatically from ${snap.records.length} records. Tap a source to check it.`, `${n(snap.records.length)}টি রেকর্ড থেকে নিজে নিজে তৈরি। উৎসে ট্যাপ করে যাচাই করুন।`)}
            />
            <SummaryCards items={summary} />
          </section>

          <section className="card p-4 sm:p-5">
            <SectionTitle title={<span className="flex items-center gap-2"><Activity className="size-[18px] text-azure-600" />{L('Blood pressure', 'রক্তচাপ')}</span>} sub={snap.bp.length ? L(`${snap.bp.length} clinic readings`, `চেম্বারের ${n(snap.bp.length)}টি রিডিং`) : null} />
            {snap.bp.length > 1 ? <BpChart readings={snap.bp} /> : <EmptyState title={L('Not enough readings yet', 'যথেষ্ট রিডিং নেই')} className="py-6" />}
          </section>

          {activeKey && (
            <section className="card p-4 sm:p-5">
              <SectionTitle title={<span className="flex items-center gap-2"><Droplet className="size-[18px] text-alert-500" />{L('Test results over time', 'সময়ের সাথে পরীক্ষার ফল')}</span>} />
              <div className="scroll-x -mx-2 mb-2 gap-2.5 px-2 py-2">
                {trendKeys.map((k) => <Chip key={k} active={k === activeKey} onClick={() => setTrend(k)}>{paramDef(k).name}</Chip>)}
              </div>
              <LabChart name={def.name} unit={def.unit} points={snap.labs[activeKey]} def={def} />
              <p className="mt-2 text-[12.5px] text-ink-500">{L('Normal', 'স্বাভাবিক')}: {def.ref} {def.unit}</p>
            </section>
          )}
        </div>

        <div className="min-w-0 space-y-5">
          <section className="card p-4 sm:p-5 lg:sticky lg:top-[88px]">
            <SectionTitle title={L('Ask about this record', 'রেকর্ড নিয়ে জিজ্ঞেস করুন')} />
            <AiChat snap={snap} compact />
          </section>

          <section className="card p-4 sm:p-5">
            <SectionTitle title={<span className="flex items-center gap-2"><Pill className="size-[18px] text-brand-600" />{L('Medicines now', 'এখনকার ওষুধ')}</span>} action={snap.chronicSrc && <Link to={`/records/${snap.chronicSrc.id}`} className="text-[13px] font-semibold text-brand-700 hover:underline">{L('Prescription', 'প্রেসক্রিপশন')}</Link>} />
            {snap.currentMeds.length === 0 ? <p className="text-[14px] text-ink-500">{L('No medicines right now.', 'এখন কোনো ওষুধ নেই।')}</p> : (
              <ul className="divide-y divide-ink-100">
                {snap.currentMeds.map((m) => {
                  const left = daysBetween(snap.today, m.refillOn)
                  return (
                    <li key={m.drug + m.recordId} className="flex items-start gap-3 py-2.5">
                      <span className="mt-1 size-2 shrink-0 rounded-full bg-brand-500" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[14.5px] font-semibold text-ink-900">{m.drug} <span className="font-normal text-ink-500">{m.strength}</span></p>
                        <p className="text-[12.5px] text-ink-500"><span className="font-mono">{digits(m.dose)}</span> · {t(TIMINGS[m.timing])} · {L('since', 'থেকে')} {date(m.since, 'month')}</p>
                      </div>
                      {m.chronic ? <Badge size="xs" tone={left < 7 ? 'honey' : 'ink'}>{left < 0 ? L('Refill due', 'আবার কিনুন') : L(`${left}d left`, `${n(left)} দিন বাকি`)}</Badge> : <Badge size="xs" tone="azure">{L('Short course', 'স্বল্প কোর্স')}</Badge>}
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          {snap.due.length > 0 && (
            <section className="card p-4 sm:p-5">
              <SectionTitle title={<span className="flex items-center gap-2"><CalendarClock className="size-[18px] text-honey-600" />{L('Due soon', 'শিগগির করণীয়')}</span>} />
              <ul className="space-y-2">
                {snap.due.map((d, i) => (
                  <li key={i} className="flex items-center gap-3 inset rounded-xl px-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-semibold text-ink-900">{d.kind === 'vaccine' ? t(d.title) : t(LAB_TESTS[d.test]?.name)}</p>
                      <p className="text-[12.5px] text-ink-500">{d.advised ? L(`Advised on ${date(d.date)}`, `${date(d.date)}-এ পরামর্শ`) : date(d.date)}</p>
                    </div>
                    {d.overdue && <Badge size="xs" tone="alert">{L('Overdue', 'সময় পার')}</Badge>}
                    {d.kind === 'test' && <Button size="xs" variant="soft" to={`/find?tab=tests&q=${LAB_TESTS[d.test]?.short || ''}`}>{L('Compare prices', 'দাম তুলনা')}</Button>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

