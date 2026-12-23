import { useState } from 'react'
import { MessageSquareText, X } from 'lucide-react'
import { IconButton } from './ui.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useData } from '../lib/store.jsx'
import { useLang } from '../lib/i18n.jsx'
import { useNow } from '../lib/hooks.js'
import { digitsOnly, MIN } from '../lib/utils.js'

// Stands in for a real SIM: the newest SMS appears for two minutes, only where
// that phone would be: the patient’s own login, or the sign-up desk.
export default function DemoPhone() {
  const { db } = useData()
  const { L, t, digits } = useLang()
  const now = useNow(5000)
  const [closed, setClosed] = useState(null)
  const { user } = useAuth()
  const mine = user?.role === 'patient' ? user.members.flatMap((m) => [m.phone, m.emergency?.phone]).filter(Boolean).map(digitsOnly) : null
  const sms = db.sms.findLast((x) => (mine ? mine.includes(digitsOnly(x.phone)) : x.signup && (!user || user.role === 'assistant')))
  if (!sms || sms.id === closed || now - new Date(sms.at).getTime() > 2 * MIN) return null
  return (
    <aside role="status" className="no-print fixed inset-x-3 top-[72px] z-[55] mx-auto max-w-sm rounded-3xl bg-ink-900 p-4 text-white shadow-pop animate-rise lg:inset-x-auto lg:top-24 lg:right-8">
      <div className="flex items-start gap-3">
        <MessageSquareText className="mt-0.5 size-5 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] text-white/75">{L('Demo phone', 'ডেমো ফোন')} · {digits(sms.phone)}</p>
          <p className="mt-1 text-[15px] leading-snug">{t(sms.text)}</p>
        </div>
        <IconButton icon={X} size="sm" label={L('Close message', 'মেসেজ বন্ধ')} className="-mt-1.5 -mr-1.5 !text-white hover:!shadow-none" onClick={() => setClosed(sms.id)} />
      </div>
    </aside>
  )
}
