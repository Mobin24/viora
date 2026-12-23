import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { QRCodeSVG } from 'qrcode.react'
import { ShieldCheck, KeyRound, Clock, X, CircleCheck, Copy, Eye, FilePlus2, Pencil, Upload, Lock, Trash2, BellRing, RefreshCw, MonitorSmartphone, EyeOff, Siren } from 'lucide-react'
import Gate from '../components/Gate.jsx'
import { Avatar, Badge, Button, EmptyState, InfoNote, PageHeader, Ring, SectionTitle } from '../components/ui.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useData } from '../lib/store.jsx'
import { useLang } from '../lib/i18n.jsx'
import { useToast } from '../lib/toast.jsx'
import { useDocumentTitle, useNow } from '../lib/hooks.js'
import { actorInfo, getDoctor, getPatient, getRecord, grantIsLive, recordTitle, specialtyLabel } from '../lib/selectors.js'
import { cancelShare, endGrant, generateShare, redeemShare } from '../lib/actions.js'
import { cn, copyText, MIN } from '../lib/utils.js'

const DURATIONS = [15, 30, 60, 240]

export default function SharePage() {
  return <Gate role="patient"><Share /></Gate>
}

function Share() {
  const { db, update } = useData()
  const { user } = useAuth()
  const { L, t, n, digits, clock, dur } = useLang()
  const { toast } = useToast()
  const now = useNow(1000)
  const [params, setParams] = useSearchParams()
  useDocumentTitle(L('Share with doctor', 'ডাক্তারকে দেখান'))

  const memberIds = user.members.map((m) => m.id)
  const memberParam = params.get('member')
  const memberId = memberIds.includes(memberParam) ? memberParam : user.patient.id
  const forDoctor = params.get('for') ? getDoctor(db, params.get('for')) : null
  const [minutes, setMinutes] = useState(30)

  const share = db.shares.filter((s) => s.patientId === memberId && s.status !== 'replaced').at(-1) || null

  const expiresIn = share ? new Date(share.expiresAt).getTime() - now : 0
  const shareLive = share?.status === 'active' && expiresIn > 0
  const justUsed = share?.status === 'used' && now - new Date(share.usedAt).getTime() < 10 * MIN
  const usedGrant = justUsed ? db.grants.find((g) => g.id === share.grantId) : null

  const grants = db.grants.filter((g) => memberIds.includes(g.patientId) && grantIsLive(g, now))
  const log = db.accessLog.filter((l) => memberIds.includes(l.patientId)).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12)

  const create = () => {
    update((draft, at) => generateShare(draft, at, { patientId: memberId, minutes, forDoctorId: forDoctor?.id || null }))
  }
  const setMember = (id) => {
    const next = new URLSearchParams(params)
    next.set('member', id)
    setParams(next, { replace: true })
  }
  const demoRedeem = () => {
    const doctorId = forDoctor?.id || 'DR-10234'
    const res = update((draft, at) => redeemShare(draft, at, { patientId: memberId, code: share.code, doctorId }))
    if (!res.ok) toast(L('Code could not be used', 'কোডটি ব্যবহার করা যায়নি'), { tone: 'error' })
  }

  return (
    <div className="mx-auto max-w-[1100px] px-3 pt-4 pb-16 sm:px-4 lg:px-6 lg:pt-6">
      <PageHeader
        back
        title={L('Share with a doctor', 'ডাক্তারকে রেকর্ড দেখান')}
        subtitle={L('Give a one-time code. The doctor sees your full history only for the time you choose, and you can stop it any time.', 'এককালীন কোড দিন। আপনার বেছে নেওয়া সময় পর্যন্তই ডাক্তার পুরো ইতিহাস দেখবেন, চাইলে যেকোনো সময় বন্ধ করতে পারবেন।')}
      />

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-4">
          {forDoctor && (
            <div className="flex items-center gap-3 rounded-2xl border border-azure-200 bg-azure-50 p-3.5">
              <Avatar src={forDoctor.photo} name={forDoctor.name.en} size={44} verified />
              <div className="min-w-0 flex-1">
                <p className="text-[14.5px] font-bold text-ink-900">{L(`${forDoctor.name.en} asked to see the record`, `${forDoctor.name.bn} রেকর্ড দেখতে চেয়েছেন`)}</p>
                <p className="text-[12.5px] text-ink-600">{t(specialtyLabel(forDoctor.specialty))} · BMDC {forDoctor.bmdc}</p>
              </div>
              <BellRing className="size-5 shrink-0 text-azure-600" />
            </div>
          )}

          <div className="card overflow-hidden">
            {user.members.length > 1 && (
              <div className="border-b border-ink-100 p-4">
                <p className="label mb-2">{L('Whose record?', 'কার রেকর্ড?')}</p>
                <div className="scroll-x -mx-2 gap-2.5 px-2 py-2">
                  {user.members.map((m) => (
                    <button key={m.id} onClick={() => setMember(m.id)} className={cn('flex shrink-0 items-center gap-2 rounded-full border py-1 pr-3.5 pl-1 text-[13.5px] font-semibold', m.id === memberId ? 'border-transparent text-brand-700 shadow-inset' : 'border-transparent text-ink-700 shadow-card')}>
                      <Avatar src={m.photo} name={m.name.en} size={28} />
                      {m.id === user.account.id ? L('Me', 'আমি') : t(m.name).split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {justUsed && usedGrant ? (
              <div className="p-6 text-center">
                <span className="mx-auto grid size-16 place-items-center rounded-full bg-mint-100 text-mint-600 animate-pop"><CircleCheck className="size-9" /></span>
                <p className="mt-4 text-[19px] font-bold text-ink-900">{L(`${getDoctor(db, share.usedBy).name.en} opened the record`, `${getDoctor(db, share.usedBy).name.bn} রেকর্ড খুলেছেন`)}</p>
                <p className="mt-1 text-[14px] text-ink-500">{L(`Access ends in ${dur((new Date(usedGrant.expiresAt).getTime() - now) / MIN)}.`, `অ্যাক্সেস শেষ হবে ${dur((new Date(usedGrant.expiresAt).getTime() - now) / MIN)} পর।`)}</p>
                <div className="mt-5 flex justify-center gap-2">
                  <Button variant="secondary" icon={RefreshCw} onClick={create}>{L('New code', 'নতুন কোড')}</Button>
                  {grantIsLive(usedGrant, now) && <Button variant="danger-soft" icon={Lock} onClick={() => update((d, at) => endGrant(d, at, usedGrant.id, 'patient'))}>{L('Stop access now', 'এখনই বন্ধ করুন')}</Button>}
                </div>
              </div>
            ) : shareLive ? (
              <div className="grid gap-6 p-5 sm:grid-cols-[auto_1fr] sm:p-6">
                <div className="mx-auto inset rounded-2xl bg-canvas p-3">
                  <QRCodeSVG value={`${window.location.origin}/open?pid=${memberId}&code=${share.code}`} size={168} marginSize={2} fgColor="#0b2b33" level="M" />
                </div>
                <div className="min-w-0 text-center sm:text-left">
                  <p className="eyebrow">{L('One-time code', 'এককালীন কোড')}</p>
                  <button
                    onClick={async () => { await copyText(share.code); toast(L('Code copied', 'কোড কপি হয়েছে')) }}
                    className="mt-1 inline-flex items-center gap-3 font-mono text-[44px] leading-none font-bold tracking-[0.12em] text-ink-900 sm:text-[52px]"
                    aria-label={L('Copy code', 'কোড কপি')}
                  >
                    {digits(share.code.slice(0, 3))}<span className="text-ink-300">·</span>{digits(share.code.slice(3))}
                    <Copy className="size-5 text-ink-400" />
                  </button>
                  <p className="mt-3 text-[14px] text-ink-600">
                    {L('Patient ID', 'রোগীর আইডি')}: <b className="font-mono">{memberId}</b>
                  </p>
                  <div className="mt-4 flex items-center justify-center gap-3 sm:justify-start">
                    <Ring value={expiresIn / (5 * MIN)} size={44} stroke={4} tone={expiresIn < MIN ? 'alert' : 'brand'}>
                      <Clock className="size-4 text-ink-500" />
                    </Ring>
                    <div className="text-left text-[13.5px]">
                      <p className="font-semibold text-ink-900">{L('Code works for', 'কোড চালু থাকবে')} <span className="num">{clock(expiresIn)}</span></p>
                      <p className="text-ink-500">{L(`Doctor gets ${dur(share.minutes)} of access`, `ডাক্তার ${dur(share.minutes)} দেখতে পারবেন`)}</p>
                    </div>
                  </div>
                  <div className="mt-5 flex flex-wrap justify-center gap-2 sm:justify-start">
                    <Button variant="ghost" icon={X} onClick={() => update((d) => cancelShare(d, share.id))}>{L('Cancel code', 'কোড বাতিল')}</Button>
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <InfoNote icon={MonitorSmartphone} tone="ink">
                    {L('Demo tip: log in as the doctor in another tab and open this ID with the code. Or ', 'ডেমো টিপ: অন্য ট্যাবে ডাক্তার হিসেবে লগইন করে এই আইডি ও কোড দিন। অথবা ')}
                    <button className="font-semibold text-brand-700 underline" onClick={demoRedeem}>
                      {L(`let ${getDoctor(db, forDoctor?.id || 'DR-10234').name.en} open it now`, `${getDoctor(db, forDoctor?.id || 'DR-10234').name.bn}-কে এখনই খুলতে দিন`)}
                    </button>.
                  </InfoNote>
                </div>
              </div>
            ) : (
              <div className="p-5 sm:p-6">
                {share?.status === 'active' && expiresIn <= 0 && (
                  <InfoNote icon={Clock} tone="honey" className="mb-4">{L('Your last code expired before it was used. Make a new one.', 'আগের কোডটি ব্যবহারের আগেই মেয়াদ শেষ হয়েছে। নতুন কোড নিন।')}</InfoNote>
                )}
                <p className="text-[16px] font-bold text-ink-900">{L('How long may the doctor see it?', 'ডাক্তার কতক্ষণ দেখতে পারবেন?')}</p>
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {DURATIONS.map((m) => (
                    <button key={m} onClick={() => setMinutes(m)} className={cn('rounded-xl border py-3 text-[15px] font-bold transition', minutes === m ? 'border-transparent text-brand-700 shadow-inset' : 'border-transparent text-ink-800 shadow-card')}>
                      {m < 60 ? L(`${m} min`, `${n(m)} মি.`) : L(`${m / 60} hr`, `${n(m / 60)} ঘ.`)}
                    </button>
                  ))}
                </div>
                <ul className="mt-4 space-y-2 text-[13.5px] text-ink-600">
                  <li className="flex gap-2"><ShieldCheck className="size-[18px] shrink-0 text-mint-600" />{L('The code works once and expires in 5 minutes.', 'কোড একবারই কাজ করে, ৫ মিনিটে মেয়াদ শেষ।')}</li>
                  <li className="flex gap-2"><Eye className="size-[18px] shrink-0 text-mint-600" />{L('You see every opening, prescription and upload below.', 'প্রতিটি খোলা, প্রেসক্রিপশন ও আপলোড নিচে দেখতে পাবেন।')}</li>
                  <li className="flex gap-2"><Lock className="size-[18px] shrink-0 text-mint-600" />{L('Access closes by itself when the time is up.', 'সময় শেষ হলে অ্যাক্সেস নিজেই বন্ধ হয়।')}</li>
                </ul>
                <Button block size="lg" icon={KeyRound} className="mt-5" onClick={create}>{L('Get a code', 'কোড নিন')}</Button>
              </div>
            )}
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="card p-4">
            <SectionTitle title={L('Who can see now', 'এখন কারা দেখতে পারছেন')} sub={grants.length ? null : L('Nobody. Your records are closed.', 'কেউ না। আপনার রেকর্ড বন্ধ।')} />
            <div className="space-y-2">
              {grants.map((g) => {
                const d = getDoctor(db, g.actor.id)
                const p = getPatient(db, g.patientId)
                const left = new Date(g.expiresAt).getTime() - now
                const total = new Date(g.expiresAt).getTime() - new Date(g.grantedAt).getTime()
                return (
                  <div key={g.id} className="flex items-center gap-3 inset rounded-2xl p-3">
                    <Ring value={left / total} size={48} stroke={4} tone={left < 5 * MIN ? 'alert' : 'mint'}>
                      <Avatar src={d.photo} name={d.name.en} size={36} />
                    </Ring>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-bold text-ink-900">{t(d.name)}</p>
                      <p className="text-[12.5px] text-ink-500">{memberIds.length > 1 && <>{t(p.name).split(' ')[0]} · </>}{L(`${dur(left / MIN)} left`, `${dur(left / MIN)} বাকি`)}</p>
                    </div>
                    <Button size="sm" variant="danger-soft" onClick={() => { update((dd, at) => endGrant(dd, at, g.id, 'patient')); toast(L('Access stopped', 'অ্যাক্সেস বন্ধ হয়েছে')) }}>{L('Stop', 'বন্ধ')}</Button>
                  </div>
                )
              })}
              {!grants.length && <div className="flex items-center gap-2 rounded-2xl bg-mint-50 p-3 text-[13.5px] font-semibold text-mint-800"><Lock className="size-4" />{L('Private', 'ব্যক্তিগত')}</div>}
            </div>
          </div>

          <div className="card p-4">
            <SectionTitle title={L('Access history', 'অ্যাক্সেসের ইতিহাস')} sub={L('Everything doctors and labs did with the record', 'রেকর্ড নিয়ে ডাক্তার ও ল্যাব যা করেছেন')} />
            {log.length === 0 ? <EmptyState title={L('No activity yet', 'এখনো কিছু হয়নি')} className="py-6" /> : (
              <ol className="relative space-y-4 before:absolute before:top-2 before:bottom-2 before:left-[19px] before:w-px before:bg-ink-150">
                {log.map((l) => <LogItem key={l.id} item={l} now={now} multi={memberIds.length > 1} />)}
              </ol>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

const ACTION = {
  opened: { icon: Eye, en: 'opened the record', bn: 'রেকর্ড খুলেছেন', tone: 'bg-azure-100 text-azure-700' },
  prescribed: { icon: FilePlus2, en: 'added a prescription', bn: 'প্রেসক্রিপশন দিয়েছেন', tone: 'bg-brand-100 text-brand-700' },
  edited: { icon: Pencil, en: 'updated a prescription', bn: 'প্রেসক্রিপশন হালনাগাদ করেছেন', tone: 'bg-iris-100 text-iris-700' },
  uploaded: { icon: Upload, en: 'sent a report', bn: 'রিপোর্ট পাঠিয়েছেন', tone: 'bg-honey-100 text-honey-700' },
  revoked: { icon: Lock, en: 'stopped access', bn: 'অ্যাক্সেস বন্ধ করেছেন', tone: 'bg-alert-100 text-alert-700' },
  hidden: { icon: EyeOff, en: 'hid a record from doctors', bn: 'একটি রেকর্ড লুকিয়েছেন', tone: 'bg-honey-100 text-honey-700' },
  unhidden: { icon: Eye, en: 'showed a hidden record again', bn: 'লুকানো রেকর্ড আবার দেখিয়েছেন', tone: 'bg-mint-100 text-mint-700' },
  emergency: { icon: Siren, en: 'used emergency access', bn: 'জরুরি অ্যাক্সেস ব্যবহার করেছেন', tone: 'bg-alert-100 text-alert-700' },
  deleted: { icon: Trash2, en: 'deleted a record', bn: 'একটি রেকর্ড মুছেছেন', tone: 'bg-ink-150 text-ink-700' },
}

export function LogItem({ item, now, multi }) {
  const { db } = useData()
  const { L, t, rel, dur } = useLang()
  const a = ACTION[item.action] || ACTION.opened
  const info = item.actor.kind === 'patient' ? { name: { en: 'You', bn: 'আপনি' } } : actorInfo(db, item.actor)
  const record = item.recordId ? getRecord(db, item.recordId) : null
  const target = item.target ? actorInfo(db, item.target) : null
  const p = multi ? getPatient(db, item.patientId) : null
  return (
    <li className="relative flex gap-3">
      <span className={cn('relative z-10 grid size-10 shrink-0 place-items-center rounded-full ring-4 ring-canvas', a.tone)}><a.icon className="size-[18px]" /></span>
      <div className="min-w-0 flex-1 pt-0.5 text-[13.5px]">
        <p className="text-ink-700">
          <b className="text-ink-900">{t(info?.name)}</b> {L(a.en, a.bn)}
          {target && <> {L('for', '')} <b>{t(target.name)}</b></>}
          {p && <Badge size="xs" tone="ink" className="ml-1.5 align-middle">{t(p.name).split(' ')[0]}</Badge>}
        </p>
        {item.reason && <p className="text-ink-600">{item.reason}</p>}
        {record && <Link to={`/records/${record.id}`} className="block truncate text-brand-700 hover:underline">{t(recordTitle(record))}</Link>}
        <p className="text-[12px] text-ink-400">{rel(item.at, now)}{item.minutes ? ` · ${L('viewed for', 'দেখেছেন')} ${dur(item.minutes)}` : ''}</p>
      </div>
    </li>
  )
}

