import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { Camera, FileText, FlaskConical, Syringe, ScanLine, Upload, Sparkles, CircleCheck, RotateCcw, Pencil, TriangleAlert } from 'lucide-react'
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

// The demo has no real handwriting reader. Each sample below is transcribed
// from its picture, so what appears always matches the paper on screen.
const SAMPLES = [
  {
    id: 's2016', image: '/images/records/sample-paper-prescription.jpg', label: { en: 'Gastritis, 2016', bn: 'গ্যাস্ট্রিক, ২০১৬' }, docType: 'prescription',
    doctor: 'Dr. Mahbub Alam', place: 'Alam Medical Hall, Mirpur 2', date: '2016-10-12', complaints: 'Upper abdominal burning pain for 2 weeks, sour belching', dx: 'Acute gastritis',
    meds: [{ drug: 'Omeprazole', strength: '20 mg', dose: '1+0+1', timing: 'before-meal', days: 14, ongoing: false }, { drug: 'Domperidone', strength: '10 mg', dose: '1+1+1', timing: 'before-meal', days: 7, ongoing: false }, { drug: 'Antacid suspension', strength: '2 tsp', dose: '1+1+1', timing: 'after-meal', days: 7, ongoing: false }],
    unsure: { en: 'Antacid: the paper does not say for how many days.', bn: 'অ্যান্টাসিড: কত দিন, কাগজে লেখা নেই।' },
  },
  {
    id: 's2017', image: '/images/records/scan-2017-prescription.jpg', label: { en: 'Drug allergy, 2017', bn: 'ওষুধে অ্যালার্জি, ২০১৭' }, docType: 'prescription',
    doctor: 'Dr. Mahbub Alam', place: 'Alam Medical Hall, Mirpur 2', date: '2017-02-02', complaints: 'Itchy red rash on chest and arms for 2 days after Amoxicillin; sore throat', dx: 'Drug allergy (Penicillin), urticaria',
    meds: [{ drug: 'Fexofenadine', strength: '120 mg', dose: '0+0+1', timing: 'at-night', days: 7, ongoing: false }, { drug: 'Azithromycin', strength: '500 mg', dose: '1+0+0', timing: 'empty-stomach', days: 3, ongoing: false }, { drug: 'Paracetamol', strength: '500 mg', dose: '1+1+1', timing: 'as-needed', days: 5, ongoing: false }],
  },
  {
    id: 's2019', image: '/images/records/scan-2019-discharge.jpg', label: { en: 'Hospital discharge, 2019', bn: 'হাসপাতালের ছাড়পত্র, ২০১৯' }, docType: 'discharge',
    doctor: 'Dr. Rezaul Karim', place: 'Shapla Medical College Hospital', date: '2019-06-17', complaints: '', dx: 'Gallstones: laparoscopic cholecystectomy',
    meds: [{ drug: 'Cefuroxime', strength: '500 mg', dose: '1+0+1', timing: 'after-meal', days: 5, ongoing: false }, { drug: 'Paracetamol', strength: '500 mg', dose: '2+2+2', timing: 'after-meal', days: 5, ongoing: false }, { drug: 'Omeprazole', strength: '20 mg', dose: '1+0+1', timing: 'before-meal', days: 14, ongoing: false }],
  },
  {
    id: 's2022', image: '/images/records/scan-2022-prescription.jpg', label: { en: 'Tonsillitis, 2022', bn: 'টনসিল, ২০২২' }, docType: 'prescription',
    doctor: 'Dr. Kamal Hossain', place: 'New Life Pharmacy, Kazipara', date: '2022-07-19', complaints: 'Fever 101°F for 3 days, cough, sore throat', dx: 'Acute tonsillitis',
    meds: [{ drug: 'Co-amoxiclav', strength: '625 mg', dose: '1+1+1', timing: 'after-meal', days: 7, ongoing: false }, { drug: 'Paracetamol', strength: '500 mg', dose: '2+2+2', timing: 'as-needed', days: 5, ongoing: false }, { drug: 'Ambroxol', strength: '2 tsp', dose: '1+1+1', timing: 'after-meal', days: 7, ongoing: false }],
    unsure: { en: 'Ambroxol: the paper does not say for how many days.', bn: 'অ্যামব্রক্সল: কত দিন, কাগজে লেখা নেই।' },
  },
]
const BLANK = { doctor: '', place: '', date: '', complaints: '', dx: '' }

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
            className={cn('rounded-2xl border p-3 text-left transition', mode === m.value ? 'border-transparent text-brand-700 shadow-inset' : 'border-transparent shadow-card')}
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
  const { L, t } = useLang()
  const { db } = useData()
  const { user } = useAuth()
  const { toast } = useToast()
  const save = useSave()
  const fileRef = useRef(null)
  const [image, setImage] = useState(null)
  const [stage, setStage] = useState('pick') // pick | reading | review
  const [data, setData] = useState(null)

  const readSample = (x) => {
    setImage(x.image)
    setStage('reading')
    setTimeout(() => {
      setData({ ...x, sample: true, meds: x.meds.map((m, i) => ({ ...m, key: `s${i}` })) })
      setStage('review')
    }, 1500)
  }
  const onFile = async (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    try {
      const src = await fileToDataUrl(f)
      if (!src) return toast(L('Please choose a picture', 'একটি ছবি বেছে নিন'), { tone: 'error' })
      setImage(src)
      setData({ ...BLANK, docType: 'prescription', meds: [emptyMed()] })
      setStage('review')
    } catch {
      toast(L('Could not open that image', 'ছবিটি খোলা যায়নি'), { tone: 'error' })
    }
  }

  if (stage === 'pick') {
    return (
      <div className="space-y-4">
        <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} />
        <p className="text-[15px] font-semibold text-ink-900">{L('Pick a sample paper', 'একটি নমুনা কাগজ বেছে নিন')}</p>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {SAMPLES.map((x) => (
            <button key={x.id} type="button" onClick={() => readSample(x)} className="rounded-2xl p-2 text-left shadow-card transition-shadow duration-150 active:shadow-inset">
              <img src={x.image} alt="" className="aspect-[3/4] w-full rounded-xl object-cover object-top" loading="lazy" />
              <span className="block px-1 pt-2 pb-1 text-[13.5px] leading-snug font-semibold text-ink-800">{t(x.label)}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-4 border-t border-ink-150 pt-4">
          <p className="min-w-0 flex-1 basis-60 text-[14px]">{L('Your own photo is saved, but the demo cannot read it. You type in the details.', 'নিজের ছবি সেভ হবে, তবে ডেমো তা পড়তে পারে না। তথ্য নিজে লিখবেন।')}</p>
          <Button variant="secondary" icon={Camera} onClick={() => fileRef.current?.click()}>{L('Use my photo', 'নিজের ছবি')}</Button>
        </div>
      </div>
    )
  }

  if (stage === 'reading') {
    return (
      <div className="grid items-center gap-5 sm:grid-cols-[200px_1fr]">
        <div className="relative overflow-hidden rounded-2xl shadow-card">
          <img src={image} alt="" className="max-h-72 w-full object-cover" />
          <div className="absolute inset-x-0 h-12 animate-scan bg-linear-to-b from-transparent via-brand-400/40 to-transparent" />
        </div>
        <div className="flex flex-col items-center gap-3 py-6 text-center sm:items-start sm:text-left">
          <Spinner className="size-7 text-brand-600" />
          <p className="text-[16px] font-bold text-ink-900">{L('Reading your paper…', 'কাগজটি পড়া হচ্ছে…')}</p>
          <p className="text-[13.5px] text-ink-500">{L('Simulated reading of a sample paper', 'নমুনা কাগজের সিমুলেটেড পড়া')}</p>
        </div>
      </div>
    )
  }

  const set = (patch) => setData((d) => ({ ...d, ...patch }))
  const duplicate = db.records.some((r) => r.patientId === user.patient.id && r.date === data.date && r.image && r.image === image)
  const canSave = data.date && (data.dx || data.meds.some((m) => m.drug))
  return (
    <div className="grid gap-5 md:grid-cols-[220px_minmax(0,1fr)]">
      <div className="space-y-2">
        <img src={image} alt="" className="w-full rounded-2xl object-cover shadow-card md:max-h-[420px]" />
        <Button size="sm" variant="ghost" icon={RotateCcw} block onClick={() => { setStage('pick'); setImage(null) }}>{L('Use another photo', 'অন্য ছবি দিন')}</Button>
      </div>
      <div className="min-w-0 space-y-4">
        {duplicate && <InfoNote icon={TriangleAlert} tone="honey">{L('This paper looks already saved. Saving again will make a second copy.', 'এই কাগজটি আগেই সেভ আছে মনে হচ্ছে। আবার সেভ করলে দুইবার থাকবে।')}</InfoNote>}
        <InfoNote icon={data.sample ? Sparkles : Pencil} tone="ink">
          {data.sample ? L('Check each line against the paper, then save.', 'কাগজের সাথে প্রতিটি লাইন মিলিয়ে সেভ করুন।') : L('Type what you can see on the paper. The photo is saved with it.', 'কাগজে যা দেখছেন লিখুন। ছবিটিও সাথে সেভ হবে।')}
          {data.unsure && <b className="mt-1 block font-semibold">{t(data.unsure)}</b>}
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
            type: 'scan', src: 'scan', docType: data.docType, image, date: data.date,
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
      <div className="overflow-hidden inset rounded-2xl">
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
              <span className={cn('w-4 text-[11px] font-bold', flag ? 'text-alert-600' : 'text-transparent')}>{flag || '·'}</span>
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
