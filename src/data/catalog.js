// Reference data used across the app: medicines (with drug classes for safety
// checks), lab tests (with reference ranges), specialties and Dhaka areas.

export const DRUGS = [
  { name: 'Amoxicillin', forms: ['Cap 250 mg', 'Cap 500 mg', 'Syrup 125 mg/5 ml'], cls: ['penicillin', 'antibiotic'] },
  { name: 'Co-amoxiclav', forms: ['Tab 375 mg', 'Tab 625 mg'], cls: ['penicillin', 'antibiotic'] },
  { name: 'Flucloxacillin', forms: ['Cap 250 mg', 'Cap 500 mg'], cls: ['penicillin', 'antibiotic'] },
  { name: 'Phenoxymethylpenicillin', forms: ['Tab 250 mg'], cls: ['penicillin', 'antibiotic'] },
  { name: 'Cefixime', forms: ['Cap 200 mg', 'Cap 400 mg'], cls: ['cephalosporin', 'antibiotic'] },
  { name: 'Cefuroxime', forms: ['Tab 250 mg', 'Tab 500 mg'], cls: ['cephalosporin', 'antibiotic'] },
  { name: 'Azithromycin', forms: ['Tab 500 mg', 'Syrup 200 mg/5 ml'], cls: ['macrolide', 'antibiotic'] },
  { name: 'Clarithromycin', forms: ['Tab 250 mg', 'Tab 500 mg'], cls: ['macrolide', 'antibiotic', 'cyp3a4'] },
  { name: 'Doxycycline', forms: ['Cap 100 mg'], cls: ['tetracycline', 'antibiotic'] },
  { name: 'Ciprofloxacin', forms: ['Tab 250 mg', 'Tab 500 mg'], cls: ['quinolone', 'antibiotic'] },
  { name: 'Levofloxacin', forms: ['Tab 500 mg', 'Tab 750 mg'], cls: ['quinolone', 'antibiotic'] },
  { name: 'Metronidazole', forms: ['Tab 400 mg'], cls: ['antibiotic'] },
  { name: 'Paracetamol', forms: ['Tab 500 mg', 'Tab 665 mg ER', 'Syrup 120 mg/5 ml'], cls: ['analgesic'] },
  { name: 'Ibuprofen', forms: ['Tab 200 mg', 'Tab 400 mg'], cls: ['nsaid'] },
  { name: 'Naproxen', forms: ['Tab 250 mg', 'Tab 500 mg'], cls: ['nsaid'] },
  { name: 'Diclofenac', forms: ['Tab 50 mg', 'Gel 1%'], cls: ['nsaid'] },
  { name: 'Aceclofenac', forms: ['Tab 100 mg'], cls: ['nsaid'] },
  { name: 'Etoricoxib', forms: ['Tab 60 mg', 'Tab 90 mg'], cls: ['nsaid', 'cox2'] },
  { name: 'Ketorolac', forms: ['Tab 10 mg'], cls: ['nsaid'] },
  { name: 'Aspirin', forms: ['Tab 75 mg', 'Tab 300 mg'], cls: ['antiplatelet', 'nsaid'] },
  { name: 'Clopidogrel', forms: ['Tab 75 mg'], cls: ['antiplatelet'] },
  { name: 'Tramadol', forms: ['Cap 50 mg'], cls: ['opioid'] },
  { name: 'Omeprazole', forms: ['Cap 20 mg', 'Cap 40 mg'], cls: ['ppi'] },
  { name: 'Esomeprazole', forms: ['Cap 20 mg', 'Cap 40 mg'], cls: ['ppi'] },
  { name: 'Pantoprazole', forms: ['Tab 20 mg', 'Tab 40 mg'], cls: ['ppi'] },
  { name: 'Famotidine', forms: ['Tab 20 mg', 'Tab 40 mg'], cls: ['h2'] },
  { name: 'Domperidone', forms: ['Tab 10 mg'], cls: ['antiemetic'] },
  { name: 'Ondansetron', forms: ['Tab 4 mg', 'Tab 8 mg'], cls: ['antiemetic'] },
  { name: 'Metformin', forms: ['Tab 500 mg', 'Tab 850 mg', 'Tab 500 mg XR'], cls: ['biguanide', 'antidiabetic'] },
  { name: 'Gliclazide', forms: ['Tab 30 mg MR', 'Tab 60 mg MR', 'Tab 80 mg'], cls: ['sulfonylurea', 'antidiabetic'] },
  { name: 'Glimepiride', forms: ['Tab 1 mg', 'Tab 2 mg'], cls: ['sulfonylurea', 'antidiabetic'] },
  { name: 'Sitagliptin', forms: ['Tab 50 mg', 'Tab 100 mg'], cls: ['dpp4', 'antidiabetic'] },
  { name: 'Linagliptin', forms: ['Tab 5 mg'], cls: ['dpp4', 'antidiabetic'] },
  { name: 'Empagliflozin', forms: ['Tab 10 mg', 'Tab 25 mg'], cls: ['sglt2', 'antidiabetic'] },
  { name: 'Dapagliflozin', forms: ['Tab 10 mg'], cls: ['sglt2', 'antidiabetic'] },
  { name: 'Amlodipine', forms: ['Tab 5 mg', 'Tab 10 mg'], cls: ['ccb', 'antihypertensive'] },
  { name: 'Losartan', forms: ['Tab 25 mg', 'Tab 50 mg', 'Tab 100 mg'], cls: ['arb', 'antihypertensive'] },
  { name: 'Telmisartan', forms: ['Tab 40 mg', 'Tab 80 mg'], cls: ['arb', 'antihypertensive'] },
  { name: 'Olmesartan', forms: ['Tab 20 mg', 'Tab 40 mg'], cls: ['arb', 'antihypertensive'] },
  { name: 'Ramipril', forms: ['Cap 2.5 mg', 'Cap 5 mg'], cls: ['acei', 'antihypertensive'] },
  { name: 'Bisoprolol', forms: ['Tab 2.5 mg', 'Tab 5 mg'], cls: ['beta-blocker', 'antihypertensive'] },
  { name: 'Metoprolol', forms: ['Tab 25 mg', 'Tab 50 mg'], cls: ['beta-blocker', 'antihypertensive'] },
  { name: 'Hydrochlorothiazide', forms: ['Tab 12.5 mg', 'Tab 25 mg'], cls: ['diuretic', 'antihypertensive'] },
  { name: 'Furosemide', forms: ['Tab 40 mg'], cls: ['diuretic'] },
  { name: 'Spironolactone', forms: ['Tab 25 mg'], cls: ['k-sparing', 'diuretic'] },
  { name: 'Atorvastatin', forms: ['Tab 10 mg', 'Tab 20 mg', 'Tab 40 mg'], cls: ['statin'] },
  { name: 'Rosuvastatin', forms: ['Tab 5 mg', 'Tab 10 mg', 'Tab 20 mg'], cls: ['statin'] },
  { name: 'Montelukast', forms: ['Tab 10 mg'], cls: ['antiasthma'] },
  { name: 'Fexofenadine', forms: ['Tab 120 mg', 'Tab 180 mg'], cls: ['antihistamine'] },
  { name: 'Cetirizine', forms: ['Tab 10 mg', 'Syrup 5 mg/5 ml'], cls: ['antihistamine'] },
  { name: 'Chlorpheniramine', forms: ['Tab 4 mg'], cls: ['antihistamine'] },
  { name: 'Salbutamol', forms: ['Inhaler 100 mcg'], cls: ['bronchodilator'] },
  { name: 'Prednisolone', forms: ['Tab 5 mg', 'Tab 20 mg'], cls: ['steroid'] },
  { name: 'Pseudoephedrine', forms: ['Tab 60 mg'], cls: ['decongestant'] },
  { name: 'Levothyroxine', forms: ['Tab 25 mcg', 'Tab 50 mcg', 'Tab 100 mcg'], cls: ['thyroid'] },
  { name: 'Cholecalciferol', forms: ['Cap 20,000 IU', 'Cap 40,000 IU'], cls: ['vitamin'] },
  { name: 'Calcium + Vitamin D3', forms: ['Tab 500 mg + 200 IU'], cls: ['supplement'] },
  { name: 'Folic acid', forms: ['Tab 5 mg'], cls: ['supplement'] },
  { name: 'Ferrous sulphate', forms: ['Tab 200 mg'], cls: ['supplement'] },
  { name: 'ORS', forms: ['Sachet'], cls: ['fluid'] },
  { name: 'Zinc', forms: ['Tab 20 mg', 'Syrup 10 mg/5 ml'], cls: ['supplement'] },
  { name: 'Tamsulosin', forms: ['Cap 0.4 mg'], cls: ['alpha-blocker'] },
  { name: 'Ambroxol', forms: ['Syrup 15 mg/5 ml'], cls: ['mucolytic'] },
  { name: 'Dextromethorphan', forms: ['Syrup 10 mg/5 ml'], cls: ['antitussive'] },
  { name: 'Insulin glargine', forms: ['Inj 100 U/ml'], cls: ['insulin', 'antidiabetic'] },
  { name: 'Warfarin', forms: ['Tab 1 mg', 'Tab 5 mg'], cls: ['anticoagulant'] },
  { name: 'Calamine lotion', forms: ['Lotion'], cls: ['topical'] },
  { name: 'Fluticasone nasal spray', forms: ['Spray 50 mcg'], cls: ['steroid-nasal'] },
]

