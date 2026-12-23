import { Link, Navigate } from 'react-router'
import { Building2, ChevronRight, FileText, FlaskConical, HeartPulse, KeyRound, LogIn, Megaphone, QrCode, ShieldCheck, Siren, Sparkles, Stethoscope, UserRoundPlus } from 'lucide-react'
import { Avatar, Badge, Button } from '../components/ui.jsx'
import { LogoMark } from '../components/Logo.jsx'
import { NextVisit, TodayMedicines, usePatientToday } from '../components/today.jsx'
import { HomeNotice } from '../components/notices.jsx'
import { RecordRow } from '../components/records.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useData } from '../lib/store.jsx'
import { useLang } from '../lib/i18n.jsx'
import { useDocumentTitle } from '../lib/hooks.js'
import { actorInfo, liveGrantsOfPatient } from '../lib/selectors.js'

export const ROLE_HOME = { doctor: '/doctor', facility: '/lab', assistant: '/assistant', admin: '/admin' }

export default function Home() {
  const { user } = useAuth()
  if (!user) return <Landing />
  if (ROLE_HOME[user.role]) return <Navigate to={ROLE_HOME[user.role]} replace />
  return <PatientHome />
}

// ---------------------------------------------------------------------------
// Patient: health home
// ---------------------------------------------------------------------------
function PatientHome() {
  const { db } = useData()
  const { user } = useAuth()
  const { L, t, rel } = useLang()
  const data = usePatientToday()
  useDocumentTitle(L('Home', 'হোম'))
  const p = user.patient
  const first = t(p.name).split(' ')[0]
  const reports = data.snap.records.filter((r) => ['lab', 'imaging', 'prescription'].includes(r.type)).slice(0, 3)
  const views = db.accessLog.filter((l) => l.patientId === p.id && l.actor.kind === 'doctor' && ['opened', 'emergency'].includes(l.action)).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 3)
  const live = liveGrantsOfPatient(db, [p.id], data.now)

  return (
    <div className="mx-auto max-w-[1100px] px-4 pt-6 lg:px-6 lg:pt-8">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <div className="min-w-0 flex-1">
          <p className="text-[14px] text-ink-500">{L('Assalamu alaikum', 'আসসালামু আলাইকুম')}</p>
          <h1 className="text-[28px] leading-tight sm:text-[34px]">{first}</h1>
        </div>
        <Button size="lg" icon={KeyRound} to="/share" className="max-sm:w-full">{L('Give doctor a code', 'ডাক্তারকে কোড দিন')}</Button>
      </div>

      <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          <NextVisit data={data} />
          <TodayMedicines data={data} />
        </div>
        <HomeNotice data={data} />
        <div className="min-w-0 space-y-6">
          <section className="card p-5">
            <div className="flex items-center gap-3">
              <span className="chip chip--sm"><FileText className="size-[18px]" /></span>
              <h2 className="flex-1 text-[16px]">{L('New reports', 'নতুন রিপোর্ট')}</h2>
              <Link to="/records" className="text-[13.5px] font-semibold text-brand-700">{L('All records', 'সব রেকর্ড')}</Link>
            </div>
            <div className="mt-3">
              {reports.map((r) => <RecordRow key={r.id} record={r} to={`/records/${r.id}`} />)}
              {!reports.length && <p className="text-[14px] text-ink-500">{L('Nothing yet. Add an old prescription to start.', 'এখনো কিছু নেই। পুরনো একটি প্রেসক্রিপশন দিয়ে শুরু করুন।')}</p>}
            </div>
          </section>

          <section className="card p-5">
            <div className="flex items-center gap-3">
              <span className="chip chip--pink chip--sm"><ShieldCheck className="size-[18px]" /></span>
              <h2 className="flex-1 text-[16px]">{L('Who opened your history', 'কে ইতিহাস দেখেছেন')}</h2>
              <Link to="/share" className="text-[13.5px] font-semibold text-brand-700">{L('Control', 'নিয়ন্ত্রণ')}</Link>
            </div>
            {live.length > 0 && <p className="mt-3 text-[13.5px] font-semibold text-mint-700">{L(`${live.length} doctor can see it right now`, 'একজন ডাক্তার এখন দেখতে পাচ্ছেন')}</p>}
            <ul className="mt-3 space-y-3">
              {views.map((v) => {
                const who = actorInfo(db, v.actor)
                return (
                  <li key={v.id} className="flex items-center gap-3">
                    <Avatar src={who.photo} name={who.name.en} size={38} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14.5px] font-semibold text-ink-900">{t(who.name)}</span>
                      <span className="block text-[13px] text-ink-500">{rel(v.at, data.now)}</span>
                    </span>
                    {v.action === 'emergency' && <Badge tone="alert">{L('Emergency', 'জরুরি')}</Badge>}
                  </li>
                )
              })}
              {!views.length && <li className="text-[14px] text-ink-500">{L('Nobody yet.', 'এখনো কেউ না।')}</li>}
            </ul>
          </section>
        </div>
      </div>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <QuickLink to="/health" icon={Sparkles} title={L('Health summary', 'স্বাস্থ্যের সারাংশ')} sub={L('Pressure, sugar and cholesterol over time', 'প্রেশার, সুগার ও কোলেস্টেরলের গ্রাফ')} />
        <QuickLink to="/emergency" icon={Siren} pink title={L('Emergency card', 'জরুরি কার্ড')} sub={L('Blood group, allergy and family phone', 'রক্তের গ্রুপ, অ্যালার্জি ও পরিবারের ফোন')} />
      </div>
    </div>
  )
}

