import { useState } from 'react'
import { Modal, Button, StarInput, Switch, Field, InfoNote } from './ui.jsx'
import { ShieldCheck } from 'lucide-react'
import { useData } from '../lib/store.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useLang } from '../lib/i18n.jsx'
import { useToast } from '../lib/toast.jsx'
import { addReview } from '../lib/actions.js'

function ReviewBody({ onClose, target, name }) {
  const { L } = useLang()
  const { db, update } = useData()
  const { user } = useAuth()
  const { toast } = useToast()
  const [rating, setRating] = useState(0)
  const [text, setText] = useState('')
  const [share, setShare] = useState(true)
  const verified = db.records.some((r) => r.patientId === user.patient.id && (target.kind === 'doctor' ? r.doctorId === target.id : r.facilityId === target.id))

  const submit = () => {
    update((draft, now) => addReview(draft, now, { target, patientId: user.account.id, rating, text: text.trim(), share }))
    toast(L('Thanks for your review', 'রিভিউয়ের জন্য ধন্যবাদ'), { body: share ? L('It’s also on the home feed.', 'হোম ফিডেও দেখা যাচ্ছে।') : null })
    onClose()
  }

  return (
    <div>
      <p className="text-[14px] text-ink-500">{name}</p>
      <div className="mt-4"><StarInput value={rating} onChange={setRating} /></div>
      <Field label={L('Your experience', 'আপনার অভিজ্ঞতা')} className="mt-5">
        <textarea className="field field-area" rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder={L('Waiting time, how they explained, the staff, the reports…', 'অপেক্ষার সময়, কীভাবে বুঝিয়েছেন, কর্মীদের আচরণ, রিপোর্ট…')} />
      </Field>
      {verified && (
        <InfoNote icon={ShieldCheck} tone="mint" className="mt-4">
          {L('Your review will show a “Verified visit” badge because this visit is in your Viora record.', 'আপনার ভায়োরা রেকর্ডে এই ভিজিট আছে, তাই রিভিউতে “যাচাইকৃত ভিজিট” ব্যাজ দেখাবে।')}
        </InfoNote>
      )}
      <div className="mt-5 rounded-2xl border border-ink-150 p-4">
        <Switch checked={share} onChange={setShare} label={L('Also post on the home feed', 'হোম ফিডেও পোস্ট করুন')} description={L('Only your first name and initial are shown.', 'শুধু আপনার নামের প্রথম অংশ ও আদ্যক্ষর দেখাবে।')} />
      </div>
      <Button size="lg" block className="mt-6" disabled={!rating || text.trim().length < 4} onClick={submit}>{L('Post review', 'রিভিউ দিন')}</Button>
    </div>
  )
}

export default function ReviewSheet({ open, onClose, target, name }) {
  const { L } = useLang()
  const { user } = useAuth()
  if (!open || user?.role !== 'patient') return null
  return (
    <Modal open onClose={onClose} title={L('Write a review', 'রিভিউ লিখুন')}>
      <ReviewBody onClose={onClose} target={target} name={name} />
    </Modal>
  )
}