// Common Bangladeshi brand names patients actually type, mapped to the generic.
export const BRAND_ALIASES = {
  napa: 'Paracetamol', ace: 'Paracetamol', 'napa extend': 'Paracetamol', renova: 'Paracetamol',
  seclo: 'Omeprazole', losectil: 'Omeprazole', sergel: 'Esomeprazole', maxpro: 'Esomeprazole', pantonix: 'Pantoprazole',
  fexo: 'Fexofenadine', alatrol: 'Cetirizine', monas: 'Montelukast',
  zimax: 'Azithromycin', azithrocin: 'Azithromycin', moxacil: 'Amoxicillin', fimoxyl: 'Amoxicillin', 'tufnil': 'Amoxicillin',
  moxaclav: 'Co-amoxiclav', fluclox: 'Flucloxacillin', cef3: 'Cefixime', ceftid: 'Cefixime', kilbac: 'Cefuroxime',
  ciprocin: 'Ciprofloxacin', brufen: 'Ibuprofen', flexi: 'Aceclofenac', clofenac: 'Diclofenac', tory: 'Etoricoxib', naprosyn: 'Naproxen',
  amdocal: 'Amlodipine', camlodin: 'Amlodipine', osartil: 'Losartan', angilock: 'Losartan', 'anzitor': 'Atorvastatin', rosuva: 'Rosuvastatin',
  comet: 'Metformin', secrin: 'Glimepiride', 'thyrox': 'Levothyroxine', 'd-rise': 'Cholecalciferol', ostocal: 'Calcium + Vitamin D3',
  ecosprin: 'Aspirin', 'histacin': 'Chlorpheniramine', 'sinarest': 'Pseudoephedrine',
}

