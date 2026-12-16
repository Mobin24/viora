import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import {
  Bell, BadgePercent, ChevronDown, CircleUserRound, ClipboardList, CloudUpload, FileText, House, IdCard, KeyRound,
  LogIn, LogOut, MapPin, Megaphone, RotateCcw, Search, Settings, Sparkles, Users, ArrowRightLeft, Check,
} from 'lucide-react'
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
  const NAV = {
    guest: [
      { to: '/', label: L('Home', 'হোম'), icon: House, end: true },
      { to: '/find', label: L('Find care', 'খুঁজুন'), icon: Search },
      { to: '/map', label: L('Nearby', 'কাছাকাছি'), icon: MapPin },
      { to: '/offers-near-you', label: L('Offers', 'অফার'), icon: BadgePercent, desktopOnly: true },
    ],
    patient: [
      { to: '/', label: L('Home', 'হোম'), icon: House, end: true },
      { to: '/records', label: L('Records', 'রেকর্ড'), icon: FileText },
      { to: '/share', label: L('Share', 'শেয়ার'), icon: KeyRound, primary: true },
      { to: '/health', label: L('Health AI', 'হেলথ এআই'), icon: Sparkles },
      { to: '/map', label: L('Nearby', 'কাছাকাছি'), icon: MapPin, desktopOnly: true },
      { to: '/me', label: L('Me', 'আমি'), icon: CircleUserRound, mobileOnly: true },
    ],
    doctor: [
      { to: '/', label: L('Home', 'হোম'), icon: House, end: true },
      { to: '/doctor', label: L('Patients', 'রোগী'), icon: Users },
      { to: '/open', label: L('Open record', 'রেকর্ড খুলুন'), icon: KeyRound, primary: true },
      { to: '/promote', label: L('Promote', 'প্রচার'), icon: Megaphone },
      { to: '/find', label: L('Find', 'খুঁজুন'), icon: Search, desktopOnly: true },
      { to: '/me', label: L('Me', 'আমি'), icon: CircleUserRound, mobileOnly: true },
    ],
    facility: [
      { to: '/', label: L('Home', 'হোম'), icon: House, end: true },
      { to: '/lab', label: L('Reports', 'রিপোর্ট'), icon: ClipboardList, end: true },
      { to: '/lab/upload', label: L('Upload', 'আপলোড'), icon: CloudUpload, primary: true },
      { to: '/offers', label: L('Offers', 'অফার'), icon: BadgePercent },
      { to: '/promote', label: L('Promote', 'প্রচার'), icon: Megaphone, desktopOnly: true },
      { to: '/me', label: L('Me', 'আমি'), icon: CircleUserRound, mobileOnly: true },
    ],
  }
  return NAV[role]
}

function LangToggle({ compact }) {
  const { lang, setLang } = useLang()
  return (
    <button
      type="button"
      onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}
      className="inline-flex h-9 shrink-0 items-center rounded-full border border-ink-200 bg-white px-3 text-[13px] font-bold text-ink-700 transition hover:border-ink-300 hover:bg-ink-50"
      aria-label={lang === 'en' ? 'বাংলায় দেখুন' : 'Switch to English'}
      title={lang === 'en' ? 'বাংলায় দেখুন' : 'Switch to English'}
    >
      {lang === 'en' ? (compact ? 'বাং' : 'বাংলা') : compact ? 'EN' : 'English'}
    </button>
  )
}

function DesktopSearch() {
  const { L } = useLang()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  return (
    <form
      className="relative hidden w-[300px] xl:block"
      onSubmit={(e) => {
        e.preventDefault()
        navigate(`/find?q=${encodeURIComponent(q.trim())}`)
      }}
    >
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-ink-400" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={L('Search doctors, hospitals, tests', 'ডাক্তার, হাসপাতাল, টেস্ট খুঁজুন')}
        className="h-10 w-full rounded-xl border border-transparent bg-ink-100 pr-3 pl-10 text-[14px] text-ink-900 placeholder:text-ink-400 transition outline-none focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/15"
      />
    </form>
  )
}

