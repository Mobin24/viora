import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { Camera, FileText, FlaskConical, Syringe, ScanLine, Upload, Sparkles, CircleCheck, RotateCcw, ImagePlus } from 'lucide-react'
import Gate from '../components/Gate.jsx'
import { MedList, emptyMed } from '../components/MedEditor.jsx'
import { Button, Field, InfoNote, PageHeader, Spinner } from '../components/ui.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useData } from '../lib/store.jsx'
import { useLang } from '../lib/i18n.jsx'
import { useToast } from '../lib/toast.jsx'
import { useDocumentTitle } from '../lib/hooks.js'
import { addRecord } from '../lib/actions.js'
import { LAB_TESTS, flagFor } from '../data/catalog.js'
import { cn, fileToDataUrl } from '../lib/utils.js'

const SAMPLE_PAPER = '/images/records/sample-paper-prescription.jpg'

// What the "AI reader" pulls out of the bundled sample prescription.
const SAMPLE_READ = {
  doctor: 'Dr. Mahbub Alam',
  place: 'Popular Chamber, Mirpur 2',
  date: '2026-11-28',
  complaints: 'Cough and runny nose for 5 days',
  dx: 'Upper respiratory tract infection',
  meds: [
    { drug: 'Azithromycin', strength: '500 mg', dose: '0+0+1', timing: 'after-dinner', days: 3, ongoing: false },
    { drug: 'Fexofenadine', strength: '120 mg', dose: '0+0+1', timing: 'after-dinner', days: 7, ongoing: false },
    { drug: 'Paracetamol', strength: '500 mg', dose: '1+1+1', timing: 'as-needed', days: 5, ongoing: false },
  ],
}

const stripKeys = (meds) => meds.filter((m) => m.drug.trim()).map(({ key, ...m }) => (void key, m))

export default function AddRecordPage() {
  return <Gate role="patient"><AddRecord /></Gate>
}

