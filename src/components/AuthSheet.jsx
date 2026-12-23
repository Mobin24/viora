import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ArrowLeft, Building2, ChevronRight, Eye, EyeOff, HeartPulse, KeyRound, ShieldCheck, Stethoscope, TriangleAlert, UserRoundPlus, WandSparkles } from 'lucide-react'
import { Modal, Button, Field, Badge } from './ui.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useLang } from '../lib/i18n.jsx'
import { useToast } from '../lib/toast.jsx'
import { DEMO_ACCOUNTS } from '../data/seed.js'

const ROLE_HOME = { patient: '/', doctor: '/doctor', facility: '/lab', assistant: '/assistant', admin: '/admin' }

export function useRoles() {
  const { L } = useLang()
  return [
    {
      id: 'patient', icon: HeartPulse,
      title: L('Patient', 'রোগী'),
      desc: L('Your lifelong record, AI summary, and sharing with doctors', 'সারা জীবনের রেকর্ড, এআই সারাংশ ও ডাক্তারের সাথে শেয়ার'),
      idLabel: L('Health ID, NID or phone number', 'হেলথ আইডি, এনআইডি বা ফোন নম্বর'),
      placeholder: 'VR-2049-1187',
    },
    {
      id: 'doctor', icon: Stethoscope,
      title: L('Doctor', 'ডাক্তার'),
      desc: L('Open a patient’s history with their code and prescribe safely', 'রোগীর কোড দিয়ে ইতিহাস দেখুন, নিরাপদে প্রেসক্রিপশন লিখুন'),
      idLabel: L('Doctor ID or BMDC number', 'ডাক্তার আইডি বা বিএমডিসি নম্বর'),
      placeholder: 'DR-10234',
    },
    {
      id: 'facility', icon: Building2,
      title: L('Hospital or diagnostic centre', 'হাসপাতাল বা ডায়াগনস্টিক সেন্টার'),
      desc: L('Send reports, receive referrals, set test prices', 'রিপোর্ট পাঠান, রেফারেল নিন, পরীক্ষার দাম দিন'),
      idLabel: L('Facility ID', 'প্রতিষ্ঠানের আইডি'),
      placeholder: 'HS-30152',
    },
    {
      id: 'assistant', icon: UserRoundPlus,
      title: L('Doctor’s assistant', 'ডাক্তারের সহকারী'),
      desc: L('Serial, new patients, pressure and weight', 'সিরিয়াল, নতুন রোগী, প্রেশার ও ওজন'),
      idLabel: L('Assistant ID', 'সহকারী আইডি'),
      placeholder: 'AS-10234',
    },
    {
      id: 'admin', icon: ShieldCheck, hidden: true,
      title: L('Platform admin', 'প্ল্যাটফর্ম অ্যাডমিন'),
      idLabel: L('Admin ID', 'অ্যাডমিন আইডি'),
      placeholder: 'AD-10001',
    },
  ]
}

