import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import {
  Bell, Check, CircleUserRound, ClipboardList, CloudUpload, FileText, House, IdCard, KeyRound, LogIn, LogOut, Megaphone, Moon, ArrowRightLeft,
  RotateCcw, ScanLine, Search, Settings, ShieldCheck, Sun, Tag, UserRoundPlus, Users,
} from 'lucide-react'
import { setDark, useDark } from '../lib/theme.js'
import Bot from './Bot.jsx'
import DemoPhone from './DemoPhone.jsx'
import { Logo } from './Logo.jsx'
import { Avatar, ActorAvatar, Button, IconButton, Popover, MenuItem } from './ui.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useData } from '../lib/store.jsx'
import { useLang } from '../lib/i18n.jsx'
import { useToast } from '../lib/toast.jsx'
import { actorInfo, unreadCount } from '../lib/selectors.js'
import { cn } from '../lib/utils.js'

export function useNav() {
  const { L } = useLang()
  const { user } = useAuth()
  const role = user?.role || 'guest'
  const me = { to: '/me', label: L('Me', 'আমি'), icon: CircleUserRound, mobileOnly: true }
  const NAV = {
    guest: [
      { to: '/', label: L('Home', 'হোম'), icon: House, end: true },
      { to: '/find', label: L('Find care', 'সেবা খুঁজুন'), icon: Search },
      { to: '/verify', label: L('Verify', 'যাচাই'), icon: ScanLine },
    ],
    patient: [
      { to: '/', label: L('Home', 'হোম'), icon: House, end: true },
      { to: '/records', label: L('Records', 'রেকর্ড'), icon: FileText },
      { to: '/share', label: L('Share', 'শেয়ার'), icon: KeyRound, primary: true },
      { to: '/find', label: L('Find care', 'সেবা খুঁজুন'), icon: Search },
      me,
    ],
    doctor: [
      { to: '/doctor', label: L('Patients', 'রোগী'), icon: Users, end: true },
      { to: '/open', label: L('Open record', 'রেকর্ড খুলুন'), icon: KeyRound, primary: true },
      { to: '/prescriptions', label: L('My prescriptions', 'আমার প্রেসক্রিপশন'), short: L('My Rx', 'আমার Rx'), icon: FileText },
      me,
    ],
    facility: [
      { to: '/lab', label: L('Reports', 'রিপোর্ট'), icon: ClipboardList, end: true },
      { to: '/lab/upload', label: L('Send report', 'রিপোর্ট পাঠান'), icon: CloudUpload, primary: true },
      { to: '/lab/prices', label: L('Prices', 'দাম'), icon: Tag },
      me,
    ],
    assistant: [
      { to: '/assistant', label: L('Serial', 'সিরিয়াল'), icon: Users, end: true },
      { to: '/assistant/register', label: L('New patient', 'নতুন রোগী'), icon: UserRoundPlus, primary: true },
      me,
    ],
    admin: [
      { to: '/admin', label: L('Approvals', 'অনুমোদন'), icon: ClipboardList, end: true },
      { to: '/admin/reviews', label: L('Reviews', 'যাচাই'), icon: ShieldCheck },
      { to: '/admin/notices', label: L('Notices', 'বার্তা'), icon: Megaphone },
      { to: '/admin/log', label: L('Access log', 'অ্যাক্সেস লগ'), icon: KeyRound },
      me,
    ],
  }
  return NAV[role]
}

function LangToggle() {
  const { lang, setLang } = useLang()
  const label = lang === 'en' ? 'বাংলায় দেখুন' : 'Switch to English'
  return (
    <button type="button" onClick={() => setLang(lang === 'en' ? 'bn' : 'en')} className="button h-10 shrink-0 px-3 text-[13px] sm:px-4" aria-label={label} title={label}>
      {lang === 'en' ? 'বাংলা' : 'English'}
    </button>
  )
}