function AddRecord() {
  const { L } = useLang()
  const [mode, setMode] = useState('scan')
  useDocumentTitle(L('Add a record', 'রেকর্ড যোগ করুন'))
  const modes = [
    { value: 'scan', icon: ScanLine, label: L('Scan paper', 'কাগজ স্ক্যান'), sub: L('Old prescription or report', 'পুরনো প্রেসক্রিপশন বা রিপোর্ট') },
    { value: 'rx', icon: FileText, label: L('Prescription', 'প্রেসক্রিপশন'), sub: L('Type it in', 'নিজে লিখুন') },
    { value: 'lab', icon: FlaskConical, label: L('Lab result', 'ল্যাব রিপোর্ট'), sub: L('Enter the values', 'মানগুলো লিখুন') },
    { value: 'vac', icon: Syringe, label: L('Vaccine', 'টিকা'), sub: L('Dose and date', 'ডোজ ও তারিখ') },
  ]
  return (
    <div className="mx-auto max-w-3xl px-3 pt-4 pb-16 sm:px-4 lg:pt-6">
      <PageHeader back="/records" title={L('Add a record', 'রেকর্ড যোগ করুন')} subtitle={L('Bring old papers into your lifelong history. Reports from Viora doctors and labs arrive on their own.', 'পুরনো কাগজ আপনার আজীবন ইতিহাসে যোগ করুন। ভায়োরার ডাক্তার ও ল্যাবের রিপোর্ট নিজে থেকেই চলে আসে।')} />
      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {modes.map((m) => (
          <button
            key={m.value}
            onClick={() => setMode(m.value)}
            className={cn('rounded-2xl border p-3 text-left transition', mode === m.value ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600' : 'border-ink-150 bg-white hover:border-ink-300')}
          >
            <m.icon className={cn('size-5', mode === m.value ? 'text-brand-700' : 'text-ink-500')} />
            <p className="mt-2 text-[14px] font-bold text-ink-900">{m.label}</p>
            <p className="text-[12px] text-ink-500">{m.sub}</p>
          </button>
        ))}
      </div>
      <div className="card mt-4 p-4 sm:p-5">
        {mode === 'scan' && <ScanForm />}
        {mode === 'rx' && <RxForm />}
        {mode === 'lab' && <LabForm />}
        {mode === 'vac' && <VaccineForm />}
      </div>
    </div>
  )
}

function useSave() {
  const { update } = useData()
  const { user } = useAuth()
  const { toast } = useToast()
  const { L } = useLang()
  const navigate = useNavigate()
  return (record) => {
    const r = update((draft, now) => addRecord(draft, now, { patientId: user.patient.id, src: 'self', ...record }))
    toast(L('Added to your records', 'রেকর্ডে যোগ হয়েছে'))
    navigate(`/records/${r.id}`, { replace: true })
  }
}

function ScanForm() {
  const { L, n } = useLang()
  const { toast } = useToast()
  const save = useSave()
  const fileRef = useRef(null)
  const [image, setImage] = useState(null)
  const [stage, setStage] = useState('pick') // pick | reading | review
  const [data, setData] = useState(null)

  const read = (src, sample) => {
    setImage(src)
    setStage('reading')
    setTimeout(() => {
      setData(sample
        ? { ...SAMPLE_READ, meds: SAMPLE_READ.meds.map((m, i) => ({ ...m, key: `s${i}` })), confidence: 0.91 }
        : { doctor: '', place: '', date: '', complaints: '', dx: '', meds: [emptyMed()], confidence: 0.62 })
      setStage('review')
    }, 1900)
  }
  const onFile = async (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    try {
      read(await fileToDataUrl(f), false)
    } catch {
      toast(L('Could not open that image', 'ছবিটি খোলা যায়নি'), { tone: 'error' })
    }
  }

  if (stage === 'pick') {
    return (
      <div className="space-y-4">
        <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} />
        <button onClick={() => fileRef.current?.click()} className="flex w-full flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-ink-200 px-4 py-10 text-center hover:border-brand-400 hover:bg-brand-50/40">
          <span className="grid size-14 place-items-center rounded-2xl bg-brand-600 text-white"><Camera className="size-7" /></span>
          <span className="text-[16px] font-bold text-ink-900">{L('Take a photo or choose a file', 'ছবি তুলুন বা ফাইল বেছে নিন')}</span>
          <span className="max-w-sm text-[13.5px] text-ink-500">{L('Lay the paper flat in good light. Viora reads the doctor, medicines and tests for you.', 'ভালো আলোয় কাগজ সমান করে রাখুন। ভায়োরা ডাক্তার, ওষুধ ও পরীক্ষা পড়ে নেবে।')}</span>
        </button>
        <div className="flex items-center gap-3 rounded-2xl bg-ink-50 p-3">
          <img src={SAMPLE_PAPER} alt="" className="h-16 w-12 rounded-lg object-cover ring-1 ring-ink-200" />
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold text-ink-900">{L('No paper at hand?', 'হাতে কাগজ নেই?')}</p>
            <p className="text-[12.5px] text-ink-500">{L('Try the demo with a sample prescription.', 'নমুনা প্রেসক্রিপশন দিয়ে ডেমো দেখুন।')}</p>
          </div>
          <Button size="sm" variant="secondary" icon={ImagePlus} onClick={() => read(SAMPLE_PAPER, true)}>{L('Use sample', 'নমুনা নিন')}</Button>
        </div>
      </div>
    )
  }

  if (stage === 'reading') {
    return (
      <div className="grid items-center gap-5 sm:grid-cols-[200px_1fr]">
        <div className="relative overflow-hidden rounded-2xl ring-1 ring-ink-150">
          <img src={image} alt="" className="max-h-72 w-full object-cover" />
          <div className="absolute inset-x-0 h-12 animate-scan bg-linear-to-b from-transparent via-brand-400/40 to-transparent" />
        </div>
        <div className="flex flex-col items-center gap-3 py-6 text-center sm:items-start sm:text-left">
          <Spinner className="size-7 text-brand-600" />
          <p className="text-[16px] font-bold text-ink-900">{L('Reading your paper…', 'কাগজটি পড়া হচ্ছে…')}</p>
          <p className="text-[13.5px] text-ink-500">{L('Finding doctor, date, diagnosis and medicines (Bangla and English handwriting).', 'ডাক্তার, তারিখ, রোগনির্ণয় ও ওষুধ খোঁজা হচ্ছে (বাংলা ও ইংরেজি হাতের লেখা)।')}</p>
        </div>
      </div>
    )
  }

  const set = (patch) => setData((d) => ({ ...d, ...patch }))
  const canSave = data.date && (data.dx || data.meds.some((m) => m.drug))
  return (
    <div className="grid gap-5 md:grid-cols-[220px_minmax(0,1fr)]">
      <div className="space-y-2">
        <img src={image} alt="" className="w-full rounded-2xl object-cover ring-1 ring-ink-150 md:max-h-[420px]" />
        <Button size="sm" variant="ghost" icon={RotateCcw} block onClick={() => { setStage('pick'); setImage(null) }}>{L('Use another photo', 'অন্য ছবি দিন')}</Button>
      </div>
      <div className="min-w-0 space-y-4">
        <InfoNote icon={Sparkles} tone={data.confidence > 0.8 ? 'mint' : 'honey'}>
          {data.confidence > 0.8
            ? L(`Read with ${Math.round(data.confidence * 100)}% confidence. Check each line against the paper, then save.`, `${n(Math.round(data.confidence * 100))}% নিশ্চয়তায় পড়া হয়েছে। প্রতিটি লাইন কাগজের সাথে মিলিয়ে সেভ করুন।`)
            : L('The writing was hard to read. Please fill in what you can see.', 'লেখা পড়া কঠিন ছিল। যা দেখতে পাচ্ছেন তা লিখে দিন।')}
        </InfoNote>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={L('Doctor', 'ডাক্তার')}><input className="field" value={data.doctor} onChange={(e) => set({ doctor: e.target.value })} /></Field>
          <Field label={L('Date', 'তারিখ')}><input type="date" className="field" value={data.date} onChange={(e) => set({ date: e.target.value })} /></Field>
        </div>
        <Field label={L('Chamber / hospital', 'চেম্বার / হাসপাতাল')} optional><input className="field" value={data.place} onChange={(e) => set({ place: e.target.value })} /></Field>
        <Field label={L('Complaints', 'সমস্যা')} optional><input className="field" value={data.complaints} onChange={(e) => set({ complaints: e.target.value })} /></Field>
        <Field label={L('Diagnosis', 'রোগনির্ণয়')}><input className="field" value={data.dx} onChange={(e) => set({ dx: e.target.value })} /></Field>
        <div>
          <p className="label mb-1.5">{L('Medicines', 'ওষুধ')}</p>
          <MedList meds={data.meds} onChange={(meds) => set({ meds })} />
        </div>
        <Button
          block size="lg" icon={CircleCheck} disabled={!canSave}
          onClick={() => save({
            type: 'scan', src: 'scan', docType: 'prescription', image, date: data.date, confidence: data.confidence,
            title: { en: data.dx ? `Prescription: ${data.dx}` : 'Scanned prescription', bn: data.dx ? `প্রেসক্রিপশন: ${data.dx}` : 'স্ক্যান করা প্রেসক্রিপশন' },
            ext: data.doctor ? { name: data.doctor, place: data.place || null } : null,
            complaints: data.complaints || null, dx: data.dx || null, meds: stripKeys(data.meds), advice: [],
          })}
        >
          {L('Save to my records', 'রেকর্ডে সেভ করুন')}
        </Button>
      </div>
    </div>
  )
}

function RxForm() {
  const { L } = useLang()
  const save = useSave()
  const [f, setF] = useState({ doctor: '', place: '', date: '', dx: '', meds: [emptyMed()] })
  const set = (patch) => setF((d) => ({ ...d, ...patch }))
  const ok = f.doctor && f.date && f.dx
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={L('Doctor’s name', 'ডাক্তারের নাম')}><input className="field" value={f.doctor} onChange={(e) => set({ doctor: e.target.value })} placeholder={L('Dr. …', 'ডা. …')} /></Field>
        <Field label={L('Date of visit', 'ভিজিটের তারিখ')}><input type="date" className="field" value={f.date} onChange={(e) => set({ date: e.target.value })} /></Field>
      </div>
      <Field label={L('Chamber / hospital', 'চেম্বার / হাসপাতাল')} optional><input className="field" value={f.place} onChange={(e) => set({ place: e.target.value })} /></Field>
      <Field label={L('Diagnosis or problem', 'রোগনির্ণয় বা সমস্যা')}><input className="field" value={f.dx} onChange={(e) => set({ dx: e.target.value })} /></Field>
      <div>
        <p className="label mb-1.5">{L('Medicines', 'ওষুধ')}</p>
        <MedList meds={f.meds} onChange={(meds) => set({ meds })} />
      </div>
      <Button
        block size="lg" icon={CircleCheck} disabled={!ok}
        onClick={() => save({
          type: 'prescription', date: f.date, title: { en: f.dx, bn: f.dx }, dx: { en: f.dx, bn: f.dx },
          ext: { name: f.doctor, place: f.place || null }, meds: stripKeys(f.meds), advice: [], tests: [],
        })}
      >
        {L('Save prescription', 'প্রেসক্রিপশন সেভ করুন')}
      </Button>
    </div>
  )
}