export const TIMINGS = {
  'after-breakfast': { en: 'after breakfast', bn: 'নাশতার পর', at: '08:00' },
  'after-lunch': { en: 'after lunch', bn: 'দুপুরের খাবারের পর', at: '14:00' },
  'after-dinner': { en: 'after dinner', bn: 'রাতের খাবারের পর', at: '21:00' },
  'at-night': { en: 'at night', bn: 'রাতে', at: '22:00' },
  'after-meal': { en: 'after meal', bn: 'খাবারের পর', at: '08:30' },
  'before-meal': { en: 'before meal', bn: 'খাবারের আগে', at: '07:30' },
  'empty-stomach': { en: 'on an empty stomach', bn: 'খালি পেটে', at: '07:00' },
  'as-needed': { en: 'if needed', bn: 'প্রয়োজনে', at: null },
  weekly: { en: 'once a week', bn: 'সপ্তাহে একবার', at: '09:00' },
  apply: { en: 'apply on the area', bn: 'আক্রান্ত জায়গায় লাগাবেন', at: null },
}

export const DOSE_PATTERNS = ['1+0+0', '0+0+1', '1+0+1', '1+1+1', '0+1+0', '1+1+1+1', '2+2+2', '½+0+½']

// Reference ranges are for adults. `hi`/`lo` drive the H/L flags.
export const LAB_TESTS = {
  cbc: {
    name: { en: 'Complete blood count (CBC)', bn: 'কমপ্লিট ব্লাড কাউন্ট (সিবিসি)' }, short: 'CBC', price: 400,
    params: [
      { key: 'hb', name: 'Haemoglobin', unit: 'g/dL', ref: '13.0 – 17.0', lo: 13, hi: 17 },
      { key: 'wbc', name: 'Total WBC count', unit: '×10⁹/L', ref: '4.0 – 11.0', lo: 4, hi: 11 },
      { key: 'plt', name: 'Platelet count', unit: '×10⁹/L', ref: '150 – 400', lo: 150, hi: 400 },
      { key: 'hct', name: 'Haematocrit (PCV)', unit: '%', ref: '40 – 50', lo: 40, hi: 50 },
      { key: 'neut', name: 'Neutrophils', unit: '%', ref: '40 – 75', lo: 40, hi: 75 },
      { key: 'lymph', name: 'Lymphocytes', unit: '%', ref: '20 – 45', lo: 20, hi: 45 },
      { key: 'eos', name: 'Eosinophils', unit: '%', ref: '1 – 6', lo: 1, hi: 6 },
      { key: 'esr', name: 'ESR', unit: 'mm/1st hr', ref: '0 – 15', hi: 15 },
    ],
  },
  lipid: {
    name: { en: 'Lipid profile', bn: 'লিপিড প্রোফাইল' }, short: 'Lipid', price: 1400,
    params: [
      { key: 'tc', name: 'Total cholesterol', unit: 'mg/dL', ref: '< 200', hi: 199 },
      { key: 'ldl', name: 'LDL cholesterol', unit: 'mg/dL', ref: '< 100', hi: 99 },
      { key: 'hdl', name: 'HDL cholesterol', unit: 'mg/dL', ref: '> 40', lo: 40 },
      { key: 'tg', name: 'Triglycerides', unit: 'mg/dL', ref: '< 150', hi: 149 },
    ],
  },
  hba1c: {
    name: { en: 'HbA1c', bn: 'এইচবিএওয়ানসি (HbA1c)' }, short: 'HbA1c', price: 1200,
    params: [{ key: 'hba1c', name: 'Glycated haemoglobin (HbA1c)', unit: '%', ref: '4.0 – 5.6', lo: 4, hi: 5.6, note: '5.7–6.4% prediabetes · 6.5% or more diabetes' }],
  },
  fbs: {
    name: { en: 'Fasting blood sugar', bn: 'খালি পেটে রক্তের শর্করা' }, short: 'FBS', price: 150,
    params: [{ key: 'fbs', name: 'Glucose (fasting)', unit: 'mmol/L', ref: '3.9 – 5.5', lo: 3.9, hi: 5.5 }],
  },
  rbs: {
    name: { en: 'Random blood sugar', bn: 'র‍্যান্ডম ব্লাড সুগার' }, short: 'RBS', price: 150,
    params: [{ key: 'rbs', name: 'Glucose (random)', unit: 'mmol/L', ref: '< 7.8', hi: 7.7 }],
  },
  creatinine: {
    name: { en: 'Serum creatinine', bn: 'সিরাম ক্রিয়েটিনিন' }, short: 'Creatinine', price: 350,
    params: [
      { key: 'creatinine', name: 'Creatinine', unit: 'mg/dL', ref: '0.7 – 1.3', lo: 0.7, hi: 1.3 },
      { key: 'egfr', name: 'eGFR (CKD-EPI)', unit: 'mL/min/1.73m²', ref: '≥ 60', lo: 60 },
    ],
  },
  electrolytes: {
    name: { en: 'Serum electrolytes', bn: 'সিরাম ইলেক্ট্রোলাইট' }, short: 'Electrolytes', price: 900,
    params: [
      { key: 'na', name: 'Sodium (Na⁺)', unit: 'mmol/L', ref: '135 – 145', lo: 135, hi: 145 },
      { key: 'k', name: 'Potassium (K⁺)', unit: 'mmol/L', ref: '3.5 – 5.1', lo: 3.5, hi: 5.1 },
      { key: 'cl', name: 'Chloride (Cl⁻)', unit: 'mmol/L', ref: '98 – 107', lo: 98, hi: 107 },
    ],
  },
  lft: {
    name: { en: 'Liver function (SGPT, bilirubin)', bn: 'লিভার ফাংশন টেস্ট' }, short: 'LFT', price: 700,
    params: [
      { key: 'alt', name: 'ALT (SGPT)', unit: 'U/L', ref: '7 – 40', lo: 7, hi: 40 },
      { key: 'bil', name: 'Total bilirubin', unit: 'mg/dL', ref: '0.2 – 1.2', lo: 0.2, hi: 1.2 },
      { key: 'alp', name: 'Alkaline phosphatase', unit: 'U/L', ref: '40 – 130', lo: 40, hi: 130 },
    ],
  },
  tsh: {
    name: { en: 'Thyroid (TSH)', bn: 'থাইরয়েড (টিএসএইচ)' }, short: 'TSH', price: 900,
    params: [{ key: 'tsh', name: 'TSH', unit: 'mIU/L', ref: '0.4 – 4.0', lo: 0.4, hi: 4 }],
  },
  vitd: {
    name: { en: 'Vitamin D (25-OH)', bn: 'ভিটামিন ডি' }, short: 'Vitamin D', price: 3500,
    params: [{ key: 'vitd', name: '25-hydroxy vitamin D', unit: 'ng/mL', ref: '30 – 100', lo: 30, hi: 100 }],
  },
  urine: {
    name: { en: 'Urine routine examination', bn: 'প্রস্রাব পরীক্ষা (R/E)' }, short: 'Urine R/E', price: 250,
    params: [
      { key: 'u_alb', name: 'Albumin', qual: true, normal: 'Nil' },
      { key: 'u_sugar', name: 'Sugar', qual: true, normal: 'Nil' },
      { key: 'u_pus', name: 'Pus cells', unit: '/HPF', ref: '0 – 5', hi: 5 },
      { key: 'u_rbc', name: 'RBC', qual: true, normal: 'Nil' },
    ],
  },
  ns1: {
    name: { en: 'Dengue NS1 antigen', bn: 'ডেঙ্গু এনএস১ অ্যান্টিজেন' }, short: 'Dengue NS1', price: 300,
    params: [{ key: 'ns1', name: 'Dengue NS1 Ag (ICT)', qual: true, normal: 'Negative' }],
  },
  covid: {
    name: { en: 'COVID-19 RT-PCR', bn: 'কোভিড-১৯ আরটি-পিসিআর' }, short: 'COVID-19', price: 1500,
    params: [{ key: 'covid', name: 'SARS-CoV-2 RNA', qual: true, normal: 'Not detected' }],
  },
  hbsag: {
    name: { en: 'HBsAg (hepatitis B)', bn: 'এইচবিএসএজি (হেপাটাইটিস বি)' }, short: 'HBsAg', price: 500,
    params: [{ key: 'hbsag', name: 'HBsAg (ICT)', qual: true, normal: 'Negative' }],
  },
  ecg: { name: { en: 'ECG (12-lead)', bn: 'ইসিজি' }, short: 'ECG', price: 500, imaging: true },
  xray: { name: { en: 'X-ray chest (P/A view)', bn: 'বুকের এক্স-রে' }, short: 'X-ray chest', price: 600, imaging: true },
  usg: { name: { en: 'USG whole abdomen', bn: 'পেটের আল্ট্রাসনোগ্রাম' }, short: 'USG abdomen', price: 2000, imaging: true },
  echo: { name: { en: 'Echocardiogram', bn: 'ইকোকার্ডিওগ্রাম' }, short: 'Echo', price: 2500, imaging: true },
}

