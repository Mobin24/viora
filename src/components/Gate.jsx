import { useEffect } from 'react'
import { LockKeyhole } from 'lucide-react'
import { useAuth } from '../lib/auth.jsx'
import { useLang } from '../lib/i18n.jsx'
import { Button, EmptyState } from './ui.jsx'

const ROLE_NAME = {
  patient: { en: 'patient', bn: 'রোগী' },
  doctor: { en: 'doctor', bn: 'ডাক্তার' },
  facility: { en: 'hospital or lab', bn: 'হাসপাতাল বা ল্যাব' },
  assistant: { en: 'doctor’s assistant', bn: 'ডাক্তারের সহকারী' },
  admin: { en: 'platform admin', bn: 'প্ল্যাটফর্ম অ্যাডমিন' },
}

// Wrap a page that needs a signed-in user of a given role. Guests see a short
// explanation and the login sheet opens on top (role picker first).
export default function Gate({ role, reason, children }) {
  const { user, openLogin } = useAuth()
  const { L, t } = useLang()
  const roles = role ? [].concat(role) : null
  const allowed = user && (!roles || roles.includes(user.role))

  useEffect(() => {
    if (!allowed) openLogin({ role: roles?.length === 1 ? roles[0] : undefined, reason })
    // open once when the page is reached
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowed])

  if (allowed) return children
  const who = roles ? roles.map((r) => t(ROLE_NAME[r])).join(L(' or ', ' বা ')) : L('member', 'সদস্য')
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <div className="card">
        <EmptyState
          icon={LockKeyhole}
          title={L(`Log in as a ${who} to continue`, `চালিয়ে যেতে ${who} হিসেবে লগইন করুন`)}
          body={reason || L('This page holds private health information.', 'এই পাতায় ব্যক্তিগত স্বাস্থ্য তথ্য আছে।')}
          action={<Button onClick={() => openLogin({ role: roles?.length === 1 ? roles[0] : undefined, reason })}>{L('Log in', 'লগইন')}</Button>}
        />
      </div>
    </div>
  )
}
