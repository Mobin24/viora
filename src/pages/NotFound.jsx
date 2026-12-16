import { useEffect } from 'react'
import { Navigate } from 'react-router'
import { Compass } from 'lucide-react'
import { EmptyState, Button } from '../components/ui.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useLang } from '../lib/i18n.jsx'

export default function NotFound() {
  const { L } = useLang()
  return (
    <div className="mx-auto max-w-lg px-4 pt-14">
      <div className="card">
        <EmptyState icon={Compass} title={L('Page not found', 'পেজটি পাওয়া যায়নি')} body={L('The link may be old or mistyped.', 'লিংকটি পুরনো বা ভুল হতে পারে।')} action={<Button to="/">{L('Back to home', 'হোমে ফিরুন')}</Button>} />
      </div>
    </div>
  )
}

// /login opens the role picker over the home feed.
export function LoginRoute() {
  const { user, openLogin } = useAuth()
  useEffect(() => {
    if (!user) openLogin()
  }, [user, openLogin])
  return <Navigate to="/" replace />
}
