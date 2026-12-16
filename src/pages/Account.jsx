import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { QRCodeSVG } from 'qrcode.react'
import {
  Bell, CalendarCheck, FileText, FlaskConical, KeyRound, Lock, BellRing, Megaphone, Info, CheckCheck, IdCard, Smartphone, ShieldCheck,
  CircleCheck, Copy, Siren, Phone, Droplet, TriangleAlert, Pill, Users, Languages, RotateCcw, LogOut, Type, ChevronRight, Stethoscope, Building2, Printer, X,
} from 'lucide-react'
import Gate from '../components/Gate.jsx'
import { PostCard } from '../components/feed.jsx'
import { Avatar, Badge, Button, EmptyState, Field, InfoNote, PageHeader, SectionTitle, Segmented, Switch } from '../components/ui.jsx'
import { Logo } from '../components/Logo.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useData } from '../lib/store.jsx'
import { useLang } from '../lib/i18n.jsx'
import { useToast } from '../lib/toast.jsx'
import { useDocumentTitle, useNow } from '../lib/hooks.js'
import { getDoctor, getFacility, getPatient, notificationsFor, specialtyLabel, facilityTypeLabel } from '../lib/selectors.js'
import { cancelAppointment, markAllRead, markRead, registerPatient, registerProfessional } from '../lib/actions.js'
import { snapshotWithDb } from '../lib/ai.js'
import { AREAS, HOME_LOCATION, SPECIALTIES, TIMINGS } from '../data/catalog.js'
import { cn, copyText, digitsOnly } from '../lib/utils.js'
import { patientAge } from '../lib/format.js'

// ---------------------------------------------------------------------------
// /notifications
// ---------------------------------------------------------------------------
const N_ICON = { booking: CalendarCheck, reminder: Bell, rx: FileText, lab: FlaskConical, access: KeyRound, request: BellRing, lock: Lock, offer: Megaphone, system: Info }
const N_TONE = { booking: 'bg-mint-100 text-mint-700', reminder: 'bg-honey-100 text-honey-700', rx: 'bg-azure-100 text-azure-700', lab: 'bg-honey-100 text-honey-700', access: 'bg-brand-100 text-brand-700', request: 'bg-iris-100 text-iris-700', lock: 'bg-alert-100 text-alert-700', offer: 'bg-coral-100 text-coral-700', system: 'bg-ink-100 text-ink-700' }

export function NotificationsPage() {
  return <Gate><Notifications /></Gate>
}

