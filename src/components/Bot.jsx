import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { ArrowUp, MessageCircle, Phone, X } from 'lucide-react'
import { AnswerChart, SourceLinks } from './ai.jsx'
import { Button, IconButton } from './ui.jsx'
import { LogoMark } from './Logo.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useData } from '../lib/store.jsx'
import { makeI18n, useLang } from '../lib/i18n.jsx'
import { generateShare } from '../lib/actions.js'
import { liveGrantFor } from '../lib/selectors.js'
import { snapshotWithDb } from '../lib/ai.js'
import { respond, starters } from '../lib/bot.js'
import { cn } from '../lib/utils.js'

export default function Bot() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const { L } = useLang()
  const chartPid = user?.role === 'doctor' ? pathname.match(/^\/chart\/([^/]+)/)?.[1] : null
  // A new person, or a new chart, starts a clean conversation.
  const scope = `${user?.key || 'guest'}:${user?.patient?.id || ''}:${chartPid || ''}`
  const lifted = /\/prescribe/.test(pathname)
  return (
    <div className="no-print">
      {open && <Panel key={scope} chartPid={chartPid} onClose={() => setOpen(false)} />}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? L('Close assistant', 'সহকারী বন্ধ করুন') : L('Open Viora Assistant', 'ভায়োরা অ্যাসিস্ট্যান্ট খুলুন')}
        className={cn('button fixed right-4 z-40 grid size-14 place-items-center text-brand-700 lg:right-8', lifted ? 'bottom-[150px] lg:bottom-24' : 'bottom-[84px] lg:bottom-8', open && 'max-lg:hidden')}
      >
        {open ? <X className="size-6" /> : <MessageCircle className="size-6" />}
      </button>
    </div>
  )
}

