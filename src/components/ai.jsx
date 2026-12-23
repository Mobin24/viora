import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ArrowUp, Sparkles, FileText } from 'lucide-react'
import { useData } from '../lib/store.jsx'
import { useLang } from '../lib/i18n.jsx'
import { answer, SUGGESTED_QUESTIONS, paramDef } from '../lib/ai.js'
import { getRecord, recordTitle } from '../lib/selectors.js'
import { BpChart, LabChart } from './charts.jsx'
import { cn } from '../lib/utils.js'

const TONE = {
  alert: 'border-l-alert-500 bg-alert-50/60',
  honey: 'border-l-honey-500 bg-honey-50/60',
  mint: 'border-l-mint-500 bg-mint-50/60',
  iris: 'border-l-iris-500 bg-iris-50/60',
  coral: 'border-l-coral-500 bg-coral-50/60',
  brand: 'border-l-brand-600 shadow-inset',
  azure: 'border-l-azure-500 bg-azure-50/60',
  ink: 'border-l-ink-400 bg-ink-50',
}

export function SourceLinks({ ids, linkBase = '/records', className }) {
  const { db } = useData()
  const { t, date } = useLang()
  const recs = [...new Set(ids)].map((id) => getRecord(db, id)).filter((r) => r && (linkBase === '/records' || !r.hidden)).slice(0, 4)
  if (!recs.length) return null
  return (
    <div className={cn('flex flex-wrap gap-1.5', className)}>
      {recs.map((r) => (
        <Link key={r.id} to={`${linkBase}/${r.id}`} className="inline-flex max-w-[220px] items-center gap-1 rounded-full bg-canvas px-2 py-0.5 text-[11.5px] font-medium text-ink-600 shadow-card hover:text-brand-700 hover:ring-brand-300">
          <FileText className="size-3 shrink-0" />
          <span className="truncate">{t(recordTitle(r))}</span>
          <span className="shrink-0 text-ink-400">· {date(r.date, 'month')}</span>
        </Link>
      ))}
    </div>
  )
}

export function SummaryCards({ items, linkBase }) {
  return (
    <div className="space-y-2.5">
      {items.map((s) => (
        <div key={s.id} className={cn('rounded-xl border-l-4 px-4 py-3', TONE[s.tone] || TONE.ink)}>
          <p className="text-[14.5px] font-bold text-ink-900">{s.title}</p>
          {s.text && <p className="mt-0.5 text-[13.5px] leading-relaxed text-ink-700">{s.text}</p>}
          <SourceLinks ids={s.sources || []} linkBase={linkBase} className="mt-2" />
        </div>
      ))}
    </div>
  )
}

export function AnswerChart({ chart }) {
  if (!chart) return null
  if (chart.kind === 'bp') return <BpChart readings={chart.series} height={180} />
  if (chart.kind === 'lab') return <LabChart name={chart.name} unit={chart.unit} points={chart.series} def={chart.ref || paramDef(chart.key)} height={180} />
  return null
}

// Chat over one patient's record. `snap` comes from snapshotWithDb.
export function AiChat({ snap, linkBase, intro, compact }) {
  const lang = useLang()
  const { L, t } = lang
  const [messages, setMessages] = useState([])
  const [q, setQ] = useState('')
  const [thinking, setThinking] = useState(false)
  const end = useRef(null)

  useEffect(() => {
    if (messages.length) end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [messages, thinking])

  const ask = (text) => {
    const question = text.trim()
    if (!question || thinking) return
    setQ('')
    setMessages((m) => [...m, { role: 'user', text: question }])
    setThinking(true)
    setTimeout(() => {
      const a = answer(snap, question, lang)
      setMessages((m) => [...m, { role: 'ai', ...a }])
      setThinking(false)
    }, 650)
  }

  return (
    <div className="flex min-h-0 flex-col">
      <div className={cn('space-y-3', compact ? 'max-h-[460px] overflow-y-auto pr-1' : '')}>
        {messages.length === 0 && (
          <div className="rounded-2xl bg-linear-to-br from-brand-50 to-azure-50 p-4">
            <p className="flex items-center gap-2 text-[14.5px] font-bold text-ink-900"><Sparkles className="size-4 text-brand-600" />{intro || L('Ask anything about this history', 'এই ইতিহাস নিয়ে যেকোনো প্রশ্ন করুন')}</p>
            <p className="mt-1 text-[13px] text-ink-600">{L('Answers come only from the saved records, with links to each source.', 'উত্তর আসে শুধু সেভ করা রেকর্ড থেকে, প্রতিটির উৎসের লিংকসহ।')}</p>
          </div>
        )}
        {messages.map((m, i) =>
          m.role === 'user' ? (
            <div key={i} className="flex justify-end">
              <p className="max-w-[85%] rounded-2xl rounded-br-md bg-brand-600 px-3.5 py-2 text-[14px] text-white">{m.text}</p>
            </div>
          ) : (
            <div key={i} className="flex gap-2.5">
              <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-brand-600 text-white"><Sparkles className="size-3.5" /></span>
              <div className="min-w-0 flex-1 space-y-2 rounded-2xl rounded-tl-md bg-canvas px-3.5 py-2.5 shadow-card">
                <p className="text-[14px] leading-relaxed text-ink-800">{m.text}</p>
                {m.bullets?.length > 0 && <ul className="space-y-1 text-[13.5px] text-ink-700">{m.bullets.map((b, j) => <li key={j} className="flex gap-2"><span className="text-brand-600">•</span><span>{b}</span></li>)}</ul>}
                <AnswerChart chart={m.chart} />
                {m.note && <p className="text-[12.5px] text-ink-500">{m.note}</p>}
                <SourceLinks ids={m.sources || []} linkBase={linkBase} />
              </div>
            </div>
          ),
        )}
        {thinking && (
          <div className="flex gap-2.5">
            <span className="grid size-7 place-items-center rounded-full bg-brand-600 text-white"><Sparkles className="size-3.5" /></span>
            <div className="flex items-center gap-1 rounded-2xl bg-canvas px-4 py-3 shadow-card">
              {[0, 1, 2].map((d) => <span key={d} className="size-1.5 animate-pulse rounded-full bg-ink-400" style={{ animationDelay: `${d * 150}ms` }} />)}
            </div>
          </div>
        )}
        <div ref={end} />
      </div>
      <div className="scroll-x -mx-2 mt-2 gap-2.5 px-2 py-2">
        {SUGGESTED_QUESTIONS.map((s) => (
          <button key={s.en} onClick={() => ask(t(s))} className="shrink-0 button px-3 py-1.5 text-[12.5px] font-medium text-ink-700 hover:border-brand-400 hover:text-brand-700">
            {t(s)}
          </button>
        ))}
      </div>
      <form className="relative mt-2" onSubmit={(e) => { e.preventDefault(); ask(q) }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} className="field pr-12" placeholder={L('e.g. Have I taken Azithromycin before?', 'যেমন: আগে কখনো অ্যাজিথ্রোমাইসিন খেয়েছি?')} />
        <button type="submit" disabled={!q.trim() || thinking} aria-label={L('Ask', 'জিজ্ঞেস করুন')} className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-xl bg-brand-600 text-white disabled:bg-ink-200">
          <ArrowUp className="size-4" />
        </button>
      </form>
      <p className="mt-2 text-[11.5px] text-ink-400">{L('This demo helper reads saved records only. It does not replace your doctor.', 'এই ডেমো সহায়ক শুধু সেভ করা রেকর্ড পড়ে, ডাক্তারের বিকল্প নয়।')}</p>
    </div>
  )
}