function Notifications() {
  const { db, update } = useData()
  const { user } = useAuth()
  const { L, t, rel } = useLang()
  const navigate = useNavigate()
  const now = useNow(30000)
  useDocumentTitle(L('Notifications', 'নোটিফিকেশন'))
  const list = notificationsFor(db, user.key)
  const unread = list.filter((x) => !x.read).length
  return (
    <div className="mx-auto max-w-2xl px-3 pt-4 pb-16 sm:px-4 lg:pt-6">
      <PageHeader back title={L('Notifications', 'নোটিফিকেশন')} actions={unread > 0 && <Button size="sm" variant="ghost" icon={CheckCheck} onClick={() => update((d) => markAllRead(d, user.key))}>{L('Mark all read', 'সব পড়া')}</Button>} />
      <div className="card mt-4 overflow-hidden">
        {!list.length ? <EmptyState icon={Bell} title={L('You’re all caught up', 'নতুন কিছু নেই')} /> : (
          <ul className="divide-y divide-ink-100">
            {list.map((x) => {
              const Icon = N_ICON[x.icon] || Info
              return (
                <li key={x.id}>
                  <button
                    onClick={() => { update((d) => markRead(d, x.id)); if (x.link) navigate(x.link) }}
                    className={cn('flex w-full gap-3 px-4 py-3.5 text-left transition hover:bg-ink-50', !x.read && 'bg-brand-50/50')}
                  >
                    <span className={cn('grid size-10 shrink-0 place-items-center rounded-full', N_TONE[x.icon] || N_TONE.system)}><Icon className="size-[18px]" /></span>
                    <div className="min-w-0 flex-1">
                      <p className={cn('text-[14.5px] leading-snug text-ink-900', !x.read && 'font-semibold')}>{t(x.title)}</p>
                      {x.body && <p className="mt-0.5 text-[13px] text-ink-500">{t(x.body)}</p>}
                      <p className="mt-1 text-[12px] text-ink-400">{rel(x.at, now)}</p>
                    </div>
                    {!x.read && <span className="mt-2 size-2.5 shrink-0 rounded-full bg-brand-600" aria-label={L('Unread', 'অপঠিত')} />}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// /post/:id
// ---------------------------------------------------------------------------
export function PostPage() {
  const { id } = useParams()
  const { db } = useData()
  const { L } = useLang()
  const post = db.posts.find((p) => p.id === id)
  useDocumentTitle(L('Post', 'পোস্ট'))
  return (
    <div className="mx-auto max-w-[640px] px-0 pt-4 pb-16 sm:px-4 lg:pt-6">
      <div className="px-3 sm:px-0"><PageHeader back="/" title={L('Post', 'পোস্ট')} /></div>
      <div className="mt-4">{post ? <PostCard post={post} /> : <div className="card"><EmptyState title={L('This post was removed', 'পোস্টটি সরানো হয়েছে')} action={<Button to="/">{L('Go to feed', 'ফিডে যান')}</Button>} /></div>}</div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// /register
// ---------------------------------------------------------------------------
export function RegisterPage() {
  const [params] = useSearchParams()
  return params.get('as') === 'pro' ? <RegisterPro /> : <RegisterPatient />
}

function Steps({ step, labels }) {
  return (
    <div className="mb-5 flex items-center gap-2">
      {labels.map((l, i) => (
        <div key={l} className="flex flex-1 flex-col gap-1.5">
          <span className={cn('h-1.5 rounded-full', i <= step ? 'bg-brand-600' : 'bg-ink-150')} />
          <span className={cn('text-[11.5px] font-semibold', i === step ? 'text-brand-700' : 'text-ink-400')}>{l}</span>
        </div>
      ))}
    </div>
  )
}

function RegisterPatient() {
  const { db, update } = useData()
  const { loginAs } = useAuth()
  const { L, t, digits } = useLang()
  const { toast } = useToast()
  useDocumentTitle(L('Create your Health ID', 'হেলথ আইডি তৈরি'))
  const [step, setStep] = useState(0)
  const [f, setF] = useState({ nid: '', dob: '', phone: '', otp: '', nameEn: '', nameBn: '', sex: 'M', blood: '', area: 'mirpur', password: '', password2: '' })
  const [checking, setChecking] = useState(false)
  const [created, setCreated] = useState(null)
  const set = (patch) => setF((d) => ({ ...d, ...patch }))
  const nidOk = [10, 13, 17].includes(f.nid.length)
  const nidTaken = db.patients.some((p) => p.nid === f.nid)

  const verifyNid = () => {
    setChecking(true)
    setTimeout(() => {
      setChecking(false)
      // The demo "NID server" returns a name for the number.
      set({ nameEn: f.nameEn || 'Farzana Akter', nameBn: f.nameBn || 'ফারজানা আক্তার', sex: 'F' })
      setStep(1)
    }, 900)
  }
  const sendOtp = () => { toast(L('Code sent by SMS', 'এসএমএসে কোড পাঠানো হয়েছে'), { tone: 'info', body: L('Demo code: 123456', 'ডেমো কোড: ১২৩৪৫৬') }); set({ otp: '' }); setStep(2) }
  const create = () => {
    const p = update((d, at) => registerPatient(d, at, {
      nid: f.nid, phone: f.phone, password: f.password, name: { en: f.nameEn, bn: f.nameBn || f.nameEn }, sex: f.sex, dob: f.dob, blood: f.blood || null, area: f.area,
      address: { en: `${AREAS.find((a) => a.id === f.area)?.en}, Dhaka`, bn: `${AREAS.find((a) => a.id === f.area)?.bn}, ঢাকা` },
    }))
    setCreated(p)
  }

  if (created) {
    return (
      <div className="mx-auto max-w-md px-4 py-10">
        <div className="card overflow-hidden text-center">
          <div className="brand-gradient px-6 py-8 text-white">
            <CircleCheck className="mx-auto size-12" />
            <p className="mt-3 text-[13px] font-semibold tracking-wide text-white/80 uppercase">{L('Your lifelong Health ID', 'আপনার আজীবন হেলথ আইডি')}</p>
            <p className="mt-1 font-mono text-[30px] font-extrabold tracking-wider">{created.id}</p>
            <p className="text-[14px] text-white/85">{t(created.name)}</p>
          </div>
          <div className="space-y-4 p-6">
            <div className="mx-auto w-fit rounded-2xl border border-ink-150 p-3"><QRCodeSVG value={`https://viora.health/id/${created.id}`} size={132} fgColor="#0b2b33" /></div>
            <p className="text-[13.5px] text-ink-600">{L('This ID stays the same for life, across every doctor, hospital and lab. Doctors see your records only when you give them a code.', 'এই আইডি আজীবন একই থাকবে, সব ডাক্তার, হাসপাতাল ও ল্যাবে। আপনি কোড দিলেই কেবল ডাক্তার রেকর্ড দেখবেন।')}</p>
            <div className="flex gap-2">
              <Button variant="secondary" block icon={Copy} onClick={async () => { await copyText(created.id); toast(L('ID copied', 'আইডি কপি হয়েছে')) }}>{L('Copy ID', 'আইডি কপি')}</Button>
              <Button block onClick={() => { loginAs('patient', created.id); window.location.assign('/records/new') }}>{L('Add old records', 'পুরনো রেকর্ড যোগ করুন')}</Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-md px-4 pt-6 pb-16">
      <div className="mb-6 flex justify-center"><Logo /></div>
      <div className="card p-5 sm:p-6">
        <h1 className="text-[21px] font-extrabold text-ink-900">{L('Create your Health ID', 'আপনার হেলথ আইডি তৈরি করুন')}</h1>
        <p className="mt-1 mb-5 text-[14px] text-ink-500">{L('One ID for your whole medical history.', 'পুরো চিকিৎসা ইতিহাসের জন্য একটি আইডি।')}</p>
        <Steps step={step} labels={[L('NID', 'এনআইডি'), L('Phone', 'ফোন'), L('Verify', 'যাচাই'), L('Profile', 'প্রোফাইল')]} />

        {step === 0 && (
          <div className="space-y-4">
            <Field label={L('National ID (NID) number', 'জাতীয় পরিচয়পত্র (এনআইডি) নম্বর')} hint={L('10, 13 or 17 digits', '১০, ১৩ বা ১৭ সংখ্যা')} error={nidTaken ? L('An account already exists for this NID. Log in instead.', 'এই এনআইডিতে আগেই অ্যাকাউন্ট আছে। লগইন করুন।') : null}>
              <input className="field font-mono text-[16px]" inputMode="numeric" value={digits(f.nid)} onChange={(e) => set({ nid: digitsOnly(e.target.value).slice(0, 17) })} placeholder="1234567890" />
            </Field>
            <Field label={L('Date of birth', 'জন্ম তারিখ')}><input type="date" className="field" value={f.dob} onChange={(e) => set({ dob: e.target.value })} /></Field>
            <Button block size="lg" icon={IdCard} loading={checking} disabled={!nidOk || !f.dob || nidTaken} onClick={verifyNid}>{L('Check NID', 'এনআইডি যাচাই')}</Button>
            <p className="text-[12.5px] text-ink-500">{L('Demo: any 10-digit number works.', 'ডেমো: যেকোনো ১০ সংখ্যার নম্বর চলবে।')}</p>
          </div>
        )}
        {step === 1 && (
          <div className="space-y-4">
            <InfoNote icon={ShieldCheck} tone="mint">{L(`NID matched: ${f.nameEn}`, `এনআইডি মিলেছে: ${f.nameBn}`)}</InfoNote>
            <Field label={L('Mobile number', 'মোবাইল নম্বর')}><input className="field font-mono text-[16px]" inputMode="tel" value={digits(f.phone)} onChange={(e) => set({ phone: digitsOnly(e.target.value).slice(0, 11) })} placeholder="01XXXXXXXXX" /></Field>
            <Button block size="lg" icon={Smartphone} disabled={!/^01\d{9}$/.test(f.phone)} onClick={sendOtp}>{L('Send code', 'কোড পাঠান')}</Button>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-4">
            <Field label={L(`Code sent to ${f.phone}`, `${digits(f.phone)}-এ পাঠানো কোড`)}>
              <input className="field text-center font-mono text-[26px] font-bold tracking-[0.5em]" inputMode="numeric" maxLength={6} value={digits(f.otp)} onChange={(e) => set({ otp: digitsOnly(e.target.value).slice(0, 6) })} placeholder="••••••" autoComplete="one-time-code" />
            </Field>
            {f.otp.length === 6 && f.otp !== '123456' && <p className="text-[13px] text-alert-600">{L('Wrong code. Demo code is 123456.', 'ভুল কোড। ডেমো কোড ১২৩৪৫৬।')}</p>}
            <Button block size="lg" disabled={f.otp !== '123456'} onClick={() => setStep(3)}>{L('Verify', 'যাচাই করুন')}</Button>
            <button className="block w-full text-center text-[13px] font-semibold text-brand-700" onClick={() => set({ otp: '123456' })}>{L('Fill demo code', 'ডেমো কোড দিন')}</button>
          </div>
        )}
        {step === 3 && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label={L('Name (English)', 'নাম (ইংরেজি)')}><input className="field" value={f.nameEn} onChange={(e) => set({ nameEn: e.target.value })} /></Field>
              <Field label={L('Name (Bangla)', 'নাম (বাংলা)')}><input className="field" value={f.nameBn} onChange={(e) => set({ nameBn: e.target.value })} /></Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label={L('Blood group', 'রক্তের গ্রুপ')} optional>
                <select className="field" value={f.blood} onChange={(e) => set({ blood: e.target.value })}><option value="">—</option>{['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((b) => <option key={b}>{b}</option>)}</select>
              </Field>
              <Field label={L('Area', 'এলাকা')}><select className="field" value={f.area} onChange={(e) => set({ area: e.target.value })}>{AREAS.map((a) => <option key={a.id} value={a.id}>{t(a)}</option>)}</select></Field>
            </div>
            <Segmented value={f.sex} onChange={(v) => set({ sex: v })} items={[{ value: 'F', label: L('Female', 'নারী') }, { value: 'M', label: L('Male', 'পুরুষ') }]} />
            <Field label={L('Password', 'পাসওয়ার্ড')} hint={L('At least 6 characters', 'কমপক্ষে ৬ অক্ষর')}><input type="password" className="field" value={f.password} onChange={(e) => set({ password: e.target.value })} autoComplete="new-password" /></Field>
            <Field label={L('Confirm password', 'পাসওয়ার্ড আবার')} error={f.password2 && f.password2 !== f.password ? L('Passwords don’t match', 'পাসওয়ার্ড মেলেনি') : null}><input type="password" className="field" value={f.password2} onChange={(e) => set({ password2: e.target.value })} autoComplete="new-password" /></Field>
            <Button block size="lg" disabled={!f.nameEn.trim() || f.password.length < 6 || f.password !== f.password2} onClick={create}>{L('Create my Health ID', 'হেলথ আইডি তৈরি করুন')}</Button>
          </div>
        )}
      </div>
      <p className="mt-4 text-center text-[13.5px] text-ink-500">{L('Doctor, hospital or lab?', 'ডাক্তার, হাসপাতাল বা ল্যাব?')} <Link to="/register?as=pro" className="font-semibold text-brand-700">{L('Register here', 'এখানে নিবন্ধন')}</Link></p>
    </div>
  )
}

function RegisterPro() {
  const { db, update } = useData()
  const { loginAs } = useAuth()
  const { L, t } = useLang()
  const navigate = useNavigate()
  useDocumentTitle(L('Join as a professional', 'পেশাদার হিসেবে যোগ দিন'))
  const [kind, setKind] = useState('doctor')
  const [f, setF] = useState({ nameEn: '', nameBn: '', license: '', specialty: 'medicine', degrees: 'MBBS', facilityId: 'HS-30011', fee: '800', type: 'diagnostic', phone: '', area: 'mirpur', password: '' })
  const [stage, setStage] = useState('form')
  const [created, setCreated] = useState(null)
  const set = (patch) => setF((d) => ({ ...d, ...patch }))
  const ok = f.nameEn.trim() && f.license.trim() && f.password.length >= 6

  const submit = () => {
    setStage('checking')
    setTimeout(() => {
      const res = update((d, at) => {
        const r = registerProfessional(d, at, kind === 'doctor'
          ? { kind, name: { en: f.nameEn, bn: f.nameBn || f.nameEn }, license: f.license, specialty: f.specialty, degrees: f.degrees, facilityId: f.facilityId, fee: f.fee }
          : { kind, name: { en: f.nameEn, bn: f.nameBn || f.nameEn }, license: f.license, type: f.type, phone: f.phone, area: f.area, lat: HOME_LOCATION.lat + 0.004, lng: HOME_LOCATION.lng - 0.003, address: { en: `${AREAS.find((a) => a.id === f.area)?.en}, Dhaka`, bn: `${AREAS.find((a) => a.id === f.area)?.bn}, ঢাকা` } })
        const acct = (r.kind === 'doctor' ? d.doctors : d.facilities).find((x) => x.id === r.id)
        acct.password = f.password
        return r
      })
      setCreated(res)
      setStage('done')
    }, 1400)
  }

  if (stage === 'done') {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <div className="card p-6 text-center">
          <CircleCheck className="mx-auto size-14 text-mint-600" />
          <h1 className="mt-3 text-[20px] font-extrabold text-ink-900">{kind === 'doctor' ? L('BMDC number verified', 'বিএমডিসি নম্বর যাচাই হয়েছে') : L('Licence verified', 'লাইসেন্স যাচাই হয়েছে')}</h1>
          <p className="mt-1 text-[14px] text-ink-500">{L('Your Viora ID', 'আপনার ভায়োরা আইডি')}: <b className="font-mono text-ink-900">{created.id}</b></p>
          <p className="mt-2 text-[12.5px] text-ink-400">{L('In the demo, approval is instant.', 'ডেমোতে অনুমোদন সাথে সাথে।')}</p>
          <Button block size="lg" className="mt-5" onClick={() => { loginAs(created.kind, created.id); navigate(created.kind === 'doctor' ? '/doctor' : '/lab') }}>{L('Open my dashboard', 'ড্যাশবোর্ড খুলুন')}</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-md px-4 pt-6 pb-16">
      <div className="mb-6 flex justify-center"><Logo /></div>
      <div className="card space-y-4 p-5 sm:p-6">
        <h1 className="text-[21px] font-extrabold text-ink-900">{L('Join Viora as a professional', 'পেশাদার হিসেবে ভায়োরায় যোগ দিন')}</h1>
        <Segmented value={kind} onChange={setKind} items={[{ value: 'doctor', label: L('Doctor', 'ডাক্তার') }, { value: 'facility', label: L('Hospital / lab', 'হাসপাতাল / ল্যাব') }]} />
        <div className="grid grid-cols-2 gap-3">
          <Field label={L('Name (English)', 'নাম (ইংরেজি)')}><input className="field" value={f.nameEn} onChange={(e) => set({ nameEn: e.target.value })} placeholder={kind === 'doctor' ? 'Dr. …' : ''} /></Field>
          <Field label={L('Name (Bangla)', 'নাম (বাংলা)')} optional><input className="field" value={f.nameBn} onChange={(e) => set({ nameBn: e.target.value })} /></Field>
        </div>
        <Field label={kind === 'doctor' ? L('BMDC registration no.', 'বিএমডিসি রেজিস্ট্রেশন নং') : L('DGHS licence no.', 'ডিজিএইচএস লাইসেন্স নং')}><input className="field font-mono" value={f.license} onChange={(e) => set({ license: e.target.value })} placeholder={kind === 'doctor' ? 'A-12345' : 'HSM-…'} /></Field>
        {kind === 'doctor' ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Field label={L('Specialty', 'বিশেষজ্ঞতা')}><select className="field" value={f.specialty} onChange={(e) => set({ specialty: e.target.value })}>{Object.entries(SPECIALTIES).map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}</select></Field>
              <Field label={L('Fee (৳)', 'ফি (৳)')}><input className="field" inputMode="numeric" value={f.fee} onChange={(e) => set({ fee: digitsOnly(e.target.value) })} /></Field>
            </div>
            <Field label={L('Degrees', 'ডিগ্রি')}><input className="field" value={f.degrees} onChange={(e) => set({ degrees: e.target.value })} /></Field>
            <Field label={L('Chamber', 'চেম্বার')}><select className="field" value={f.facilityId} onChange={(e) => set({ facilityId: e.target.value })}>{db.facilities.map((x) => <option key={x.id} value={x.id}>{t(x.name)}</option>)}</select></Field>
          </>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <Field label={L('Type', 'ধরন')}><select className="field" value={f.type} onChange={(e) => set({ type: e.target.value })}>{['hospital', 'diagnostic', 'clinic'].map((x) => <option key={x} value={x}>{t(facilityTypeLabel(x))}</option>)}</select></Field>
            <Field label={L('Area', 'এলাকা')}><select className="field" value={f.area} onChange={(e) => set({ area: e.target.value })}>{AREAS.map((a) => <option key={a.id} value={a.id}>{t(a)}</option>)}</select></Field>
            <Field label={L('Phone', 'ফোন')} className="col-span-2"><input className="field" value={f.phone} onChange={(e) => set({ phone: e.target.value })} /></Field>
          </div>
        )}
        <Field label={L('Password', 'পাসওয়ার্ড')}><input type="password" className="field" value={f.password} onChange={(e) => set({ password: e.target.value })} autoComplete="new-password" /></Field>
        <Button block size="lg" loading={stage === 'checking'} disabled={!ok} onClick={submit}>{stage === 'checking' ? L('Verifying…', 'যাচাই হচ্ছে…') : L('Submit for verification', 'যাচাইয়ের জন্য জমা দিন')}</Button>
      </div>
      <p className="mt-4 text-center text-[13.5px] text-ink-500"><Link to="/register" className="font-semibold text-brand-700">{L('Patient? Create a Health ID', 'রোগী? হেলথ আইডি তৈরি করুন')}</Link></p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// /me
// ---------------------------------------------------------------------------
export function MePage() {
  return <Gate><Me /></Gate>
}

function SettingsCard() {
  const { reset } = useData()
  const { logout } = useAuth()
  const { L, lang, setLang } = useLang()
  const { toast, confirm } = useToast()
  const navigate = useNavigate()
  const [large, setLarge] = useState(() => document.documentElement.classList.contains('text-large'))
  return (
    <section className="card space-y-4 p-4">
      <SectionTitle title={L('Settings', 'সেটিংস')} />
      <div className="flex items-center gap-3"><Languages className="size-5 text-ink-400" /><p className="flex-1 text-[14.5px] font-semibold text-ink-800">{L('Language', 'ভাষা')}</p><Segmented value={lang} onChange={setLang} items={[{ value: 'en', label: 'English' }, { value: 'bn', label: 'বাংলা' }]} /></div>
      <div className="flex items-center gap-3"><Type className="size-5 text-ink-400" /><div className="flex-1"><Switch checked={large} onChange={(v) => { setLarge(v); document.documentElement.classList.toggle('text-large', v); localStorage.setItem('viora.large', v ? '1' : '') }} label={L('Larger text', 'বড় লেখা')} /></div></div>
      <div className="flex flex-wrap gap-2 border-t border-ink-100 pt-4">
        <Button variant="secondary" icon={RotateCcw} onClick={async () => { if (await confirm({ title: L('Reset demo data?', 'ডেমো ডেটা রিসেট করবেন?'), body: L('All changes in this browser go back to the starting state.', 'এই ব্রাউজারের সব পরিবর্তন শুরুর অবস্থায় ফিরবে।'), confirmLabel: L('Reset', 'রিসেট'), tone: 'danger' })) { reset(); toast(L('Demo data reset', 'ডেমো ডেটা রিসেট হয়েছে')) } }}>{L('Reset demo', 'ডেমো রিসেট')}</Button>
        <Button variant="danger-soft" icon={LogOut} onClick={() => { logout(); navigate('/') }}>{L('Log out', 'লগআউট')}</Button>
      </div>
    </section>
  )
}

function Me() {
  const { user } = useAuth()
  const { L } = useLang()
  useDocumentTitle(L('Me', 'আমি'))
  return (
    <div className="mx-auto max-w-[1000px] px-3 pt-4 pb-16 sm:px-4 lg:px-6 lg:pt-6">
      {user.role === 'patient' ? <PatientMe /> : user.role === 'doctor' ? <ProMe kind="doctor" /> : <ProMe kind="facility" />}
      <div className="mt-5"><SettingsCard /></div>
    </div>
  )
}

function PatientMe() {
  const { db, update } = useData()
  const { user, switchMember } = useAuth()
  const { L, t, n, date, time } = useLang()
  const { toast, confirm } = useToast()
  const now = useNow(60000)
  const p = user.account
  const appts = db.appointments.filter((a) => user.members.some((m) => m.id === a.patientId) && ['booked', 'planned'].includes(a.status)).sort((a, b) => a.date.localeCompare(b.date))
  return (
    <div className="space-y-5">
      <section className="card flex flex-wrap items-center gap-4 p-5">
        <Avatar src={p.photo} name={p.name.en} size={64} />
        <div className="min-w-0 flex-1">
          <h1 className="text-[22px] font-extrabold text-ink-900">{t(p.name)}</h1>
          <p className="text-[13.5px] text-ink-500">{L(`${patientAge(p.dob, now)} yrs`, `${n(patientAge(p.dob, now))} বছর`)} · {p.blood} · {p.phone}</p>
        </div>
        <div className="rounded-2xl border border-ink-150 p-2"><QRCodeSVG value={`https://viora.health/id/${p.id}`} size={64} fgColor="#0b2b33" /></div>
        <div className="w-full sm:w-auto"><p className="eyebrow">{L('Health ID', 'হেলথ আইডি')}</p><p className="font-mono text-[18px] font-bold text-ink-900">{p.id}</p></div>
      </section>
      <div className="grid gap-5 md:grid-cols-2">
        <section className="card p-4">
          <SectionTitle title={L('Appointments', 'অ্যাপয়েন্টমেন্ট')} />
          {!appts.length ? <p className="text-[14px] text-ink-500">{L('No upcoming visits.', 'সামনে কোনো ভিজিট নেই।')}</p> : (
            <ul className="space-y-2">
              {appts.map((a) => {
                const d = a.doctorId ? getDoctor(db, a.doctorId) : null
                const f = getFacility(db, a.facilityId)
                const who = getPatient(db, a.patientId)
                return (
                  <li key={a.id} className="rounded-xl bg-ink-50 p-3">
                    <div className="flex items-start gap-3">
                      {d ? <Avatar src={d.photo} name={d.name.en} size={40} /> : <Avatar name={f.name.en} short={f.short} color={f.color} size={40} square />}
                      <div className="min-w-0 flex-1 text-[13.5px]">
                        <p className="font-semibold text-ink-900">{d ? t(d.name) : t(a.reason)}</p>
                        <p className="text-ink-500">{date(a.date, 'full')}{a.time ? ` · ${time(a.time)}` : ''}{a.serial ? ` · ${L('Serial', 'সিরিয়াল')} #${n(a.serial)}` : ''}</p>
                        <p className="text-ink-500">{t(f.name)}{who.id !== p.id ? ` · ${t(who.name).split(' ')[0]}` : ''}</p>
                      </div>
                      {a.status === 'booked' && <Button size="xs" variant="ghost" icon={X} onClick={async () => { if (await confirm({ title: L('Cancel this booking?', 'বুকিং বাতিল করবেন?'), confirmLabel: L('Cancel booking', 'বাতিল করুন'), tone: 'danger' })) { update((dd) => cancelAppointment(dd, a.id)); toast(L('Booking cancelled', 'বুকিং বাতিল হয়েছে')) } }}>{L('Cancel', 'বাতিল')}</Button>}
                      {a.status === 'planned' && <Badge size="xs" tone="azure">{L('Follow-up', 'ফলো-আপ')}</Badge>}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
        <section className="card p-4">
          <SectionTitle title={L('Family', 'পরিবার')} sub={L('Manage records for people who depend on you.', 'যারা আপনার ওপর নির্ভরশীল তাদের রেকর্ড দেখুন।')} />
          <ul className="space-y-1">
            {user.members.map((m) => {
              const rel = p.family.find((x) => x.id === m.id)?.relation
              return (
                <li key={m.id}>
                  <button onClick={() => { switchMember(m.id); toast(L(`Viewing ${m.name.en.split(' ')[0]}’s records`, `${m.name.bn.split(' ')[0]}-এর রেকর্ড দেখছেন`)) }} className={cn('flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-ink-50', m.id === user.patient.id && 'bg-brand-50')}>
                    <Avatar src={m.photo} name={m.name.en} size={40} />
                    <div className="min-w-0 flex-1"><p className="text-[14px] font-semibold text-ink-900">{t(m.name)}</p><p className="text-[12px] text-ink-500">{rel ? t(rel) : L('You', 'আপনি')} · <span className="font-mono">{m.id}</span></p></div>
                    {m.id === user.patient.id ? <Badge size="xs" tone="brand">{L('Active', 'চালু')}</Badge> : <ChevronRight className="size-4 text-ink-400" />}
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {[[Siren, L('Emergency card', 'জরুরি কার্ড'), '/emergency'], [KeyRound, L('Who can see my records', 'কারা রেকর্ড দেখছেন'), '/share'], [Users, L('Find a doctor', 'ডাক্তার খুঁজুন'), '/find']].map(([Icon, label, to]) => (
          <Link key={to} to={to} className="card flex items-center gap-3 p-4 hover:shadow-raised"><Icon className="size-5 text-brand-600" /><span className="flex-1 text-[14.5px] font-semibold text-ink-800">{label}</span><ChevronRight className="size-4 text-ink-400" /></Link>
        ))}
      </div>
    </div>
  )
}

function ProMe({ kind }) {
  const { db } = useData()
  const { user } = useAuth()
  const { L, t, n } = useLang()
  const info = kind === 'doctor' ? user.doctor : user.facility
  const posts = db.posts.filter((p) => p.author.kind === kind && p.author.id === user.id).length
  return (
    <section className="card flex flex-wrap items-center gap-4 p-5">
      {kind === 'doctor' ? <Avatar src={info.photo} name={info.name.en} size={64} verified /> : <Avatar name={info.name.en} short={info.short} color={info.color} size={64} square />}
      <div className="min-w-0 flex-1">
        <h1 className="text-[22px] font-extrabold text-ink-900">{t(info.name)}</h1>
        <p className="text-[13.5px] text-ink-500">{kind === 'doctor' ? `${t(specialtyLabel(info.specialty))} · BMDC ${info.bmdc}` : `${t(facilityTypeLabel(info.type))} · ${info.id}`}</p>
        <p className="text-[13px] text-ink-500">{L(`${posts} posts`, `${n(posts)}টি পোস্ট`)}</p>
      </div>
      <div className="flex gap-2">
        <Button variant="secondary" icon={kind === 'doctor' ? Stethoscope : Building2} to={kind === 'doctor' ? `/doctor/${user.id}` : `/facility/${user.id}`}>{L('Public page', 'পাবলিক পেজ')}</Button>
        <Button icon={Megaphone} to="/promote">{L('Promote', 'প্রমোট')}</Button>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// /emergency
// ---------------------------------------------------------------------------
export function EmergencyPage() {
  return <Gate role="patient"><Emergency /></Gate>
}

function Emergency() {
  const { db } = useData()
  const { user } = useAuth()
  const lang = useLang()
  const { L, t, n, digits } = lang
  const now = useNow(60000)
  const p = user.patient
  const snap = snapshotWithDb(db, p.id, now)
  useDocumentTitle(L('Emergency card', 'জরুরি কার্ড'))
  return (
    <div className="mx-auto max-w-md px-3 pt-4 pb-16 sm:px-4 lg:pt-8">
      <div className="no-print mb-4 flex items-center justify-between"><PageHeader back title={L('Emergency card', 'জরুরি কার্ড')} /><Button size="sm" variant="secondary" icon={Printer} onClick={() => window.print()}>{L('Print', 'প্রিন্ট')}</Button></div>
      <div className="print-area overflow-hidden rounded-3xl border-2 border-alert-500 bg-white shadow-raised">
        <div className="flex items-center gap-3 bg-alert-600 px-5 py-3 text-white"><Siren className="size-6" /><p className="text-[16px] font-extrabold tracking-wide uppercase">{L('Medical emergency info', 'জরুরি চিকিৎসা তথ্য')}</p></div>
        <div className="space-y-4 p-5">
          <div className="flex items-center gap-3">
            <Avatar src={p.photo} name={p.name.en} size={56} />
            <div className="min-w-0 flex-1"><p className="text-[19px] font-extrabold text-ink-900">{t(p.name)}</p><p className="text-[13.5px] text-ink-600">{L(`${patientAge(p.dob, now)} yrs`, `${n(patientAge(p.dob, now))} বছর`)} · {p.sex === 'M' ? L('Male', 'পুরুষ') : L('Female', 'নারী')}</p></div>
            <div className="text-center"><Droplet className="mx-auto size-5 text-alert-600" /><p className="text-[20px] font-extrabold text-alert-600">{p.blood || '—'}</p></div>
          </div>
          <div className="rounded-2xl bg-alert-50 p-3">
            <p className="flex items-center gap-1.5 text-[12px] font-bold tracking-wide text-alert-700 uppercase"><TriangleAlert className="size-4" />{L('Allergies', 'অ্যালার্জি')}</p>
            {p.allergies.length ? p.allergies.map((a) => <p key={a.id} className="mt-1 text-[15px] font-bold text-alert-900">{t(a.substance)} <span className="text-[13px] font-normal">({t(a.reaction).split(';')[0]})</span></p>) : <p className="mt-1 text-[14px] text-ink-600">{L('None known', 'জানা নেই')}</p>}
          </div>
          <div>
            <p className="eyebrow">{L('Conditions', 'রোগ')}</p>
            <p className="mt-1 text-[14.5px] text-ink-800">{p.conditions.filter((c) => c.status === 'active').map((c) => t(c.name)).join(', ') || L('None', 'নেই')}</p>
          </div>
          <div>
            <p className="eyebrow flex items-center gap-1"><Pill className="size-3.5" />{L('Current medicines', 'এখনকার ওষুধ')}</p>
            <ul className="mt-1 space-y-0.5 text-[14px] text-ink-800">{snap.currentMeds.map((m) => <li key={m.drug}>{m.drug} {m.strength} · {digits(m.dose)} {TIMINGS[m.timing] ? `· ${t(TIMINGS[m.timing])}` : ''}</li>)}{!snap.currentMeds.length && <li>{L('None', 'নেই')}</li>}</ul>
          </div>
          {p.emergency && (
            <a href={`tel:${p.emergency.phone}`} className="flex items-center gap-3 rounded-2xl bg-ink-900 p-3 text-white">
              <Phone className="size-5" />
              <div className="min-w-0 flex-1"><p className="text-[12px] text-white/70">{L('Emergency contact', 'জরুরি যোগাযোগ')} · {t(p.emergency.relation)}</p><p className="text-[15px] font-bold">{t(p.emergency.name)} · {digits(p.emergency.phone)}</p></div>
            </a>
          )}
          <div className="flex items-center gap-3 border-t border-dashed border-ink-200 pt-4">
            <QRCodeSVG value={`https://viora.health/id/${p.id}`} size={72} fgColor="#0b2b33" />
            <div className="text-[12.5px] text-ink-500"><p className="font-mono text-[14px] font-bold text-ink-900">{p.id}</p><p>{L('Doctors: ask the family for a Viora code to see the full history.', 'ডাক্তার: পুরো ইতিহাস দেখতে পরিবারের কাছে ভায়োরা কোড চান।')}</p></div>
          </div>
        </div>
      </div>
      <a href="tel:999" className="no-print mt-4 flex items-center justify-center gap-2 rounded-2xl bg-alert-600 py-3.5 text-[16px] font-bold text-white"><Phone className="size-5" />{L('Call 999', '৯৯৯-এ কল করুন')}</a>
    </div>
  )
}

// ---------------------------------------------------------------------------
// /about
// ---------------------------------------------------------------------------
export function AboutPage() {
  const { L } = useLang()
  useDocumentTitle(L('About', 'পরিচিতি'))
  const points = [
    [IdCard, L('One lifelong Health ID', 'একটি আজীবন হেলথ আইডি'), L('Created with your NID. Every prescription, report and scan from every doctor and lab lands in one place.', 'এনআইডি দিয়ে তৈরি। সব ডাক্তার ও ল্যাবের প্রেসক্রিপশন, রিপোর্ট, স্ক্যান এক জায়গায়।')],
    [KeyRound, L('You decide who sees it', 'কে দেখবে, আপনি ঠিক করবেন'), L('A one-time code gives a doctor access for 15 minutes to 4 hours. Every opening is logged.', 'এককালীন কোডে ডাক্তার ১৫ মিনিট থেকে ৪ ঘণ্টা দেখতে পারেন। প্রতিটি খোলা রেকর্ড হয়।')],
    [ShieldCheck, L('Safer prescriptions', 'নিরাপদ প্রেসক্রিপশন'), L('Doctors get an AI summary and live warnings for allergies, kidney problems, dengue and drug clashes.', 'ডাক্তার পান এআই সারাংশ আর অ্যালার্জি, কিডনি, ডেঙ্গু ও ওষুধের সংঘাতের সতর্কতা।')],
    [FlaskConical, L('Reports go straight in', 'রিপোর্ট সরাসরি রেকর্ডে'), L('Labs send results by Health ID. No lost papers, no repeated tests.', 'ল্যাব হেলথ আইডি দিয়ে ফল পাঠায়। কাগজ হারায় না, পরীক্ষা বারবার করতে হয় না।')],
  ]
  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 pb-16">
      <div className="card overflow-hidden">
        <div className="brand-gradient px-6 py-10 text-white">
          <Logo white />
          <h1 className="mt-5 text-[28px] leading-tight font-extrabold">{L('Your whole medical history, wherever you go for care.', 'যেখানেই চিকিৎসা নিন, পুরো ইতিহাস সাথে।')}</h1>
          <p className="mt-2 text-[15px] text-white/85">{L('In Bangladesh most patients carry no history, so doctors prescribe from today’s symptoms alone. Viora fixes that.', 'বাংলাদেশে বেশির ভাগ রোগীর কাছে আগের ইতিহাস থাকে না, তাই ডাক্তার শুধু আজকের উপসর্গ দেখে ওষুধ দেন। ভায়োরা এই সমস্যার সমাধান।')}</p>
        </div>
        <div className="grid gap-4 p-6 sm:grid-cols-2">
          {points.map(([Icon, title, body]) => (
            <div key={title} className="flex gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icon className="size-5" /></span><div><p className="text-[15px] font-bold text-ink-900">{title}</p><p className="mt-0.5 text-[13.5px] text-ink-600">{body}</p></div></div>
          ))}
        </div>
        <div className="border-t border-ink-100 p-6 text-[12.5px] text-ink-500">
          <p>{L('Demo build for eHealth Hackathon BD. All patients, doctors, hospitals and labs are fictional. The AI is a rule-based simulation that runs in your browser; no data leaves this device.', 'ইহেলথ হ্যাকাথন বিডির ডেমো। সব রোগী, ডাক্তার, হাসপাতাল ও ল্যাব কাল্পনিক। এআই একটি নিয়মভিত্তিক সিমুলেশন যা ব্রাউজারেই চলে; কোনো ডেটা এই ডিভাইসের বাইরে যায় না।')}</p>
          <p className="mt-1">{L('Photos: Pexels (see CREDITS.md).', 'ছবি: পেক্সেলস (CREDITS.md দেখুন)।')}</p>
          <div className="mt-4 flex gap-2"><Button to="/register">{L('Create a Health ID', 'হেলথ আইডি তৈরি')}</Button><Button variant="secondary" to="/">{L('Open the feed', 'ফিড দেখুন')}</Button></div>
        </div>
      </div>
    </div>
  )
}