function LabForm() {
  const { L, t } = useLang()
  const { db } = useData()
  const save = useSave()
  const [test, setTest] = useState('cbc')
  const [date, setDate] = useState('')
  const [facilityId, setFacilityId] = useState('')
  const [values, setValues] = useState({})
  const def = LAB_TESTS[test]
  const tests = Object.entries(LAB_TESTS).filter(([, v]) => !v.imaging)
  const filled = def.params.filter((p) => values[p.key] !== undefined && values[p.key] !== '')
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={L('Test', 'পরীক্ষা')}>
          <select className="field" value={test} onChange={(e) => { setTest(e.target.value); setValues({}) }}>
            {tests.map(([k, v]) => <option key={k} value={k}>{t(v.name)}</option>)}
          </select>
        </Field>
        <Field label={L('Report date', 'রিপোর্টের তারিখ')}><input type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      </div>
      <Field label={L('Lab', 'ল্যাব')} optional>
        <select className="field" value={facilityId} onChange={(e) => setFacilityId(e.target.value)}>
          <option value="">{L('Other / not listed', 'অন্য / তালিকায় নেই')}</option>
          {db.facilities.map((fac) => <option key={fac.id} value={fac.id}>{t(fac.name)}</option>)}
        </select>
      </Field>
      <div className="overflow-hidden rounded-2xl border border-ink-150">
        {def.params.map((p) => {
          const v = values[p.key]
          const flag = v !== undefined && v !== '' ? flagFor(p, p.qual ? v : Number(v)) : ''
          return (
            <div key={p.key} className="flex items-center gap-3 border-b border-ink-100 px-3 py-2 last:border-0">
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold text-ink-800">{p.name}</p>
                <p className="text-[12px] text-ink-400">{p.qual ? p.normal : p.ref} {p.unit}</p>
              </div>
              <input
                className={cn('field w-28 text-right font-semibold', flag && 'border-alert-300 text-alert-700')}
                inputMode={p.qual ? 'text' : 'decimal'}
                value={v ?? ''}
                onChange={(e) => setValues((x) => ({ ...x, [p.key]: e.target.value }))}
                aria-label={p.name}
              />
              <span className={cn('w-4 text-[11px] font-extrabold', flag ? 'text-alert-600' : 'text-transparent')}>{flag || '·'}</span>
            </div>
          )
        })}
      </div>
      <Button
        block size="lg" icon={Upload} disabled={!date || !filled.length}
        onClick={() => save({
          type: 'lab', date, facilityId: facilityId || null, labNo: null, reportedBy: null, title: null,
          panels: [{ test, results: Object.fromEntries(filled.map((p) => [p.key, p.qual ? values[p.key] : Number(values[p.key])])) }],
        })}
      >
        {L('Save result', 'ফল সেভ করুন')}
      </Button>
    </div>
  )
}