export function flagFor(param, value) {
  if (value === undefined || value === null || value === '') return ''
  if (param.qual) return String(value).toLowerCase() === String(param.normal).toLowerCase() ? '' : 'A'
  const v = Number(value)
  if (Number.isNaN(v)) return ''
  if (param.hi !== undefined && v > param.hi) return 'H'
  if (param.lo !== undefined && v < param.lo) return 'L'
  return ''
}

// Sample values a lab can fill in with one tap during the demo.
export const SAMPLE_RESULTS = {
  cbc: { hb: 14.1, wbc: 7.2, plt: 248, hct: 43, neut: 62, lymph: 30, eos: 4, esr: 12 },
  lipid: { tc: 214, ldl: 129, hdl: 41, tg: 176 },
  hba1c: { hba1c: 6.3 },
  fbs: { fbs: 6.2 },
  rbs: { rbs: 7.4 },
  creatinine: { creatinine: 1.02, egfr: 84 },
  electrolytes: { na: 139, k: 4.4, cl: 102 },
  lft: { alt: 32, bil: 0.8, alp: 88 },
  tsh: { tsh: 2.6 },
  vitd: { vitd: 34 },
  urine: { u_alb: 'Nil', u_sugar: 'Nil', u_pus: 2, u_rbc: 'Nil' },
  ns1: { ns1: 'Negative' },
  covid: { covid: 'Not detected' },
  hbsag: { hbsag: 'Negative' },
}