function QuickLink({ to, icon: Icon, title, sub, pink }) {
  return (
    <Link to={to} className="card flex items-center gap-4 p-5">
      <span className={`chip ${pink ? 'chip--pink' : ''}`}><Icon className="size-5" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15.5px] font-semibold text-ink-900">{title}</span>
        <span className="block text-[13.5px] text-ink-500">{sub}</span>
      </span>
      <ChevronRight className="size-5 text-ink-400" />
    </Link>
  )
}

// ---------------------------------------------------------------------------
// Visitor: one sentence, one action, three ways in
// ---------------------------------------------------------------------------
function Landing() {
  const { L } = useLang()
  const { openLogin } = useAuth()
  useDocumentTitle(null)
  const roles = [
    { role: 'patient', icon: HeartPulse, label: L('Patient', 'রোগী'), sub: L('Keep and share your history', 'ইতিহাস রাখুন ও দেখান') },
    { role: 'doctor', icon: Stethoscope, label: L('Doctor', 'ডাক্তার'), sub: L('See history, prescribe safely', 'ইতিহাস দেখে নিরাপদে লিখুন'), pink: true },
    { role: 'facility', icon: Building2, label: L('Hospital or lab', 'হাসপাতাল বা ল্যাব'), sub: L('Send reports, receive referrals', 'রিপোর্ট পাঠান, রেফারেল নিন') },
    { role: 'assistant', icon: UserRoundPlus, label: L('Doctor’s assistant', 'ডাক্তারের সহকারী'), sub: L('Serial, pressure and weight', 'সিরিয়াল, প্রেশার ও ওজন'), pink: true },
  ]
  const steps = [
    [QrCode, L('Give a code', 'কোড দিন'), L('Your phone shows a 6-digit code.', 'আপনার ফোনে ৬ সংখ্যার কোড আসে।')],
    [FileText, L('Doctor sees everything', 'ডাক্তার সব দেখেন'), L('Every visit, medicine and report, for 30 minutes.', 'সব ভিজিট, ওষুধ ও রিপোর্ট, ৩০ মিনিটের জন্য।')],
    [ShieldCheck, L('Safer prescription', 'নিরাপদ প্রেসক্রিপশন'), L('Allergy and clash warnings before it is signed.', 'সই করার আগেই অ্যালার্জি ও ওষুধের সংঘাতের সতর্কতা।')],
  ]
  return (
    <div className="mx-auto max-w-[1100px] px-4 lg:px-6">
      <section className="grid items-center gap-10 pt-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:pt-20">
        <div>
          <h1 className="text-[clamp(2.25rem,6vw,3.5rem)] leading-[1.12] tracking-tight text-balance">{L('Your whole health history, one code away.', 'সারা জীবনের স্বাস্থ্য-ইতিহাস, একটি কোডে।')}</h1>
          <p className="mt-5 max-w-[52ch] text-[17px] leading-relaxed">{L('Keep every prescription and report in one place. Show it to a doctor only when you choose.', 'সব প্রেসক্রিপশন ও রিপোর্ট এক জায়গায় রাখুন। আপনি চাইলেই কেবল ডাক্তার দেখবেন।')}</p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Button size="lg" icon={LogIn} onClick={() => openLogin()}>{L('Log in', 'লগইন')}</Button>
            <Button size="lg" variant="secondary" to="/register">{L('Create Health ID', 'হেলথ আইডি খুলুন')}</Button>
          </div>
        </div>
        <div className="card mx-auto grid size-64 place-items-center !rounded-full lg:size-80" aria-hidden="true">
          <div className="inset grid size-44 place-items-center !rounded-full lg:size-56"><LogoMark className="h-20 lg:h-28" /></div>
        </div>
      </section>

      <section className="mt-16">
        <h2 className="text-[20px]">{L('Try the demo as', 'ডেমোতে ঢুকুন')}</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {roles.map((r) => (
            <button key={r.role} type="button" onClick={() => openLogin({ role: r.role })} className="card p-5 text-left transition-shadow duration-150 active:shadow-inset">
              <span className={`chip ${r.pink ? 'chip--pink' : ''}`}><r.icon className="size-5" /></span>
              <span className="mt-4 block text-[16px] font-semibold text-ink-900">{r.label}</span>
              <span className="mt-0.5 block text-[13.5px] text-ink-500">{r.sub}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="card mt-14 grid gap-8 p-7 md:grid-cols-3">
        {steps.map(([Icon, title, body]) => (
          <div key={title}>
            <Icon className="size-6 text-brand-600" />
            <h3 className="mt-3 text-[16px]">{title}</h3>
            <p className="mt-1 text-[14.5px]">{body}</p>
          </div>
        ))}
      </section>

      <section className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 pb-10 text-[14px]">
        <Link to="/verify" className="inline-flex items-center gap-2 font-semibold text-brand-700"><QrCode className="size-4" />{L('Pharmacy: check a prescription', 'ফার্মেসি: প্রেসক্রিপশন যাচাই')}</Link>
        <Link to="/find?tab=tests" className="inline-flex items-center gap-2 font-semibold text-brand-700"><FlaskConical className="size-4" />{L('Compare test prices', 'পরীক্ষার দাম তুলনা')}</Link>
        <Link to="/notices" className="inline-flex items-center gap-2 font-semibold text-brand-700"><Megaphone className="size-4" />{L('Health notices', 'স্বাস্থ্য বার্তা')}</Link>
        <Link to="/about" className="font-semibold text-ink-600">{L('About this demo', 'এই ডেমো সম্পর্কে')}</Link>
      </section>
    </div>
  )
}