function ThemeToggle() {
  const { L } = useLang()
  const dark = useDark()
  return <IconButton icon={dark ? Sun : Moon} label={dark ? L('Light mode', 'লাইট মোড') : L('Dark mode', 'ডার্ক মোড')} onClick={() => setDark(!dark)} />
}

function ProfileMenu() {
  const { L, t } = useLang()
  const { user, logout, switchMember } = useAuth()
  const { db, reset } = useData()
  const { toast, confirm } = useToast()
  const navigate = useNavigate()
  const info = actorInfo(db, { kind: user.role, id: user.role === 'patient' ? user.account.id : user.id })
  const sub = user.role === 'doctor' ? `BMDC ${user.doctor.bmdc}` : user.id

  const doReset = async () => {
    const ok = await confirm({
      title: L('Reset demo data?', 'ডেমো ডেটা রিসেট করবেন?'),
      body: L('All changes made during this demo (new records, codes, bookings) will be cleared in every open tab.', 'এই ডেমোতে করা সব পরিবর্তন (নতুন রেকর্ড, কোড, বুকিং) সব খোলা ট্যাবে মুছে যাবে।'),
      confirmLabel: L('Reset', 'রিসেট'),
      tone: 'danger',
    })
    if (ok) {
      reset()
      toast(L('Demo data reset', 'ডেমো ডেটা রিসেট হয়েছে'))
    }
  }

  return (
    <Popover
      trigger={({ toggle, open }) => (
        <button type="button" onClick={toggle} aria-expanded={open} aria-label={L('Account menu', 'অ্যাকাউন্ট মেনু')} className={cn('rounded-full p-1 transition duration-150', open ? 'shadow-inset' : 'shadow-card')}>
          <ActorAvatar info={info} size={38} />
        </button>
      )}
      className="w-72"
    >
      <div className="flex items-center gap-3 px-4 pt-2 pb-3">
        <ActorAvatar info={info} size={48} verified={['doctor', 'facility'].includes(user.role)} />
        <div className="min-w-0">
          <p className="truncate text-[15px] font-bold text-ink-900">{t(user.name)}</p>
          <p className="truncate font-mono text-[12px] text-ink-500">{sub}</p>
        </div>
      </div>
      {user.role === 'patient' && user.members.length > 1 && (
        <div className="border-t border-ink-150 py-1.5">
          <p className="eyebrow px-4 pt-1.5 pb-1">{L('Family records', 'পরিবারের রেকর্ড')}</p>
          {user.members.map((m) => (
            <button key={m.id} onClick={() => switchMember(m.id)} className="flex w-full items-center gap-3 px-4 py-2 text-left hover:bg-ink-50">
              <Avatar name={m.name.en} size={28} />
              <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-ink-700">{t(m.name)}</span>
              {m.id === user.patient.id && <Check className="size-4 text-brand-600" />}
            </button>
          ))}
        </div>
      )}
      <div className="border-t border-ink-150 py-1.5">
        {user.role === 'patient' && <MenuItem icon={IdCard} to="/emergency">{L('Emergency card', 'জরুরি কার্ড')}</MenuItem>}
        <MenuItem icon={Settings} to="/me">{L('Profile & settings', 'প্রোফাইল ও সেটিংস')}</MenuItem>
        <MenuItem icon={RotateCcw} onClick={doReset}>{L('Reset demo data', 'ডেমো ডেটা রিসেট')}</MenuItem>
        <MenuItem icon={ArrowRightLeft} onClick={() => { logout(); navigate('/'); toast(L('Logged out. Pick another role to try.', 'লগআউট হয়েছে। অন্য ভূমিকায় চেষ্টা করুন।'), { tone: 'info' }) }}>{L('Switch account', 'অ্যাকাউন্ট বদলান')}</MenuItem>
        <MenuItem icon={LogOut} danger onClick={() => { logout(); navigate('/') }}>{L('Log out', 'লগআউট')}</MenuItem>
      </div>
    </Popover>
  )
}

