import { useState } from 'react'
import { ArrowRight, Check, CircleCheck, Flag, Send } from 'lucide-react'
import { Badge, Button, EmptyState, Field, Modal } from './ui.jsx'
import { useData } from '../lib/store.jsx'
import { useLang } from '../lib/i18n.jsx'
import { useToast } from '../lib/toast.jsx'
import { useNow } from '../lib/hooks.js'
import { getDoctor, getFacility, getPatient, getRecord, recordTitle, REFERRAL_LABEL, REFERRAL_STEPS } from '../lib/selectors.js'
import { createReferral, moveReferral, reportMistake, resolveMistake } from '../lib/actions.js'
import { cn, maskName } from '../lib/utils.js'

// ---------------------------------------------------------------------------
// Referrals
// ---------------------------------------------------------------------------
export function ReferralCard({ referral: r, receiving, masked }) {
  const { db, update } = useData()
  const { L, t, date } = useLang()
  const { toast } = useToast()
  const p = getPatient(db, r.patientId)
  const at = REFERRAL_STEPS.indexOf(r.status)
  const next = REFERRAL_STEPS[at + 1]
  const action = { accepted: L('Accept', 'গ্রহণ করুন'), arrived: L('Patient arrived', 'রোগী পৌঁছেছেন'), done: L('Mark as seen', 'দেখা হয়েছে') }[next]
  return (
    <article className="card p-5">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1 basis-52">
          <p className="text-[16px] font-semibold text-ink-900">{masked ? maskName(p.name.en) : t(p.name)}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[13.5px]">
            {t(getFacility(db, r.fromFacilityId)?.name)} <ArrowRight className="size-3.5" /> <b className="font-semibold text-ink-800">{t(getFacility(db, r.toFacilityId)?.name)}</b>
          </p>
        </div>
        <span className="font-mono text-[13px] text-ink-500">{r.id}</span>
      </div>
      <p className="mt-3 text-[14.5px]">{t(r.reason)}</p>
      <p className="text-[13px] text-ink-500">{t(getDoctor(db, r.fromDoctorId)?.name)}</p>
      <ol className="mt-4 grid grid-cols-4 gap-2">
        {REFERRAL_STEPS.map((s, i) => {
          const step = r.steps.find((x) => x.status === s)
          return (
            <li key={s} aria-current={i === at ? 'step' : undefined}>
              <span className="progress block"><span className={cn('block', i <= at && 'progress__fill')} /></span>
              <span className={cn('mt-2 block text-[12.5px] leading-tight', i <= at ? 'font-semibold text-ink-900' : 'text-ink-500')}>{t(REFERRAL_LABEL[s])}</span>
              {step && <span className="block text-[12px] text-ink-500">{date(step.at.slice(0, 10), 'short')}</span>}
            </li>
          )
        })}
      </ol>
      {receiving && next && (
        <Button className="mt-4" icon={Check} onClick={() => { update((d, now) => moveReferral(d, now, r.id, next)); toast(L('Referral updated', 'রেফারেল আপডেট হয়েছে'), { body: L('The doctor and the patient were told.', 'ডাক্তার ও রোগীকে জানানো হয়েছে।') }) }}>{action}</Button>
      )}
    </article>
  )
}

export function ReferralList({ list, receiving, masked }) {
  const { L } = useLang()
  if (!list.length) return <div className="card"><EmptyState icon={Send} title={L('No referrals', 'কোনো রেফারেল নেই')} /></div>
  return <div className="grid gap-5 lg:grid-cols-2">{list.map((r) => <ReferralCard key={r.id} referral={r} receiving={receiving} masked={masked} />)}</div>
}

export function ReferModal({ patientId, doctorId, onClose }) {
  const { db, update } = useData()
  const { L, t } = useLang()
  const { toast } = useToast()
  const from = getDoctor(db, doctorId).facilityId
  const places = db.facilities.filter((f) => f.id !== from)
  const [to, setTo] = useState(places[0].id)
  const [reason, setReason] = useState('')
  const send = () => {
    const r = update((d, now) => createReferral(d, now, { patientId, fromDoctorId: doctorId, toFacilityId: to, reason: reason.trim() }))
    toast(L(`Referral ${r.id} sent`, `রেফারেল ${r.id} পাঠানো হয়েছে`), { body: L('You can follow its status in My prescriptions.', 'আমার প্রেসক্রিপশন থেকে অবস্থা দেখতে পারবেন।') })
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={L('Refer to another hospital', 'অন্য হাসপাতালে রেফার')} subtitle={t(getPatient(db, patientId).name)}>
      <div className="space-y-4 px-1 pb-2">
        <Field label={L('Send to', 'কোথায়')}><select className="field" value={to} onChange={(e) => setTo(e.target.value)}>{places.map((f) => <option key={f.id} value={f.id}>{t(f.name)}</option>)}</select></Field>
        <Field label={L('Reason', 'কারণ')}><textarea className="field field-area" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={L('e.g. Needs a heart specialist', 'যেমন: হৃদরোগ বিশেষজ্ঞ প্রয়োজন')} /></Field>
        <Button block size="lg" icon={Send} disabled={reason.trim().length < 5} onClick={send}>{L('Send referral', 'রেফারেল পাঠান')}</Button>
      </div>
    </Modal>
  )
}