function ProfileMenu() {
  const { L, t } = useLang()
  const { user, logout, switchMember } = useAuth()
  const { db, reset } = useData()
  const { toast, confirm } = useToast()
  const navigate = useNavigate()
  const info = actorInfo(db, { kind: user.role, id: user.role === 'patient' ? user.account.id : user.id })
  const sub = user.role === 'patient' ? user.account.id : user.role === 'doctor' ? `BMDC ${user.doctor.bmdc}` : user.facility.id

  const doReset = async () => {
    const ok = await confirm({
      title: L('Reset demo data?', 'ডেমো ডেটা রিসেট করবেন?'),
      body: L('All changes made during this demo (new records, posts, codes) will be cleared in every open tab.', 'এই ডেমোতে করা সব পরিবর্তন (নতুন রেকর্ড, পোস্ট, কোড) সব খোলা ট্যাবে মুছে যাবে।'),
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
        <button onClick={toggle} className={cn('flex h-14 flex-col items-center justify-center gap-0.5 px-2 text-[12px] font-medium transition', open ? 'text-ink-900' : 'text-ink-500 hover:text-ink-900')}>
          <ActorAvatar info={info} size={26} />
          <span className="inline-flex items-center gap-0.5">{L('Me', 'আমি')} <ChevronDown className="size-3.5" /></span>
        </button>
      )}
      className="w-72"
    >
      <div className="flex items-center gap-3 px-4 pt-2 pb-3">
        <ActorAvatar info={info} size={48} verified={user.role !== 'patient'} />
        <div className="min-w-0">
          <p className="truncate text-[15px] font-bold text-ink-900">{t(user.name)}</p>
          <p className="truncate font-mono text-[12px] text-ink-500">{sub}</p>
        </div>
      </div>
      <div className="px-3 pb-2">
        <Button variant="outline" size="sm" block to={user.role === 'doctor' ? `/doctor/${user.id}` : user.role === 'facility' ? `/facility/${user.id}` : '/me'}>
          {user.role === 'patient' ? L('View my profile', 'আমার প্রোফাইল') : L('View public page', 'পাবলিক পেজ দেখুন')}
        </Button>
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
        <MenuItem icon={Settings} to="/me">{L('Settings & privacy', 'সেটিংস ও গোপনীয়তা')}</MenuItem>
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
  const info = user ? actorInfo(db, { kind: user.role, id: user.role === 'patient' ? user.account.id : user.id }) : null

  return (
    <header className="sticky top-0 z-40 border-b border-ink-150 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="mx-auto flex h-14 max-w-[1200px] items-center gap-2 px-4 lg:h-16 lg:gap-4 lg:px-6">
        <Link to="/" className="shrink-0" aria-label="Viora home">
          <Logo className="lg:hidden" size="sm" />
          <Logo className="max-lg:hidden" />
        </Link>
        <DesktopSearch />
        <nav className="ml-auto hidden items-stretch lg:flex">
          {nav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                cn('relative flex h-16 min-w-[76px] flex-col items-center justify-center gap-1 px-2 text-[12px] font-medium transition', isActive ? 'text-ink-900' : 'text-ink-500 hover:text-ink-900')
              }
            >
              {({ isActive }) => (
                <>
                  <n.icon className="size-[22px]" strokeWidth={isActive ? 2.3 : 1.9} />
                  <span>{n.label}</span>
                  {isActive && <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-t-full bg-ink-900" />}
                </>
              )}
            </NavLink>
          ))}
          {user && (
            <NavLink
              to="/notifications"
              className={({ isActive }) => cn('relative flex h-16 min-w-[76px] flex-col items-center justify-center gap-1 px-2 text-[12px] font-medium transition', isActive ? 'text-ink-900' : 'text-ink-500 hover:text-ink-900')}
            >
              <span className="relative">
                <Bell className="size-[22px]" strokeWidth={1.9} />
                {unread > 0 && <span className="absolute -top-1.5 -right-2 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-alert-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">{unread}</span>}
              </span>
              <span>{L('Alerts', 'নোটিফিকেশন')}</span>
            </NavLink>
          )}
          {user && <div className="ml-1 border-l border-ink-150 pl-2"><ProfileMenu /></div>}
        </nav>

        <div className="ml-auto flex items-center gap-1.5 lg:ml-2">
          <IconButton icon={Search} label={L('Search', 'খুঁজুন')} to="/find" className="lg:hidden" />
          {user && <IconButton icon={Bell} label={L('Notifications', 'নোটিফিকেশন')} to="/notifications" badge={unread} className="lg:hidden" />}
          <LangToggle compact />
          {user ? (
            <Link to="/me" className="ml-1 lg:hidden" aria-label={L('My profile', 'আমার প্রোফাইল')}>
              <ActorAvatar info={info} size={34} />
            </Link>
          ) : (
            <>
              <Button variant="ghost" size="sm" className="max-lg:hidden" to="/register">{L('Join now', 'যোগ দিন')}</Button>
              <Button size="sm" icon={LogIn} onClick={() => openLogin()} className="ml-1">{L('Log in', 'লগইন')}</Button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

function BottomNav() {
  const { L } = useLang()
  const { user, openLogin } = useAuth()
  const nav = useNav().filter((n) => !n.desktopOnly)
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-ink-150 bg-white/95 backdrop-blur lg:hidden">
      <div className="mx-auto flex h-16 max-w-lg items-stretch justify-around px-1">
        {nav.map((n) =>
          n.primary ? (
            <NavLink key={n.to} to={n.to} end={n.end} className="flex w-[72px] flex-col items-center justify-end pb-1.5">
              {({ isActive }) => (
                <>
                  <span className={cn('-mt-5 grid size-[52px] place-items-center rounded-2xl text-white shadow-raised ring-4 ring-white transition', isActive ? 'bg-brand-800' : 'bg-brand-600')}>
                    <n.icon className="size-6" strokeWidth={2.2} />
                  </span>
                  <span className={cn('mt-1 text-[11px] font-semibold', isActive ? 'text-brand-700' : 'text-ink-500')}>{n.label}</span>
                </>
              )}
            </NavLink>
          ) : (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => cn('flex w-[68px] flex-col items-center justify-center gap-1 text-[11px] font-semibold transition', isActive ? 'text-brand-700' : 'text-ink-500')}>
              {({ isActive }) => (
                <>
                  <n.icon className="size-[22px]" strokeWidth={isActive ? 2.4 : 1.9} />
                  <span>{n.label}</span>
                </>
              )}
            </NavLink>
          ),
        )}
        {!user && (
          <button onClick={() => openLogin()} className="flex w-[68px] flex-col items-center justify-center gap-1 text-[11px] font-semibold text-ink-500">
            <LogIn className="size-[22px]" strokeWidth={1.9} />
            <span>{L('Log in', 'লগইন')}</span>
          </button>
        )}
      </div>
    </nav>
  )
}

function FamilyBanner() {
  const { L, t } = useLang()
  const { user, switchMember } = useAuth()
  const rel = user.account.family.find((f) => f.id === user.patient.id)?.relation
  return (
    <div className="border-b border-iris-200 bg-iris-50">
      <div className="mx-auto flex max-w-[1200px] items-center gap-3 px-4 py-2 text-[13px] lg:px-6">
        <Users className="size-4 shrink-0 text-iris-600" />
        <p className="min-w-0 flex-1 truncate text-iris-800">
          {L('You are managing', 'আপনি দেখছেন')} <b>{t(user.patient.name)}</b>{rel ? ` (${t(rel)})` : ''} {L('', 'এর রেকর্ড')}
        </p>
        <button onClick={() => switchMember(user.account.id)} className="shrink-0 font-bold text-iris-700 hover:underline">{L('Back to mine', 'আমার রেকর্ডে ফিরুন')}</button>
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
      <main className="pb-28 lg:pb-14">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  )
}

export { LangToggle }