function TopBar() {
  const { L } = useLang()
  const { user, openLogin } = useAuth()
  const { db } = useData()
  const nav = useNav().filter((n) => !n.mobileOnly)
  const unread = user ? unreadCount(db, user.key) : 0

  return (
    <header className="no-print sticky top-0 z-40 bg-canvas/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-3 px-4 lg:h-20 lg:gap-6 lg:px-6">
        <Link to="/" className="shrink-0" aria-label="Viora home">
          <Logo className="lg:hidden" size="sm" />
          <Logo className="max-lg:hidden" />
        </Link>
        <nav className="hidden flex-1 items-center justify-center gap-2 lg:flex" aria-label={L('Main', 'মূল মেনু')}>
          {nav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) => cn('inline-flex h-11 items-center gap-2 rounded-full px-4 text-[14px] font-semibold transition duration-150', isActive ? 'text-brand-700 shadow-inset' : 'text-ink-600 hover:text-ink-900 hover:shadow-card')}
            >
              <n.icon className="size-[18px]" />
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1 sm:gap-2 lg:ml-0">
          <ThemeToggle />
          <LangToggle />
          {user && <IconButton icon={Bell} label={L('Notifications', 'নোটিফিকেশন')} to="/notifications" badge={unread} />}
          {user ? <div className="max-lg:hidden"><ProfileMenu /></div> : <Button size="md" icon={LogIn} onClick={() => openLogin()}>{L('Log in', 'লগইন')}</Button>}
        </div>
      </div>
    </header>
  )
}

function BottomNav() {
  const { L } = useLang()
  const nav = useNav()
  return (
    <nav className="no-print safe-bottom fixed inset-x-0 bottom-0 z-40 bg-canvas shadow-[0_-6px_18px_var(--neu-dark)] lg:hidden" aria-label={L('Main', 'মূল মেনু')}>
      <div className="mx-auto flex h-[68px] max-w-lg items-stretch justify-around px-1">
        {nav.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => cn('flex min-w-[62px] flex-1 flex-col items-center justify-center gap-1 text-[11.5px] font-semibold', isActive ? 'text-brand-700' : 'text-ink-500')}>
            {({ isActive }) => (
              <>
                <span className={cn('grid h-9 w-12 place-items-center rounded-full transition duration-150', isActive ? 'shadow-inset' : n.primary && 'shadow-card')}><n.icon className="size-5" strokeWidth={isActive ? 2.4 : 2} /></span>
                <span className="whitespace-nowrap">{n.short || n.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

function FamilyBanner() {
  const { L, t } = useLang()
  const { user, switchMember } = useAuth()
  const rel = user.account.family.find((f) => f.id === user.patient.id)?.relation
  return (
    <div className="no-print bg-brand-100">
      <div className="mx-auto flex max-w-[1200px] items-center gap-3 px-4 py-2 text-[13px] lg:px-6">
        <Users className="size-4 shrink-0 text-brand-700" />
        <p className="min-w-0 flex-1 truncate text-brand-900">
          {L('You are managing', 'আপনি দেখছেন')} <b>{t(user.patient.name)}</b>{rel ? ` (${t(rel)})` : ''} {L('', 'এর রেকর্ড')}
        </p>
        <button onClick={() => switchMember(user.account.id)} className="shrink-0 font-bold text-brand-800 hover:underline">{L('Back to mine', 'আমার রেকর্ডে ফিরুন')}</button>
      </div>
    </div>
  )
}

export default function AppShell() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <div className="min-h-dvh">
      <TopBar />
      {user?.role === 'patient' && user.isFamily && <FamilyBanner />}
      <main className="pb-32 lg:pb-20">
        <Outlet />
      </main>
      <BottomNav />
      <Bot />
      <DemoPhone />
    </div>
  )
}