// ---------------------------------------------------------------------------
// Mistakes: the patient reports, the author answers. Nothing is deleted.
// ---------------------------------------------------------------------------
const STATUS = {
  open: { en: 'Waiting', bn: 'অপেক্ষায়', tone: 'honey' },
  fixed: { en: 'Corrected', bn: 'ঠিক করা হয়েছে', tone: 'mint' },
  declined: { en: 'No change needed', bn: 'পরিবর্তন লাগেনি', tone: 'ink' },
}
export const MistakeStatus = ({ status }) => {
  const { t } = useLang()
  return <Badge tone={STATUS[status].tone}>{t(STATUS[status])}</Badge>
}

export function MistakeModal({ record, onClose }) {
  const { update } = useData()
  const { L, t } = useLang()
  const { toast } = useToast()
  const [text, setText] = useState('')
  return (
    <Modal open onClose={onClose} title={L('Report a mistake', 'ভুল জানান')} subtitle={t(recordTitle(record))}>
      <div className="space-y-4 px-1 pb-2">
        <Field label={L('What is wrong?', 'কী ভুল আছে?')} hint={L('The doctor or lab who wrote it will check and correct it.', 'যে ডাক্তার বা ল্যাব লিখেছেন, তিনি দেখে ঠিক করবেন।')}>
          <textarea className="field field-area" rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder={L('e.g. My weight was 74 kg, not 47', 'যেমন: আমার ওজন ৭৪ কেজি, ৪৭ নয়')} />
        </Field>
        <Button block size="lg" icon={Flag} disabled={text.trim().length < 5} onClick={() => { update((d, now) => reportMistake(d, now, { recordId: record.id, text: text.trim() })); toast(L('Sent', 'পাঠানো হয়েছে')); onClose() }}>{L('Send', 'পাঠান')}</Button>
      </div>
    </Modal>
  )
}

export function MistakeInbox({ to, masked, editLink }) {
  const { db, update } = useData()
  const { L, t, rel } = useLang()
  const now = useNow(60000)
  const [reply, setReply] = useState({})
  const list = db.corrections.filter((c) => c.to && c.to.kind === to.kind && c.to.id === to.id).sort((a, b) => (a.status === 'open' ? 0 : 1) - (b.status === 'open' ? 0 : 1) || b.at.localeCompare(a.at))
  if (!list.length) return <div className="card"><EmptyState icon={CircleCheck} title={L('No mistakes reported', 'কোনো ভুল জানানো হয়নি')} /></div>
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {list.map((c) => {
        const p = getPatient(db, c.patientId)
        const r = getRecord(db, c.recordId)
        const answer = (status) => update((d, at) => resolveMistake(d, at, c.id, { status, reply: reply[c.id]?.trim() }))
        return (
          <article key={c.id} className="card p-5">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[15.5px] font-semibold text-ink-900">{masked ? maskName(p.name.en) : t(p.name)}</p>
                <p className="text-[13px] text-ink-500">{r ? t(recordTitle(r)) : ''} · {rel(c.at, now)}</p>
              </div>
              <MistakeStatus status={c.status} />
            </div>
            <p className="inset mt-3 px-4 py-3 text-[14.5px] text-ink-800">{c.text}</p>
            {c.status === 'open' ? (
              <>
                <input className="field mt-3" aria-label={L('Reply', 'উত্তর')} placeholder={L('Reply (optional)', 'উত্তর (ঐচ্ছিক)')} value={reply[c.id] || ''} onChange={(e) => setReply((x) => ({ ...x, [c.id]: e.target.value }))} />
                <div className="mt-4 flex flex-wrap gap-3">
                  {editLink && r && <Button size="sm" to={editLink(r)}>{L('Edit prescription', 'প্রেসক্রিপশন ঠিক করুন')}</Button>}
                  <Button size="sm" icon={Check} variant="secondary" onClick={() => answer('fixed')}>{L('Corrected', 'ঠিক করেছি')}</Button>
                  <Button size="sm" variant="ghost" onClick={() => answer('declined')}>{L('No change needed', 'পরিবর্তন লাগবে না')}</Button>
                </div>
              </>
            ) : c.reply && <p className="mt-3 text-[14px]">{L('Reply', 'উত্তর')}: {c.reply}</p>}
          </article>
        )
      })}
    </div>
  )
}