function Panel({ chartPid, onClose }) {
  const ui = useLang()
  const { L } = ui
  const { db, update } = useData()
  const { user, openLogin } = useAuth()
  const navigate = useNavigate()
  const [messages, setMessages] = useState([])
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const last = useRef(null)
  const end = useRef(null)
  const input = useRef(null)

  const allowedPid = (now) => {
    if (user?.role === 'patient') return user.patient.id
    return chartPid && liveGrantFor(db, user.id, chartPid, now) ? chartPid : null
  }
  const linkBase = chartPid ? `/chart/${chartPid}/r` : '/records'
  const chips = useMemo(() => starters(user, !!chartPid, ui), [user, chartPid, ui])

  useEffect(() => { input.current?.focus() }, [])
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [messages, busy])

  const ask = (raw) => {
    const text = raw.trim()
    if (!text || busy) return
    setQ('')
    setMessages((m) => [...m, { me: true, text }])
    setBusy(true)
    setTimeout(() => {
      const now = Date.now()
      // Reply in the language of the question: Bangla script gets Bangla.
      const i = /[\u0980-\u09ff]/.test(text) ? makeI18n('bn') : ui
      const pid = allowedPid(now)
      const source = chartPid ? { ...db, records: db.records.filter((r) => !r.hidden) } : db
      const res = respond(text, { user, db, snap: pid ? snapshotWithDb(source, pid, now) : null, last: last.current, i })
      if (res.act === 'code') {
        const s = update((d, at) => generateShare(d, at, { patientId: pid, minutes: 30 }))
        res.code = s.code
        res.text = i.L('Give this code to your doctor. It works once, for 5 minutes, and opens your record for 30 minutes.', 'এই কোড ডাক্তারকে দিন। একবার কাজ করবে, মেয়াদ ৫ মিনিট। রেকর্ড ৩০ মিনিট খোলা থাকবে।')
        res.links = [{ label: i.L('See QR or cancel', 'QR দেখুন বা বাতিল করুন'), to: '/share' }]
      }
      if (res.act === 'login') res.links = [{ label: i.L('Log in', 'লগইন'), login: true }]
      last.current = res.last || null
      setMessages((m) => [...m, res])
      setBusy(false)
    }, 450)
  }
  const follow = (l) => {
    if (l.login) return openLogin({ role: 'patient' })
    navigate(l.to)
    if (window.innerWidth < 1024) onClose()
  }

  return (
    <section
      role="dialog"
      aria-label={L('Viora Assistant', 'ভায়োরা অ্যাসিস্ট্যান্ট')}
      className="fixed inset-x-0 bottom-0 z-50 flex h-[82dvh] flex-col rounded-t-[1.75rem] bg-canvas shadow-pop animate-rise lg:inset-x-auto lg:right-8 lg:bottom-[104px] lg:h-[min(620px,calc(100dvh-140px))] lg:w-[400px] lg:rounded-[1.75rem]"
    >
      <header className="flex items-center gap-3 px-5 pt-4 pb-3">
        <span className="grid size-11 place-items-center rounded-full shadow-card"><LogoMark className="h-5" /></span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[16px] leading-tight">{L('Viora Assistant', 'ভায়োরা অ্যাসিস্ট্যান্ট')}</h2>
          <p className="text-[12.5px] text-ink-500">{L('Demo helper, not a doctor', 'ডেমো সহায়ক, ডাক্তার নয়')}</p>
        </div>
        <IconButton icon={X} label={L('Close', 'বন্ধ')} onClick={onClose} />
      </header>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-3" aria-live="polite">
        {!messages.length && <p className="text-[15px]">{L('Ask in English, Bangla or Banglish.', 'বাংলা, ইংরেজি বা Banglish-এ জিজ্ঞেস করুন।')}</p>}
        {messages.map((m, k) => (m.me ? (
          <p key={k} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-brand-600 px-4 py-2.5 text-[14.5px] text-white">{m.text}</p>
        ) : (
          <div key={k} className={cn('max-w-[94%] space-y-2.5 rounded-2xl rounded-bl-md px-4 py-3 text-[14.5px] text-ink-800', m.tone === 'alert' ? 'bg-alert-50 font-medium text-alert-800' : 'shadow-card')}>
            <p>{m.text}</p>
            {m.code && <p className="font-mono text-[32px] leading-none font-bold tracking-[0.12em] text-ink-900">{m.code}</p>}
            {m.bullets?.length > 0 && <ul className="list-disc space-y-1 pl-4">{m.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul>}
            <AnswerChart chart={m.chart} />
            {m.note && <p className="font-medium">{m.note}</p>}
            <SourceLinks ids={m.sources || []} linkBase={linkBase} />
            {m.links?.length > 0 && (
              <div className="flex flex-wrap gap-2.5 pt-1">
                {m.links.map((l) => (l.href
                  ? <a key={l.label} href={l.href} className="button button--danger inline-flex h-10 items-center gap-2 px-4 text-[14px]"><Phone className="size-4" />{l.label}</a>
                  : <Button key={l.label} size="sm" onClick={() => follow(l)}>{l.label}</Button>))}
              </div>
            )}
          </div>
        )))}
        {busy && <p className="text-[14px] text-ink-500">{L('Looking…', 'দেখছি…')}</p>}
        <div ref={end} />
      </div>

      <div className="px-5 pt-2 pb-5">
        {messages.length === 0 && (
          <div className="mb-3 flex flex-wrap gap-2.5">{chips.map((c) => <button key={c} type="button" onClick={() => ask(c)} className="button px-3.5 py-2 text-left text-[13.5px]">{c}</button>)}</div>
        )}
        <form className="flex items-center gap-3" onSubmit={(e) => { e.preventDefault(); ask(q) }}>
          <input ref={input} className="field" aria-label={L('Your question', 'আপনার প্রশ্ন')} placeholder={L('Type your question', 'প্রশ্ন লিখুন')} value={q} onChange={(e) => setQ(e.target.value)} />
          <button type="submit" disabled={!q.trim() || busy} aria-label={L('Send', 'পাঠান')} className="button button--primary grid size-12 shrink-0 place-items-center"><ArrowUp className="size-5" /></button>
        </form>
      </div>
    </section>
  )
}