function VaccineForm() {
  const { L } = useLang()
  const save = useSave()
  const [f, setF] = useState({ vaccine: '', dose: '', date: '', nextDue: '', batch: '' })
  const set = (patch) => setF((d) => ({ ...d, ...patch }))
  const presets = ['Influenza (flu)', 'Hepatitis B', 'COVID-19', 'Tetanus (TT)', 'Typhoid']
  return (
    <div className="space-y-4">
      <Field label={L('Vaccine', 'টিকা')}>
        <input className="field" value={f.vaccine} onChange={(e) => set({ vaccine: e.target.value })} list="vaccine-presets" />
        <datalist id="vaccine-presets">{presets.map((p) => <option key={p} value={p} />)}</datalist>
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={L('Dose', 'ডোজ')}><input className="field" value={f.dose} onChange={(e) => set({ dose: e.target.value })} placeholder={L('e.g. 2nd dose', 'যেমন ২য় ডোজ')} /></Field>
        <Field label={L('Date given', 'দেওয়ার তারিখ')}><input type="date" className="field" value={f.date} onChange={(e) => set({ date: e.target.value })} /></Field>
        <Field label={L('Next dose due', 'পরের ডোজ')} optional><input type="date" className="field" value={f.nextDue} onChange={(e) => set({ nextDue: e.target.value })} /></Field>
        <Field label={L('Batch no.', 'ব্যাচ নং')} optional><input className="field" value={f.batch} onChange={(e) => set({ batch: e.target.value })} /></Field>
      </div>
      <Button
        block size="lg" icon={CircleCheck} disabled={!f.vaccine || !f.date}
        onClick={() => save({
          type: 'vaccine', date: f.date, title: { en: f.vaccine, bn: f.vaccine }, vaccine: { en: f.vaccine, bn: f.vaccine },
          dose: { en: f.dose || '—', bn: f.dose || '—' }, nextDue: f.nextDue || null, batch: f.batch || null,
        })}
      >
        {L('Save vaccine', 'টিকা সেভ করুন')}
      </Button>
    </div>
  )
}