export const SPECIALTIES = {
  medicine: { en: 'Medicine', bn: 'মেডিসিন' },
  cardiology: { en: 'Cardiology', bn: 'কার্ডিওলজি' },
  paediatrics: { en: 'Paediatrics', bn: 'শিশু রোগ' },
  gynae: { en: 'Gynae & Obstetrics', bn: 'গাইনি ও প্রসূতি' },
  orthopaedics: { en: 'Orthopaedics', bn: 'অর্থোপেডিকস' },
  gastro: { en: 'Gastroenterology', bn: 'গ্যাস্ট্রোএন্টারোলজি' },
  endocrinology: { en: 'Diabetes & Hormone', bn: 'ডায়াবেটিস ও হরমোন' },
  ophthalmology: { en: 'Eye', bn: 'চক্ষু' },
  surgery: { en: 'Surgery', bn: 'সার্জারি' },
  pathology: { en: 'Pathology', bn: 'প্যাথলজি' },
  gp: { en: 'General Practice', bn: 'জেনারেল প্র্যাকটিস' },
  emergency: { en: 'Emergency', bn: 'জরুরি বিভাগ' },
}

export const AREAS = [
  { id: 'mirpur', en: 'Mirpur', bn: 'মিরপুর' },
  { id: 'pallabi', en: 'Pallabi', bn: 'পল্লবী' },
  { id: 'agargaon', en: 'Agargaon', bn: 'আগারগাঁও' },
  { id: 'mohammadpur', en: 'Mohammadpur', bn: 'মোহাম্মদপুর' },
  { id: 'dhanmondi', en: 'Dhanmondi', bn: 'ধানমন্ডি' },
  { id: 'farmgate', en: 'Farmgate', bn: 'ফার্মগেট' },
  { id: 'gulshan', en: 'Gulshan', bn: 'গুলশান' },
  { id: 'uttara', en: 'Uttara', bn: 'উত্তরা' },
]