function AuthDialog({ sheet }) {
  const { L, t } = useLang()
  const { login, closeLogin, user } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const roles = useRoles()
  const allowed = sheet.roles ? roles.filter((r) => sheet.roles.includes(r.id)) : roles.filter((r) => !r.hidden)
  const [role, setRole] = useState(allowed.length === 1 ? allowed[0].id : null)
  const [id, setId] = useState('')
  const [pw, setPw] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const current = roles.find((r) => r.id === role)
  const demo = role ? DEMO_ACCOUNTS[role] : null

  const doLogin = (loginId, password) => {
    setBusy(true)
    setError(null)
    setTimeout(() => {
      const res = login(role, loginId, password)
      setBusy(false)
      if (!res.ok) {
        setError(res)
        return
      }
      closeLogin()
      toast(L(`Welcome, ${res.account.name.en}`, `স্বাগতম, ${res.account.name.bn}`), {
        body: role === 'doctor' ? L('Your chamber queue is ready.', 'আপনার চেম্বারের সিরিয়াল প্রস্তুত।') : role === 'facility' ? L('2 samples are waiting for results.', '২টি নমুনার রিপোর্ট বাকি।') : null,
      })
      if (sheet.next) navigate(sheet.next)
      else if (ROLE_HOME[role] && !sheet.roles) navigate(ROLE_HOME[role])
    }, 420)
  }

  const submit = (e) => {
    e.preventDefault()
    doLogin(id, pw)
  }

  const errorText = (() => {
    if (!error) return null
    const who = { patient: L('patient', 'রোগীর'), doctor: L('doctor', 'ডাক্তারের'), facility: L('hospital', 'হাসপাতালের'), assistant: L('doctor’s assistant', 'সহকারীর') }
    switch (error.error) {
      case 'empty-id':
        return L('Enter your ID first.', 'আগে আপনার আইডি লিখুন।')
      case 'wrong-role':
        return L(`This ID belongs to a ${who[error.otherRole]} account.`, `এই আইডি একটি ${who[error.otherRole]} অ্যাকাউন্টের।`)
      case 'password':
        return L('That password is not right.', 'পাসওয়ার্ড সঠিক নয়।')
      case 'managed':
        return L('This record is managed from a family account. Log in with the family account’s ID.', 'এই রেকর্ডটি পরিবারের অ্যাকাউন্ট থেকে পরিচালিত হয়। পরিবারের অ্যাকাউন্টের আইডি দিয়ে লগইন করুন।')
      default:
        return role === 'patient'
          ? L('No patient found with this Health ID, NID or phone number.', 'এই হেলথ আইডি, এনআইডি বা ফোন নম্বরে কোনো রোগী পাওয়া যায়নি।')
          : L('No account found with this ID.', 'এই আইডিতে কোনো অ্যাকাউন্ট পাওয়া যায়নি।')
    }
  })()

  const reason = sheet.reason ? t(sheet.reason) : null

  return (
    <Modal open onClose={closeLogin} size="md" bare>
      <div className="px-5 pt-4 pb-6 sm:px-7 sm:pt-7">
        {!role ? (
          <>
            <div className="flex items-center justify-between">
              <img src="/brand/viora-mark.png" alt="" className="h-9" />
              <button onClick={closeLogin} className="rounded-lg px-2 py-1 text-[13px] font-semibold text-ink-500 hover:bg-ink-100">{L('Not now', 'এখন না')}</button>
            </div>
            <h2 className="mt-4 text-[22px] leading-tight font-bold tracking-tight text-ink-900">{L('Log in to Viora', 'ভায়োরায় লগইন করুন')}</h2>
            <p className="mt-1.5 text-[14.5px] text-ink-500">{reason || L('Who are you logging in as?', 'আপনি কে হিসেবে লগইন করবেন?')}</p>
            {reason && <p className="mt-3 text-[13px] font-semibold text-ink-700">{L('Choose your account type', 'অ্যাকাউন্টের ধরন বেছে নিন')}</p>}
            <div className="mt-4 space-y-2.5">
              {allowed.map((r, i) => (
                <button
                  key={r.id}
                  onClick={() => setRole(r.id)}
                  className="group flex w-full items-center gap-4 rounded-2xl p-4 text-left shadow-card transition-shadow duration-150 active:shadow-inset"
                >
                  <span className={i % 2 ? 'chip chip--pink' : 'chip'}>
                    <r.icon className="size-6" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15.5px] font-bold text-ink-900">{r.title}</span>
                    <span className="mt-0.5 block text-[13px] leading-snug text-ink-500">{r.desc}</span>
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-ink-500" />
                </button>
              ))}
            </div>
            <div className="mt-5 inset rounded-2xl px-4 py-3.5 text-[13.5px] text-ink-600">
              {L('New to Viora?', 'ভায়োরায় নতুন?')}{' '}
              <Link to="/register" onClick={closeLogin} className="font-bold text-brand-700 hover:underline">{L('Create your Health ID with NID', 'এনআইডি দিয়ে হেলথ আইডি খুলুন')}</Link>
              <span className="mx-1.5 text-ink-300">·</span>
              <Link to="/register?as=pro" onClick={closeLogin} className="font-semibold text-ink-700 hover:underline">{L('Join as doctor or hospital', 'ডাক্তার বা হাসপাতাল হিসেবে যুক্ত হোন')}</Link>
            </div>
          </>
        ) : (
          <form onSubmit={submit} noValidate>
            <div className="flex items-center justify-between">
              {allowed.length > 1 ? (
                <button type="button" onClick={() => { setRole(null); setError(null) }} className="-ml-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[13px] font-semibold text-ink-600 hover:bg-ink-100">
                  <ArrowLeft className="size-4" /> {L('Account type', 'অ্যাকাউন্টের ধরন')}
                </button>
              ) : <img src="/brand/viora-mark.png" alt="" className="h-8" />}
              <button type="button" onClick={closeLogin} className="rounded-lg px-2 py-1 text-[13px] font-semibold text-ink-500 hover:bg-ink-100">{L('Close', 'বন্ধ')}</button>
            </div>
            <div className="mt-4 flex items-center gap-3">
              <span className="chip">
                <current.icon className="size-[22px]" />
              </span>
              <div className="min-w-0">
                <h2 className="text-[20px] leading-tight font-bold tracking-tight text-ink-900">{L('Log in as', 'লগইন:')} {current.title}</h2>
                {reason ? <p className="mt-0.5 text-[13.5px] text-ink-500">{reason}</p> : null}
              </div>
            </div>
            {user && user.role !== role && (
              <p className="mt-3 rounded-xl bg-honey-50 px-3 py-2 text-[13px] text-honey-800">{L('You will be logged out of your current account in this tab.', 'এই ট্যাবে বর্তমান অ্যাকাউন্ট থেকে লগআউট হবে।')}</p>
            )}

            <div className="mt-5 space-y-4">
              <Field label={current.idLabel}>
                <input className="field font-mono tracking-wide" autoFocus autoComplete="username" placeholder={current.placeholder} value={id} onChange={(e) => setId(e.target.value)} />
              </Field>
              <Field label={L('Password', 'পাসওয়ার্ড')}>
                <div className="relative">
                  <input className="field pr-11" type={show ? 'text' : 'password'} autoComplete="current-password" placeholder="••••••••" value={pw} onChange={(e) => setPw(e.target.value)} />
                  <button type="button" onClick={() => setShow((v) => !v)} className="absolute inset-y-0 right-0 grid w-11 place-items-center text-ink-400 hover:text-ink-700" aria-label={show ? 'Hide password' : 'Show password'}>
                    {show ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
                  </button>
                </div>
              </Field>
            </div>

            {errorText && (
              <div className="mt-4 flex gap-2.5 rounded-xl bg-alert-50 px-3.5 py-3 text-[13.5px] text-alert-800">
                <TriangleAlert className="mt-px size-[18px] shrink-0" />
                <div>
                  <p className="font-semibold">{errorText}</p>
                  {error.error === 'wrong-role' && (
                    <button type="button" className="mt-1 font-bold text-alert-700 underline" onClick={() => { setRole(error.otherRole); setError(null) }}>
                      {L('Switch to', 'বদলে নিন:')} {roles.find((r) => r.id === error.otherRole).title}
                    </button>
                  )}
                </div>
              </div>
            )}

            <Button type="submit" size="lg" block className="mt-5" loading={busy} icon={KeyRound}>{L('Log in', 'লগইন')}</Button>

            {demo && (
              <div className="mt-4 inset p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <Badge tone="brand" size="xs">{L('Demo login', 'ডেমো লগইন')}</Badge>
                    <p className="mt-1.5 font-mono text-[13px] text-ink-800">
                      {demo.id} <span className="text-ink-400">/</span> {demo.password}
                    </p>
                    <p className="text-[12px] text-ink-500">{demo.name}</p>
                  </div>
                  <Button size="sm" variant="soft" icon={WandSparkles} onClick={() => { setId(demo.id); setPw(demo.password); doLogin(demo.id, demo.password) }}>
                    {L('Use demo', 'ডেমো দিয়ে ঢুকুন')}
                  </Button>
                </div>
              </div>
            )}
            <p className="mt-4 text-center text-[13px] text-ink-500">
              {L('Forgot password?', 'পাসওয়ার্ড ভুলে গেছেন?')}{' '}
              <button type="button" className="font-semibold text-brand-700 hover:underline" onClick={() => toast(L('We sent a reset link to your phone.', 'আপনার ফোনে রিসেট লিংক পাঠানো হয়েছে।'), { tone: 'info', body: L('Demo: the password is shown above.', 'ডেমো: পাসওয়ার্ড ওপরে দেওয়া আছে।') })}>
                {L('Reset with OTP', 'ওটিপি দিয়ে রিসেট')}
              </button>
            </p>
          </form>
        )}
      </div>
    </Modal>
  )
}

export default function AuthSheet() {
  const { sheet } = useAuth()
  if (!sheet) return null
  return <AuthDialog sheet={sheet} />
}