export const INTERESTS = [
  { id: 'heart', en: 'Heart & BP', bn: 'হার্ট ও রক্তচাপ' },
  { id: 'diabetes', en: 'Diabetes', bn: 'ডায়াবেটিস' },
  { id: 'women', en: "Women's health", bn: 'নারী স্বাস্থ্য' },
  { id: 'child', en: 'Child health', bn: 'শিশু স্বাস্থ্য' },
  { id: 'eye', en: 'Eye care', bn: 'চোখের যত্ন' },
  { id: 'tests', en: 'Lab tests', bn: 'ল্যাব টেস্ট' },
  { id: 'general', en: 'General health', bn: 'সাধারণ স্বাস্থ্য' },
]

// Default demo location: Mirpur 10 roundabout, Dhaka.
export const HOME_LOCATION = { lat: 23.8069, lng: 90.3687, label: { en: 'Mirpur 10, Dhaka', bn: 'মিরপুর ১০, ঢাকা' } }

// One-click starting points for common visits. The doctor edits and signs;
// every template still goes through the allergy and interaction checks.
const tm = (drug, strength, dose, timing, days) => ({ drug, strength, dose, timing, days, ongoing: false })
export const RX_TEMPLATES = [
  { id: 'fever', name: { en: 'Viral fever', bn: 'ভাইরাল জ্বর' }, dx: 'Viral fever', meds: [tm('Paracetamol', '500 mg', '1+1+1', 'after-meal', 5)], advice: 'Rest and plenty of fluids\nCome back if fever lasts more than 3 days' },
  { id: 'cold', name: { en: 'Cold and cough', bn: 'সর্দি-কাশি' }, dx: 'Common cold', meds: [tm('Fexofenadine', '120 mg', '0+0+1', 'at-night', 7), tm('Paracetamol', '500 mg', '1+1+1', 'as-needed', 5)], advice: 'Warm saline gargle 3 times a day' },
  { id: 'throat', name: { en: 'Throat infection', bn: 'গলার সংক্রমণ' }, dx: 'Acute bacterial tonsillitis', meds: [tm('Amoxicillin', '500 mg', '1+1+1', 'after-meal', 7), tm('Paracetamol', '500 mg', '1+1+1', 'as-needed', 3)], advice: 'Finish the full course\nWarm saline gargle' },
  { id: 'gastritis', name: { en: 'Gastritis', bn: 'গ্যাস্ট্রিক' }, dx: 'Acute gastritis', meds: [tm('Omeprazole', '20 mg', '1+0+1', 'before-meal', 14), tm('Domperidone', '10 mg', '1+1+1', 'before-meal', 7)], advice: 'Avoid oily and spicy food\nSmall, frequent meals' },
  { id: 'diarrhoea', name: { en: 'Diarrhoea', bn: 'ডায়রিয়া' }, dx: 'Acute watery diarrhoea', meds: [tm('ORS', '1 sachet', '1+1+1', 'after-meal', 3), tm('Zinc', '20 mg', '1+0+0', 'after-meal', 10)], advice: 'Drink ORS after every loose motion' },
  { id: 'bp', name: { en: 'High pressure', bn: 'উচ্চ রক্তচাপ' }, dx: 'High blood pressure', meds: [{ ...tm('Amlodipine', '5 mg', '1+0+0', 'after-breakfast', 30), ongoing: true }], advice: 'Less salt\nWalk 30 minutes a day' },
]
