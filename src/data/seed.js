// Demo data. Every person and institution here is fictional. Medical history
// uses fixed dates (it is history); feed, queue and notifications are placed
// relative to the moment the demo is seeded so the app always looks "live".

import { HOUR, MIN, addDays, isoDate } from '../lib/utils.js'

export const DB_VERSION = 6

export const DEMO_ACCOUNTS = {
  patient: { id: 'VR-2049-1187', password: 'patient123', name: 'Rahim Uddin' },
  doctor: { id: 'DR-10234', password: 'doctor123', name: 'Dr. Nusrat Jahan' },
  facility: { id: 'HS-30152', password: 'hospital123', name: 'Kashful Diagnostics' },
  assistant: { id: 'AS-10234', password: 'assistant123', name: 'Sumon Ali' },
  admin: { id: 'AD-10001', password: 'admin123', name: 'Viora Admin' },
}

const T = (en, bn) => ({ en, bn })
const m = (drug, strength, dose, timing, days, extra = {}) => ({ drug, strength, dose, timing, days, ...extra })

// ---------------------------------------------------------------------------
// Facilities
// ---------------------------------------------------------------------------
const FACILITIES = [
  {
    id: 'HS-30011', type: 'hospital', short: 'NG', color: '#0c7182',
    name: T('Nodi General Hospital', 'নদী জেনারেল হাসপাতাল'),
    area: 'mirpur', lat: 23.7985, lng: 90.362,
    address: T('Section 2, Mirpur Road, Mirpur 2, Dhaka 1216', 'সেকশন ২, মিরপুর রোড, মিরপুর ২, ঢাকা ১২১৬'),
    phone: '09678-300110', open24: true, emergency: true, beds: 250, established: 2004,
    cover: '/images/photos/hospital-exterior.jpg',
    tagline: T('24-hour emergency · 250 beds · Mirpur', '২৪ ঘণ্টা জরুরি বিভাগ · ২৫০ শয্যা · মিরপুর'),
    about: T(
      'A 250-bed general hospital serving Mirpur since 2004, with a 24-hour emergency, ICU, medicine, paediatrics and surgery departments and an in-house lab.',
      '২০০৪ সাল থেকে মিরপুরে সেবা দিচ্ছে ২৫০ শয্যার এই জেনারেল হাসপাতাল। আছে ২৪ ঘণ্টা জরুরি বিভাগ, আইসিইউ, মেডিসিন, শিশু ও সার্জারি বিভাগ এবং নিজস্ব ল্যাব।',
    ),
    services: [T('24-hour emergency', '২৪ ঘণ্টা জরুরি'), T('ICU', 'আইসিইউ'), T('Medicine', 'মেডিসিন'), T('Paediatrics', 'শিশু রোগ'), T('Surgery', 'সার্জারি'), T('Pathology lab', 'প্যাথলজি ল্যাব'), T('Pharmacy', 'ফার্মেসি'), T('Ambulance', 'অ্যাম্বুলেন্স')],
    offerPct: { lipid: 20 },
    tests: { cbc: 450, lipid: 1500, hba1c: 1300, fbs: 160, rbs: 160, creatinine: 400, electrolytes: 1000, lft: 800, tsh: 1000, urine: 300, ns1: 350, covid: 1500, ecg: 600, xray: 700, usg: 2200, echo: 2800 },
    rating: { avg: 4.3, count: 2675 }, followers: 41200,
  },
  {
    id: 'HS-30152', type: 'diagnostic', short: 'KD', color: '#b96f13',
    name: T('Kashful Diagnostics', 'কাশফুল ডায়াগনস্টিকস'),
    area: 'mirpur', lat: 23.8118, lng: 90.3698,
    address: T('Plot 7, Begum Rokeya Sarani, Mirpur 10, Dhaka 1216', 'প্লট ৭, বেগম রোকেয়া সরণি, মিরপুর ১০, ঢাকা ১২১৬'),
    phone: '09678-301520', hours: { open: '07:00', close: '22:00' }, established: 2009,
    cover: '/images/photos/lab-tech.jpg',
    tagline: T('Lab & imaging · Reports on Viora the same day', 'ল্যাব ও ইমেজিং · একই দিনে রিপোর্ট ভায়োরায়'),
    about: T(
      'Pathology, imaging and ECG under one roof in Mirpur 10. Every report is checked by a consultant pathologist and delivered to the patient’s Viora record.',
      'মিরপুর ১০-এ এক ছাদের নিচে প্যাথলজি, ইমেজিং ও ইসিজি। প্রতিটি রিপোর্ট কনসালট্যান্ট প্যাথলজিস্ট যাচাই করেন এবং রোগীর ভায়োরা রেকর্ডে পাঠানো হয়।',
    ),
    services: [T('Pathology', 'প্যাথলজি'), T('Home sample collection', 'বাসা থেকে নমুনা সংগ্রহ'), T('ECG', 'ইসিজি'), T('Ultrasound', 'আল্ট্রাসনোগ্রাম'), T('Digital X-ray', 'ডিজিটাল এক্স-রে'), T('Echocardiogram', 'ইকোকার্ডিওগ্রাম')],
    tests: { cbc: 400, lipid: 1400, hba1c: 1200, fbs: 150, rbs: 150, creatinine: 350, electrolytes: 900, lft: 700, tsh: 900, vitd: 3500, urine: 250, ns1: 300, hbsag: 500, ecg: 500, xray: 600, usg: 2000, echo: 2500 },
    rating: { avg: 4.6, count: 1840 }, followers: 18650,
  },
  {
    id: 'HS-30087', type: 'clinic', short: 'SH', color: '#c0322f',
    name: T('Shapla Heart Clinic', 'শাপলা হার্ট ক্লিনিক'),
    area: 'mirpur', lat: 23.783, lng: 90.372,
    address: T('House 22, Kazipara, Begum Rokeya Sarani, Dhaka 1216', 'বাড়ি ২২, কাজীপাড়া, বেগম রোকেয়া সরণি, ঢাকা ১২১৬'),
    phone: '09678-300870', hours: { open: '09:00', close: '21:00', closedDay: 5 }, established: 2016,
    cover: '/images/photos/bp-check.jpg',
    tagline: T('Cardiology clinic · ECG, Echo, ETT', 'হৃদরোগ ক্লিনিক · ইসিজি, ইকো, ইটিটি'),
    about: T('A cardiology clinic run by consultants from Shapla Medical College Hospital.', 'শাপলা মেডিকেল কলেজ হাসপাতালের কনসালট্যান্টদের হৃদরোগ ক্লিনিক।'),
    services: [T('Cardiology', 'হৃদরোগ'), T('ECG', 'ইসিজি'), T('Echocardiogram', 'ইকোকার্ডিওগ্রাম'), T('Exercise tolerance test', 'ইটিটি')],
    tests: { ecg: 600, echo: 3000, lipid: 1500 },
    rating: { avg: 4.7, count: 980 }, followers: 9800,
  },
  {
    id: 'HS-30002', type: 'hospital', short: 'SM', color: '#1f469a',
    name: T('Shapla Medical College Hospital', 'শাপলা মেডিকেল কলেজ হাসপাতাল'),
    area: 'agargaon', lat: 23.7765, lng: 90.376,
    address: T('Sher-e-Bangla Nagar, Agargaon, Dhaka 1207', 'শেরেবাংলা নগর, আগারগাঁও, ঢাকা ১২০৭'),
    phone: '09678-300020', open24: true, emergency: true, beds: 1200, established: 1978,
    cover: '/images/photos/ward-1.jpg',
    tagline: T('Teaching hospital · 1,200 beds', 'মেডিকেল কলেজ হাসপাতাল · ১,২০০ শয্যা'),
    about: T('A 1,200-bed teaching hospital with every major speciality, a 24-hour emergency and a trauma centre.', 'সব প্রধান বিভাগ, ২৪ ঘণ্টা জরুরি বিভাগ ও ট্রমা সেন্টারসহ ১,২০০ শয্যার মেডিকেল কলেজ হাসপাতাল।'),
    services: [T('24-hour emergency', '২৪ ঘণ্টা জরুরি'), T('Cardiology', 'হৃদরোগ'), T('Surgery', 'সার্জারি'), T('Radiology', 'রেডিওলজি'), T('ICU & CCU', 'আইসিইউ ও সিসিইউ'), T('Vaccination centre', 'টিকা কেন্দ্র')],
    tests: { cbc: 250, lipid: 900, hba1c: 800, rbs: 100, creatinine: 250, electrolytes: 600, lft: 500, hbsag: 300, ecg: 300, xray: 400, usg: 1200, echo: 1800 },
    rating: { avg: 4.2, count: 5210 }, followers: 66400,
  },
  {
    id: 'HS-30230', type: 'hospital', short: 'MS', color: '#2456bf',
    name: T('Meghna Specialized Hospital', 'মেঘনা স্পেশালাইজড হাসপাতাল'),
    area: 'dhanmondi', lat: 23.7461, lng: 90.3742,
    address: T('Road 27 (old), Satmasjid Road, Dhanmondi, Dhaka 1209', 'রোড ২৭ (পুরাতন), সাতমসজিদ রোড, ধানমন্ডি, ঢাকা ১২০৯'),
    phone: '09678-302300', open24: true, emergency: true, beds: 300, established: 2011,
    cover: '/images/photos/ward-2.jpg',
    tagline: T('Orthopaedics, neuro & cardiac care', 'অর্থোপেডিক, নিউরো ও হৃদরোগ চিকিৎসা'),
    about: T('A 300-bed specialised hospital known for joint replacement, spine surgery and cardiac care.', 'জয়েন্ট রিপ্লেসমেন্ট, মেরুদণ্ডের সার্জারি ও হৃদরোগ চিকিৎসার জন্য পরিচিত ৩০০ শয্যার হাসপাতাল।'),
    services: [T('Orthopaedics', 'অর্থোপেডিকস'), T('Physiotherapy', 'ফিজিওথেরাপি'), T('Cardiac care', 'হৃদরোগ'), T('24-hour emergency', '২৪ ঘণ্টা জরুরি')],
    tests: { cbc: 500, lipid: 1600, hba1c: 1400, creatinine: 450, ns1: 350, ecg: 650, xray: 800, usg: 2500, echo: 3000 },
    rating: { avg: 4.5, count: 1430 }, followers: 22100,
  },
  {
    id: 'HS-30311', type: 'hospital', short: 'LH', color: '#d54b23',
    name: T('Lotus Women & Child Hospital', 'লোটাস নারী ও শিশু হাসপাতাল'),
    area: 'gulshan', lat: 23.7925, lng: 90.414,
    address: T('Road 41, Gulshan 2, Dhaka 1212', 'রোড ৪১, গুলশান ২, ঢাকা ১২১২'),
    phone: '09678-303110', open24: true, emergency: true, beds: 150, established: 2014,
    cover: '/images/photos/child-vaccine.jpg',
    tagline: T('Maternity, newborn & child care', 'প্রসূতি, নবজাতক ও শিশু চিকিৎসা'),
    about: T('A women’s and children’s hospital with a 24-hour labour ward, NICU and vaccination clinic.', '২৪ ঘণ্টা লেবার ওয়ার্ড, এনআইসিইউ ও টিকা ক্লিনিকসহ নারী ও শিশু হাসপাতাল।'),
    services: [T('Antenatal care', 'গর্ভকালীন সেবা'), T('Labour ward', 'লেবার ওয়ার্ড'), T('NICU', 'এনআইসিইউ'), T('Vaccination', 'টিকা')],
    tests: { cbc: 500, urine: 300, rbs: 180, tsh: 1100, usg: 2500 },
    rating: { avg: 4.7, count: 1120 }, followers: 30500,
  },
  {
    id: 'HS-30405', type: 'hospital', short: 'CM', color: '#0e6d4c',
    name: T('Crescent Medical Centre', 'ক্রিসেন্ট মেডিকেল সেন্টার'),
    area: 'uttara', lat: 23.8728, lng: 90.3984,
    address: T('Sector 7, Sonargaon Janapath, Uttara, Dhaka 1230', 'সেক্টর ৭, সোনারগাঁও জনপথ, উত্তরা, ঢাকা ১২৩০'),
    phone: '09678-304050', open24: true, emergency: true, beds: 200, established: 2012,
    cover: '/images/photos/dhaka-skyline.jpg',
    tagline: T('Diabetes & hormone clinic · Uttara', 'ডায়াবেটিস ও হরমোন ক্লিনিক · উত্তরা'),
    about: T('A 200-bed hospital in Uttara with a dedicated diabetes, hormone and gastro-liver centre.', 'উত্তরায় ২০০ শয্যার হাসপাতাল, যেখানে আছে ডায়াবেটিস, হরমোন ও গ্যাস্ট্রো-লিভার সেন্টার।'),
    services: [T('Diabetes & hormone', 'ডায়াবেটিস ও হরমোন'), T('Gastro-liver', 'গ্যাস্ট্রো-লিভার'), T('Endoscopy', 'এন্ডোস্কোপি'), T('24-hour emergency', '২৪ ঘণ্টা জরুরি')],
    offerPct: { hba1c: 25 },
    tests: { cbc: 480, lipid: 1550, hba1c: 1350, fbs: 170, creatinine: 420, lft: 850, tsh: 1100, urine: 300, usg: 2300 },
    rating: { avg: 4.4, count: 860 }, followers: 15200,
  },
  {
    id: 'HS-30176', type: 'clinic', short: 'NE', color: '#6747c9',
    name: T('Nayantara Eye Hospital', 'নয়নতারা চক্ষু হাসপাতাল'),
    area: 'farmgate', lat: 23.7577, lng: 90.3898,
    address: T('Green Road, Farmgate, Dhaka 1215', 'গ্রিন রোড, ফার্মগেট, ঢাকা ১২১৫'),
    phone: '09678-301760', hours: { open: '09:00', close: '20:00', closedDay: 5 }, established: 2007,
    cover: '/images/photos/eye-exam.jpg',
    tagline: T('Eye care · Cataract & retina', 'চক্ষু চিকিৎসা · ছানি ও রেটিনা'),
    about: T('An eye hospital for cataract surgery, glaucoma, retina and diabetic eye screening.', 'ছানি অপারেশন, গ্লুকোমা, রেটিনা ও ডায়াবেটিক চোখ পরীক্ষার চক্ষু হাসপাতাল।'),
    services: [T('Cataract surgery', 'ছানি অপারেশন'), T('Retina clinic', 'রেটিনা ক্লিনিক'), T('Glasses', 'চশমা'), T('Diabetic eye screening', 'ডায়াবেটিক চোখ পরীক্ষা')],
    tests: {},
    rating: { avg: 4.8, count: 690 }, followers: 12300,
  },
  {
    id: 'HS-30198', type: 'diagnostic', short: 'BD', color: '#935414',
    name: T('Bokul Diagnostic Centre', 'বকুল ডায়াগনস্টিক সেন্টার'),
    area: 'mohammadpur', lat: 23.761, lng: 90.3588,
    address: T('Asad Avenue, Mohammadpur, Dhaka 1207', 'আসাদ অ্যাভিনিউ, মোহাম্মদপুর, ঢাকা ১২০৭'),
    phone: '09678-301980', hours: { open: '07:30', close: '22:30' }, established: 2013,
    cover: '/images/photos/lab-tubes.jpg',
    tagline: T('Pathology & imaging · Mohammadpur', 'প্যাথলজি ও ইমেজিং · মোহাম্মদপুর'),
    about: T('A diagnostic centre with pathology, ultrasound, X-ray and ECG, open late every day.', 'প্যাথলজি, আল্ট্রাসনোগ্রাম, এক্স-রে ও ইসিজিসহ ডায়াগনস্টিক সেন্টার, প্রতিদিন রাত পর্যন্ত খোলা।'),
    services: [T('Pathology', 'প্যাথলজি'), T('Ultrasound', 'আল্ট্রাসনোগ্রাম'), T('X-ray', 'এক্স-রে'), T('ECG', 'ইসিজি')],
    offerPct: { cbc: 10, tsh: 15 },
    tests: { cbc: 380, lipid: 1300, hba1c: 1100, fbs: 140, rbs: 140, creatinine: 330, electrolytes: 850, lft: 650, tsh: 850, urine: 230, ns1: 280, ecg: 450, xray: 550, usg: 1800 },
    rating: { avg: 4.3, count: 710 }, followers: 8400,
  },
  {
    id: 'HS-30264', type: 'diagnostic', short: 'SL', color: '#b03c1e',
    name: T('Shimul Lab & Imaging', 'শিমুল ল্যাব অ্যান্ড ইমেজিং'),
    area: 'pallabi', lat: 23.8255, lng: 90.364,
    address: T('Main Road, Pallabi, Mirpur 12, Dhaka 1216', 'মেইন রোড, পল্লবী, মিরপুর ১২, ঢাকা ১২১৬'),
    phone: '09678-302640', hours: { open: '08:00', close: '21:00' }, established: 2018,
    cover: '/images/photos/ultrasound.jpg',
    tagline: T('Lab & ultrasound · Pallabi', 'ল্যাব ও আল্ট্রাসনোগ্রাম · পল্লবী'),
    about: T('A neighbourhood lab and imaging centre in Pallabi.', 'পল্লবীর পাড়ার ল্যাব ও ইমেজিং সেন্টার।'),
    services: [T('Pathology', 'প্যাথলজি'), T('Ultrasound', 'আল্ট্রাসনোগ্রাম'), T('X-ray', 'এক্স-রে')],
    tests: { cbc: 400, lipid: 1350, hba1c: 1150, rbs: 150, creatinine: 350, vitd: 3500, urine: 250, ns1: 300, ecg: 450, xray: 550, usg: 1900 },
    rating: { avg: 4.5, count: 520 }, followers: 5100,
  },
  {
    id: 'HS-30120', type: 'clinic', short: 'KM', color: '#0b5c6b',
    name: T('Kadam Medical Centre', 'কদম মেডিকেল সেন্টার'),
    area: 'mirpur', lat: 23.7957, lng: 90.3537,
    address: T('Darus Salam Road, Mirpur 1, Dhaka 1216', 'দারুস সালাম রোড, মিরপুর ১, ঢাকা ১২১৬'),
    phone: '09678-301200', hours: { open: '08:00', close: '22:00' }, established: 2001,
    cover: '/images/photos/dhaka-street.jpg',
    tagline: T('Family doctors · Mirpur 1', 'পারিবারিক ডাক্তার · মিরপুর ১'),
    about: T('A small family-practice clinic with GP chambers and a basic lab.', 'জিপি চেম্বার ও ছোট ল্যাবসহ পারিবারিক চিকিৎসা কেন্দ্র।'),
    services: [T('General practice', 'জেনারেল প্র্যাকটিস'), T('Basic lab', 'সাধারণ ল্যাব'), T('Dressing', 'ড্রেসিং')],
    tests: { cbc: 350, rbs: 120, urine: 200, ecg: 400 },
    rating: { avg: 4.1, count: 230 }, followers: 2100,
  },
]

// ---------------------------------------------------------------------------
// Doctors
// ---------------------------------------------------------------------------
const SAT_THU = [6, 0, 1, 2, 3, 4]
const DOCTORS = [
  {
    id: 'DR-10234', bmdc: 'A-52817', gender: 'F', photo: '/images/doctors/nusrat-jahan.jpg', cover: '/images/photos/nusrat-jahan-full.jpg',
    name: T('Dr. Nusrat Jahan', 'ডা. নুসরাত জাহান'), specialty: 'medicine',
    title: T('Consultant, Medicine', 'কনসালট্যান্ট, মেডিসিন'), degrees: 'MBBS, FCPS (Medicine)',
    facilityId: 'HS-30011', chambers: [{ facilityId: 'HS-30011', days: SAT_THU, from: '17:00', to: '21:00', room: '204' }],
    fee: { new: 800, followUp: 500 }, experience: 12, languages: ['Bangla', 'English'],
    bio: T(
      'Internal medicine consultant at Nodi General Hospital. I look after blood pressure, diabetes, thyroid and long-term conditions, and I read the whole record before I write a prescription.',
      'নদী জেনারেল হাসপাতালের মেডিসিন কনসালট্যান্ট। রক্তচাপ, ডায়াবেটিস, থাইরয়েড ও দীর্ঘমেয়াদি রোগের চিকিৎসা করি, প্রেসক্রিপশন লেখার আগে পুরো রেকর্ড দেখি।',
    ),
    interests: ['heart', 'diabetes', 'general'], rating: { avg: 4.8, count: 312 }, followers: 8420,
  },
  {
    id: 'DR-10871', bmdc: 'A-41206', gender: 'M', photo: '/images/doctors/tanvir-hasan.jpg', cover: '/images/photos/tanvir-hasan-full.jpg',
    name: T('Dr. Tanvir Hasan', 'ডা. তানভীর হাসান'), specialty: 'cardiology',
    title: T('Associate Professor, Cardiology', 'সহযোগী অধ্যাপক, কার্ডিওলজি'), degrees: 'MBBS, MD (Cardiology)',
    facilityId: 'HS-30002',
    chambers: [
      { facilityId: 'HS-30087', days: SAT_THU, from: '18:00', to: '21:00', room: '3' },
      { facilityId: 'HS-30002', days: [1, 3], from: '09:00', to: '13:00', room: 'Cardiology OPD' },
    ],
    fee: { new: 1200, followUp: 700 }, experience: 16, languages: ['Bangla', 'English'],
    bio: T('Interventional cardiologist. Chest pain, palpitations, heart failure and prevention after a heart attack.', 'ইন্টারভেনশনাল কার্ডিওলজিস্ট। বুকে ব্যথা, বুক ধড়ফড়, হার্ট ফেইলিওর ও হার্ট অ্যাটাক-পরবর্তী চিকিৎসা।'),
    interests: ['heart'], rating: { avg: 4.9, count: 541 }, followers: 15600,
  },
  {
    id: 'DR-11402', bmdc: 'A-60331', gender: 'F', photo: null,
    name: T('Dr. Farzana Akter', 'ডা. ফারজানা আক্তার'), specialty: 'paediatrics',
    title: T('Consultant, Paediatrics', 'কনসালট্যান্ট, শিশু রোগ'), degrees: 'MBBS, DCH, FCPS (Paediatrics)',
    facilityId: 'HS-30011', chambers: [{ facilityId: 'HS-30011', days: SAT_THU, from: '10:00', to: '13:00', room: '112' }],
    fee: { new: 700, followUp: 400 }, experience: 10, languages: ['Bangla', 'English'],
    bio: T('Child specialist: newborn care, vaccines, growth, asthma and fever in children.', 'শিশু বিশেষজ্ঞ: নবজাতকের যত্ন, টিকা, বৃদ্ধি, হাঁপানি ও শিশুর জ্বর।'),
    interests: ['child'], rating: { avg: 4.9, count: 428 }, followers: 11300,
  },
  {
    id: 'DR-09315', bmdc: 'A-33952', gender: 'M', photo: null,
    name: T('Dr. Mahbub Alam', 'ডা. মাহবুব আলম'), specialty: 'gp',
    title: T('Family physician', 'পারিবারিক চিকিৎসক'), degrees: 'MBBS, PGT (Medicine)',
    facilityId: 'HS-30120', chambers: [{ facilityId: 'HS-30120', days: SAT_THU, from: '09:00', to: '13:00', room: '1' }],
    fee: { new: 400, followUp: 300 }, experience: 24, languages: ['Bangla'],
    bio: T('Family doctor in Mirpur 1 for over twenty years.', 'বিশ বছরের বেশি সময় ধরে মিরপুর ১-এ পারিবারিক চিকিৎসক।'),
    interests: ['general'], rating: { avg: 4.5, count: 210 }, followers: 1900,
  },
  {
    id: 'DR-12077', bmdc: 'A-58810', gender: 'F', photo: '/images/doctors/shirin-akter.jpg', cover: '/images/photos/shirin-akter-lab.jpg',
    name: T('Dr. Shirin Akter', 'ডা. শিরিন আক্তার'), specialty: 'pathology',
    title: T('Consultant Pathologist', 'কনসালট্যান্ট প্যাথলজিস্ট'), degrees: 'MBBS, M.Phil (Pathology)',
    facilityId: 'HS-30152', chambers: [],
    fee: null, experience: 11, languages: ['Bangla', 'English'],
    bio: T('Heads the pathology lab at Kashful Diagnostics and signs off every report.', 'কাশফুল ডায়াগনস্টিকসের প্যাথলজি ল্যাবের প্রধান; প্রতিটি রিপোর্ট যাচাই করে স্বাক্ষর করেন।'),
    interests: ['tests'], rating: { avg: 4.8, count: 95 }, followers: 2300,
  },
  {
    id: 'DR-10566', bmdc: 'A-47719', gender: 'M', photo: '/images/doctors/mahmudul-hasan.jpg',
    name: T('Dr. Mahmudul Hasan', 'ডা. মাহমুদুল হাসান'), specialty: 'orthopaedics',
    title: T('Consultant, Orthopaedics', 'কনসালট্যান্ট, অর্থোপেডিকস'), degrees: 'MBBS, MS (Orthopaedics)',
    facilityId: 'HS-30230', chambers: [{ facilityId: 'HS-30230', days: [6, 1, 3], from: '16:00', to: '20:00', room: '507' }],
    fee: { new: 1000, followUp: 600 }, experience: 14, languages: ['Bangla', 'English'],
    bio: T('Knee and hip replacement, sports injuries and back pain.', 'হাঁটু ও হিপ রিপ্লেসমেন্ট, খেলাধুলার আঘাত ও কোমর ব্যথা।'),
    interests: ['general'], rating: { avg: 4.7, count: 388 }, followers: 7400,
  },
  {
    id: 'DR-11920', bmdc: 'A-55402', gender: 'M', photo: '/images/doctors/imran-kabir.jpg',
    name: T('Dr. Imran Kabir', 'ডা. ইমরান কবির'), specialty: 'gastro',
    title: T('Consultant, Gastroenterology', 'কনসালট্যান্ট, গ্যাস্ট্রোএন্টারোলজি'), degrees: 'MBBS, MD (Gastroenterology)',
    facilityId: 'HS-30405', chambers: [{ facilityId: 'HS-30405', days: [0, 2, 4], from: '17:00', to: '21:00', room: '310' }],
    fee: { new: 1000, followUp: 600 }, experience: 9, languages: ['Bangla', 'English'],
    bio: T('Acidity, IBS, fatty liver, hepatitis and endoscopy.', 'অ্যাসিডিটি, আইবিএস, ফ্যাটি লিভার, হেপাটাইটিস ও এন্ডোস্কোপি।'),
    interests: ['general'], rating: { avg: 4.6, count: 276 }, followers: 5200,
  },
  {
    id: 'DR-12340', bmdc: 'A-61178', gender: 'F', photo: '/images/doctors/sabrina-chowdhury.jpg',
    name: T('Dr. Sabrina Chowdhury', 'ডা. সাবরিনা চৌধুরী'), specialty: 'gynae',
    title: T('Consultant, Gynae & Obstetrics', 'কনসালট্যান্ট, গাইনি ও প্রসূতি'), degrees: 'MBBS, FCPS (Obstetrics & Gynaecology)',
    facilityId: 'HS-30311', chambers: [{ facilityId: 'HS-30311', days: SAT_THU, from: '15:00', to: '19:00', room: '2B' }],
    fee: { new: 1200, followUp: 800 }, experience: 13, languages: ['Bangla', 'English'],
    bio: T('Pregnancy care, normal delivery, PCOS and menstrual problems.', 'গর্ভকালীন সেবা, নরমাল ডেলিভারি, পিসিওএস ও মাসিকের সমস্যা।'),
    interests: ['women'], rating: { avg: 4.9, count: 603 }, followers: 19800,
  },
  {
    id: 'DR-08821', bmdc: 'A-29984', gender: 'M', photo: null,
    name: T('Dr. Rezaul Karim', 'ডা. রেজাউল করিম'), specialty: 'surgery',
    title: T('Assistant Professor, Surgery', 'সহকারী অধ্যাপক, সার্জারি'), degrees: 'MBBS, FCPS (Surgery)',
    facilityId: 'HS-30002', chambers: [{ facilityId: 'HS-30002', days: [6, 0, 1, 2, 3], from: '09:00', to: '14:00', room: 'Surgery OPD 212' }],
    fee: { new: 1000, followUp: 600 }, experience: 18, languages: ['Bangla', 'English'],
    bio: T('Laparoscopic surgery: gallbladder, hernia and appendix.', 'ল্যাপারোস্কোপিক সার্জারি: পিত্তথলি, হার্নিয়া ও অ্যাপেন্ডিক্স।'),
    interests: ['general'], rating: { avg: 4.6, count: 340 }, followers: 4100,
  },
  {
    id: 'DR-10990', bmdc: 'A-50217', gender: 'F', photo: null,
    name: T('Dr. Rumana Haque', 'ডা. রুমানা হক'), specialty: 'ophthalmology',
    title: T('Consultant, Ophthalmology', 'কনসালট্যান্ট, চক্ষু'), degrees: 'MBBS, DO, FCPS (Ophthalmology)',
    facilityId: 'HS-30176', chambers: [{ facilityId: 'HS-30176', days: SAT_THU, from: '10:00', to: '14:00', room: '5' }],
    fee: { new: 800, followUp: 500 }, experience: 15, languages: ['Bangla', 'English'],
    bio: T('Cataract, glaucoma and diabetic eye disease.', 'ছানি, গ্লুকোমা ও ডায়াবেটিসজনিত চোখের রোগ।'),
    interests: ['eye', 'diabetes'], rating: { avg: 4.8, count: 255 }, followers: 3900,
  },
  {
    id: 'DR-11655', bmdc: 'A-56940', gender: 'M', photo: '/images/doctors/arif-hossain.jpg',
    name: T('Dr. Arif Hossain', 'ডা. আরিফ হোসেন'), specialty: 'endocrinology',
    title: T('Consultant, Diabetes & Hormone', 'কনসালট্যান্ট, ডায়াবেটিস ও হরমোন'), degrees: 'MBBS, FCPS (Medicine), MD (Endocrinology)',
    facilityId: 'HS-30405', chambers: [{ facilityId: 'HS-30405', days: SAT_THU, from: '16:00', to: '20:00', room: '402' }],
    fee: { new: 1000, followUp: 700 }, experience: 15, languages: ['Bangla', 'English'],
    bio: T('Diabetes, thyroid, PCOS and obesity.', 'ডায়াবেটিস, থাইরয়েড, পিসিওএস ও স্থূলতা।'),
    interests: ['diabetes'], rating: { avg: 4.7, count: 467 }, followers: 9100,
  },
]

// ---------------------------------------------------------------------------
// Patients
// ---------------------------------------------------------------------------
const PATIENTS = [
  {
    id: 'VR-2049-1187', nid: '6912447085', phone: '01712-604318',
    name: T('Rahim Uddin', 'রহিম উদ্দিন'), sex: 'M', dob: '1968-03-21', blood: 'B+', area: 'mirpur',
    address: T('House 14, Road 3, Block C, Mirpur 10, Dhaka', 'বাড়ি ১৪, রোড ৩, ব্লক সি, মিরপুর ১০, ঢাকা'),
    heightCm: 165, weightKg: 74, createdAt: '2025-06-14',
    allergies: [
      {
        id: 'al-1', substance: T('Penicillin', 'পেনিসিলিন'), cls: 'penicillin', severity: 'moderate', since: '2017-02-02',
        reaction: T('Skin rash with Amoxicillin (2017); hives and lip swelling with Co-amoxiclav (2022)', 'অ্যামোক্সিসিলিনে চামড়ায় র‍্যাশ (২০১৭); কো-অ্যামোক্সিক্লাভে চুলকানি ও ঠোঁট ফোলা (২০২২)'),
        sources: ['rah-01', 'rah-24'],
      },
    ],
    conditions: [
      { id: 'c-1', name: T('High blood pressure', 'উচ্চ রক্তচাপ'), since: '2021-09-14', status: 'active', sources: ['rah-17'] },
      { id: 'c-2', name: T('High cholesterol', 'উচ্চ কোলেস্টেরল'), since: '2024-03-13', status: 'active', sources: ['rah-32'] },
      { id: 'c-3', name: T('Prediabetes', 'প্রি-ডায়াবেটিস'), since: '2023-02-22', status: 'active', sources: ['rah-27'] },
      { id: 'c-4', name: T('Vitamin D deficiency', 'ভিটামিন ডি-এর ঘাটতি'), since: '2026-07-22', status: 'active', sources: ['rah-44'] },
      { id: 'c-5', name: T('Gallbladder removed (2019)', 'পিত্তথলি অপসারণ (২০১৯)'), since: '2019-06-15', status: 'past', sources: ['rah-10'] },
      { id: 'c-6', name: T('Dengue fever (2024)', 'ডেঙ্গু জ্বর (২০২৪)'), since: '2024-09-07', status: 'past', sources: ['rah-34'] },
    ],
    emergency: { name: T('Salma Begum', 'সালমা বেগম'), relation: T('Wife', 'স্ত্রী'), phone: '01819-327640' },
    family: [
      { id: 'VR-2051-0342', relation: T('Wife', 'স্ত্রী') },
      { id: 'VR-3317-2208', relation: T('Daughter', 'মেয়ে') },
      { id: 'VR-1092-7741', relation: T('Father', 'বাবা') },
    ],
  },
  {
    id: 'VR-2051-0342', nid: '4823690117', phone: '01819-327640', managedBy: 'VR-2049-1187',
    name: T('Salma Begum', 'সালমা বেগম'), sex: 'F', dob: '1972-08-09', blood: 'O+', area: 'mirpur',
    address: T('House 14, Road 3, Block C, Mirpur 10, Dhaka', 'বাড়ি ১৪, রোড ৩, ব্লক সি, মিরপুর ১০, ঢাকা'),
    heightCm: 152, weightKg: 61, createdAt: '2025-06-14',
    allergies: [],
    conditions: [{ id: 'c-1', name: T('Hypothyroidism', 'হাইপোথাইরয়েডিজম'), since: '2019-05-13', status: 'active', sources: ['sal-02'] }],
    emergency: { name: T('Rahim Uddin', 'রহিম উদ্দিন'), relation: T('Husband', 'স্বামী'), phone: '01712-604318' },
    family: [],
  },
  {
    id: 'VR-3317-2208', nid: null, phone: null, managedBy: 'VR-2049-1187', birthReg: '20182692511004127',
    name: T('Ayesha Rahim', 'আয়েশা রহিম'), sex: 'F', dob: '2018-05-14', blood: 'B+', area: 'mirpur',
    address: T('House 14, Road 3, Block C, Mirpur 10, Dhaka', 'বাড়ি ১৪, রোড ৩, ব্লক সি, মিরপুর ১০, ঢাকা'),
    heightCm: 124, weightKg: 24, createdAt: '2025-06-14',
    allergies: [], conditions: [],
    emergency: { name: T('Rahim Uddin', 'রহিম উদ্দিন'), relation: T('Father', 'বাবা'), phone: '01712-604318' },
    family: [],
  },
  {
    id: 'VR-1092-7741', nid: '1945268830417', phone: null, managedBy: 'VR-2049-1187',
    name: T('Abdul Karim', 'আব্দুল করিম'), sex: 'M', dob: '1945-04-02', blood: 'A+', area: 'mirpur',
    address: T('House 14, Road 3, Block C, Mirpur 10, Dhaka', 'বাড়ি ১৪, রোড ৩, ব্লক সি, মিরপুর ১০, ঢাকা'),
    heightCm: 160, weightKg: 63, createdAt: '2025-06-20',
    allergies: [],
    conditions: [
      { id: 'c-1', name: T('Type 2 diabetes', 'টাইপ ২ ডায়াবেটিস'), since: '2008-01-01', status: 'active', sources: ['ab-02'] },
      { id: 'c-2', name: T('High blood pressure', 'উচ্চ রক্তচাপ'), since: '2010-01-01', status: 'active', sources: ['ab-02'] },
      { id: 'c-3', name: T('Enlarged prostate (BPH)', 'প্রোস্টেট বড় হওয়া (বিপিএইচ)'), since: '2020-01-01', status: 'active', sources: ['ab-02'] },
      { id: 'c-4', name: T('Chronic kidney disease, stage 3a', 'দীর্ঘমেয়াদি কিডনি রোগ, স্টেজ ৩এ'), since: '2024-11-14', status: 'active', sources: ['ab-01'] },
    ],
    emergency: { name: T('Rahim Uddin', 'রহিম উদ্দিন'), relation: T('Son', 'ছেলে'), phone: '01712-604318' },
    family: [],
  },
  {
    id: 'VR-4410-0915', nid: '2391075548', phone: '01675-220915',
    name: T('Mithila Sarker', 'মিথিলা সরকার'), sex: 'F', dob: '1992-02-18', blood: 'A+', area: 'mohammadpur',
    address: T('Tajmahal Road, Mohammadpur, Dhaka', 'তাজমহল রোড, মোহাম্মদপুর, ঢাকা'),
    heightCm: 158, weightKg: 52, createdAt: '2025-09-10',
    allergies: [{ id: 'al-1', substance: T('Sulfa drugs', 'সালফা ওষুধ'), cls: 'sulfa', severity: 'mild', since: '2015-01-01', reaction: T('Itchy rash', 'চুলকানিযুক্ত র‍্যাশ'), sources: [] }],
    conditions: [{ id: 'c-1', name: T('Iron-deficiency anaemia', 'আয়রন-ঘাটতিজনিত রক্তস্বল্পতা'), since: '2025-09-12', status: 'active', sources: ['mit-02'] }],
    emergency: { name: T('Sumon Sarker', 'সুমন সরকার'), relation: T('Husband', 'স্বামী'), phone: '01675-220916' },
    family: [],
  },
  {
    id: 'VR-0873-6624', nid: '7720156643', phone: '01552-736624',
    name: T('Habibur Rahman', 'হাবিবুর রহমান'), sex: 'M', dob: '1979-06-30', blood: 'O+', area: 'pallabi',
    address: T('Block D, Pallabi, Mirpur 12, Dhaka', 'ব্লক ডি, পল্লবী, মিরপুর ১২, ঢাকা'),
    heightCm: 170, weightKg: 82, createdAt: '2026-01-08',
    allergies: [],
    conditions: [{ id: 'c-1', name: T('Type 2 diabetes', 'টাইপ ২ ডায়াবেটিস'), since: '2026-06-05', status: 'active', sources: ['hab-02'] }],
    emergency: { name: T('Rehana Rahman', 'রেহানা রহমান'), relation: T('Wife', 'স্ত্রী'), phone: '01552-736625' },
    family: [],
  },
  {
    id: 'VR-5520-1408', nid: '9013654782', phone: '01913-551408',
    name: T('Nafisa Islam', 'নাফিসা ইসলাম'), sex: 'F', dob: '2000-11-03', blood: 'AB+', area: 'uttara',
    address: T('Sector 4, Uttara, Dhaka', 'সেক্টর ৪, উত্তরা, ঢাকা'),
    heightCm: 160, weightKg: 54, createdAt: '2026-02-11',
    allergies: [{ id: 'al-1', substance: T('Aspirin / NSAIDs', 'অ্যাসপিরিন / এনএসএআইডি'), cls: 'nsaid', severity: 'moderate', since: '2019-01-01', reaction: T('Wheezing after ibuprofen', 'আইবুপ্রোফেনের পর শ্বাসকষ্ট'), sources: [] }],
    conditions: [{ id: 'c-1', name: T('Asthma', 'হাঁপানি'), since: '2012-01-01', status: 'active', sources: ['naf-01'] }],
    emergency: { name: T('Shahnaz Islam', 'শাহনাজ ইসলাম'), relation: T('Mother', 'মা'), phone: '01913-551409' },
    family: [],
  },
  {
    id: 'VR-7782-3051', nid: '3305128890', phone: '01799-823051',
    name: T('Jahangir Alam', 'জাহাঙ্গীর আলম'), sex: 'M', dob: '1963-01-15', blood: 'B-', area: 'mirpur',
    address: T('Kafrul, Mirpur, Dhaka', 'কাফরুল, মিরপুর, ঢাকা'),
    heightCm: 168, weightKg: 77, createdAt: '2026-03-02',
    allergies: [],
    conditions: [
      { id: 'c-1', name: T('High blood pressure', 'উচ্চ রক্তচাপ'), since: '2014-01-01', status: 'active', sources: ['jah-02'] },
      { id: 'c-2', name: T('Chronic kidney disease, stage 3a', 'দীর্ঘমেয়াদি কিডনি রোগ, স্টেজ ৩এ'), since: '2026-10-22', status: 'active', sources: ['jah-02'] },
    ],
    emergency: { name: T('Rina Alam', 'রিনা আলম'), relation: T('Daughter', 'মেয়ে'), phone: '01799-823052' },
    family: [],
  },
]

// ---------------------------------------------------------------------------
// Record builders
// ---------------------------------------------------------------------------
function rx(id, patientId, date, o) {
  return {
    id, patientId, type: 'prescription', date, src: o.src || 'import',
    doctorId: o.doc || null, facilityId: o.fac || null, ext: o.ext || null,
    title: o.title, complaints: o.complaints || null, vitals: o.vitals || null, dx: o.dx,
    meds: o.meds || [], advice: o.advice || [], tests: o.tests || [], followUp: o.followUp || null,
    addedAt: o.addedAt || `${date}T19:30:00`,
  }
}
function lab(id, patientId, date, o) {
  return {
    id, patientId, type: 'lab', date, src: o.src || 'import', facilityId: o.fac,
    panels: o.panels, reportedBy: o.by || null, labNo: o.labNo || null, title: o.title || null,
    addedAt: o.addedAt || `${date}T17:00:00`,
  }
}
function img(id, patientId, date, o) {
  return {
    id, patientId, type: 'imaging', date, src: o.src || 'import', facilityId: o.fac, doctorId: o.doc || null,
    test: o.test, title: o.title, findings: o.findings, impression: o.impression, ecg: o.ecg || null,
    reportedBy: o.by || null, note: o.note || null, addedAt: o.addedAt || `${date}T16:00:00`,
  }
}
function scan(id, patientId, date, o) {
  return {
    id, patientId, type: 'scan', date, src: 'scan', docType: o.docType, image: o.image,
    doctorId: o.doc || null, facilityId: o.fac || null, ext: o.ext || null,
    title: o.title, complaints: o.complaints || null, dx: o.dx || null, meds: o.meds || [], advice: o.advice || [],
    extra: o.extra || null, addedAt: o.addedAt || '2025-06-20T21:10:00',
  }
}
function note(id, patientId, date, o) {
  return {
    id, patientId, type: 'note', date, src: o.src || 'import', kind: o.kind, facilityId: o.fac, ext: o.ext || null, doctorId: o.doc || null,
    title: o.title, summary: o.summary, details: o.details || [], meds: o.meds || [], addedAt: o.addedAt || `${date}T23:00:00`,
  }
}
function vac(id, patientId, date, o) {
  return {
    id, patientId, type: 'vaccine', date, src: o.src || 'import', facilityId: o.fac, doctorId: o.doc || null,
    title: o.title, vaccine: o.vaccine, dose: o.dose, nextDue: o.nextDue || null, batch: o.batch || null,
    addedAt: o.addedAt || `${date}T12:00:00`,
  }
}

const SHIRIN = { name: T('Dr. Shirin Akter', 'ডা. শিরিন আক্তার'), title: T('Consultant Pathologist', 'কনসালট্যান্ট প্যাথলজিস্ট') }
const NODI_LAB = { name: T('Dr. Mostafa Kamal', 'ডা. মোস্তফা কামাল'), title: T('Pathologist, Nodi General Hospital', 'প্যাথলজিস্ট, নদী জেনারেল হাসপাতাল') }
const SMCH_LAB = { name: T('Dr. Nasrin Sultana', 'ডা. নাসরিন সুলতানা'), title: T('Associate Professor, Pathology', 'সহযোগী অধ্যাপক, প্যাথলজি') }

const BP_ADVICE = [T('Less salt: no extra salt on rice, avoid pickles and chips.', 'লবণ কম: ভাতে আলাদা লবণ নয়, আচার ও চিপস এড়িয়ে চলুন।'), T('Walk 30 minutes a day.', 'প্রতিদিন ৩০ মিনিট হাঁটুন।'), T('Check blood pressure twice a week and note it down.', 'সপ্তাহে দুবার রক্তচাপ মেপে লিখে রাখুন।')]
const AML = (o) => m('Amlodipine', '5 mg', '1+0+0', 'after-breakfast', 30, { ongoing: true, ...o })
const LOS = (o) => m('Losartan', '50 mg', '0+0+1', 'after-dinner', 30, { ongoing: true, ...o })
const ATO = (o) => m('Atorvastatin', '10 mg', '0+0+1', 'at-night', 30, { ongoing: true, ...o })

function rahimRecords() {
  const P = 'VR-2049-1187'
  return [
    scan('rah-01', P, '2017-02-02', {
      docType: 'prescription', image: '/images/records/scan-2017-prescription.jpg', doc: 'DR-09315', fac: 'HS-30120',
      title: T('Rash after Amoxicillin: penicillin allergy', 'অ্যামোক্সিসিলিনে র‍্যাশ: পেনিসিলিন অ্যালার্জি'),
      complaints: T('Itchy red rash on chest and arms after 3 days of Amoxicillin for a throat infection.', 'গলার ইনফেকশনের জন্য ৩ দিন অ্যামোক্সিসিলিন খাওয়ার পর বুকে ও হাতে চুলকানিযুক্ত লাল র‍্যাশ।'),
      dx: T('Drug rash: allergy to penicillin (Amoxicillin)', 'ওষুধজনিত র‍্যাশ: পেনিসিলিন (অ্যামোক্সিসিলিন) অ্যালার্জি'),
      meds: [m('Fexofenadine', '120 mg', '1+0+1', 'after-meal', 7), m('Azithromycin', '500 mg', '1+0+0', 'after-meal', 3), m('Calamine lotion', '', '1+1+1', 'apply', 7), m('Paracetamol', '500 mg', '1+1+1', 'as-needed', 3)],
      advice: [T('STOP Amoxicillin.', 'অ্যামোক্সিসিলিন বন্ধ করুন।'), T('Allergic to PENICILLIN: never take Amoxicillin, Co-amoxiclav or Flucloxacillin.', 'পেনিসিলিনে অ্যালার্জি: অ্যামোক্সিসিলিন, কো-অ্যামোক্সিক্লাভ বা ফ্লুক্লক্সাসিলিন কখনো খাবেন না।')],
    }),
    lab('rah-02', P, '2017-02-10', { fac: 'HS-30152', by: SHIRIN, labNo: 'KD-17-02-1184', panels: [{ test: 'cbc', results: { hb: 14.6, wbc: 8.1, plt: 262, hct: 44, neut: 58, lymph: 32, eos: 7, esr: 14 } }] }),
    lab('rah-03', P, '2017-09-18', { fac: 'HS-30152', by: SHIRIN, labNo: 'KD-17-09-3307', panels: [{ test: 'fbs', results: { fbs: 5.6 } }, { test: 'lipid', results: { tc: 205, ldl: 128, hdl: 42, tg: 168 } }] }),
    rx('rah-04', P, '2018-04-03', {
      doc: 'DR-09315', fac: 'HS-30120', title: T('Allergic rhinitis', 'অ্যালার্জিক রাইনাইটিস'),
      complaints: T('Sneezing, runny and blocked nose for 3 weeks, worse with dust.', '৩ সপ্তাহ ধরে হাঁচি, নাক দিয়ে পানি ও নাক বন্ধ, ধুলায় বাড়ে।'),
      vitals: { bp: '128/82', pulse: 76, weight: 76 }, dx: T('Allergic rhinitis', 'অ্যালার্জিক রাইনাইটিস'),
      meds: [m('Fexofenadine', '120 mg', '0+0+1', 'after-dinner', 14), m('Montelukast', '10 mg', '0+0+1', 'at-night', 14), m('Fluticasone nasal spray', '50 mcg', '1+0+0', 'after-breakfast', 30, { note: T('2 sprays in each nostril', 'প্রতি নাকে ২ চাপ') })],
      advice: [T('Wear a mask outside; avoid dust.', 'বাইরে মাস্ক পরুন; ধুলা এড়িয়ে চলুন।')],
    }),
    lab('rah-05', P, '2018-10-22', { fac: 'HS-30152', by: SHIRIN, labNo: 'KD-18-10-5521', panels: [{ test: 'fbs', results: { fbs: 5.4 } }, { test: 'urine', results: { u_alb: 'Nil', u_sugar: 'Nil', u_pus: 2, u_rbc: 'Nil' } }] }),
    img('rah-06', P, '2019-06-08', {
      fac: 'HS-30002', test: 'usg', title: T('Ultrasound of the whole abdomen', 'পেটের আল্ট্রাসনোগ্রাম'),
      findings: [
        T('Gallbladder: multiple stones, the largest about 14 mm; wall mildly thickened (4 mm).', 'পিত্তথলি: একাধিক পাথর, সবচেয়ে বড়টি প্রায় ১৪ মিমি; দেয়াল সামান্য পুরু (৪ মিমি)।'),
        T('Common bile duct is not dilated (5 mm).', 'কমন বাইল ডাক্ট প্রসারিত নয় (৫ মিমি)।'),
        T('Liver: normal size, mildly increased echogenicity.', 'লিভার: স্বাভাবিক আকার, সামান্য বেশি ইকোজেনিসিটি।'),
        T('Pancreas, kidneys and spleen look normal.', 'প্যানক্রিয়াস, কিডনি ও প্লীহা স্বাভাবিক।'),
      ],
      impression: T('Gallstones with chronic cholecystitis. Grade I fatty liver.', 'পিত্তথলিতে পাথর ও দীর্ঘমেয়াদি প্রদাহ। গ্রেড ১ ফ্যাটি লিভার।'),
      by: { name: T('Dr. Laila Arjumand', 'ডা. লায়লা আরজুমান্দ'), title: T('Radiologist', 'রেডিওলজিস্ট') },
    }),
    rx('rah-07', P, '2019-06-08', {
      doc: 'DR-08821', fac: 'HS-30002', title: T('Gallstones: surgery planned', 'পিত্তথলির পাথর: অপারেশনের পরিকল্পনা'),
      complaints: T('Pain in the upper right abdomen after oily food, on and off for 3 months; nausea.', '৩ মাস ধরে তেলযুক্ত খাবারের পর পেটের ডান পাশে ওপরে থেমে থেমে ব্যথা; বমিভাব।'),
      vitals: { bp: '130/84', pulse: 80, weight: 77 }, dx: T('Symptomatic gallstones: laparoscopic cholecystectomy planned', 'উপসর্গযুক্ত পিত্তথলির পাথর: ল্যাপারোস্কোপিক অপারেশনের পরিকল্পনা'),
      meds: [m('Omeprazole', '20 mg', '1+0+1', 'before-meal', 14), m('Domperidone', '10 mg', '1+1+1', 'before-meal', 7), m('Paracetamol', '500 mg', '1+1+1', 'as-needed', 5)],
      advice: [T('Low-fat food until surgery.', 'অপারেশন পর্যন্ত কম চর্বির খাবার।'), T('Admit on 14 June for surgery.', '১৪ জুন অপারেশনের জন্য ভর্তি হবেন।'), T('Known allergy: penicillin.', 'জানা অ্যালার্জি: পেনিসিলিন।')],
      tests: ['cbc', 'lft', 'creatinine', 'rbs', 'hbsag', 'ecg', 'xray'],
    }),
    lab('rah-08', P, '2019-06-12', {
      fac: 'HS-30002', by: SMCH_LAB, labNo: 'SM-19-06-22841', title: T('Pre-operative blood tests', 'অপারেশন-পূর্ব রক্ত পরীক্ষা'),
      panels: [
        { test: 'cbc', results: { hb: 14.2, wbc: 7.6, plt: 248, hct: 43, neut: 60, lymph: 31, eos: 4, esr: 18 } },
        { test: 'lft', results: { alt: 38, bil: 0.9, alp: 112 } },
        { test: 'creatinine', results: { creatinine: 0.9, egfr: 95 } },
        { test: 'rbs', results: { rbs: 6.8 } },
        { test: 'hbsag', results: { hbsag: 'Negative' } },
      ],
    }),
    img('rah-09', P, '2019-06-12', {
      fac: 'HS-30002', test: 'ecg', title: T('ECG before surgery', 'অপারেশনের আগে ইসিজি'), ecg: { rate: 76, pattern: 'normal' },
      findings: [T('Sinus rhythm, 76 per minute', 'সাইনাস রিদম, মিনিটে ৭৬'), T('Normal axis', 'স্বাভাবিক অক্ষ'), T('No ST–T changes', 'এসটি-টি পরিবর্তন নেই')],
      impression: T('Normal ECG', 'স্বাভাবিক ইসিজি'),
    }),
    scan('rah-10', P, '2019-06-17', {
      docType: 'discharge', image: '/images/records/scan-2019-discharge.jpg', doc: 'DR-08821', fac: 'HS-30002',
      title: T('Discharge certificate: gallbladder removed', 'ছাড়পত্র: পিত্তথলি অপসারণ'),
      dx: T('Symptomatic gallstones. Laparoscopic cholecystectomy on 15 June 2019.', 'উপসর্গযুক্ত পিত্তথলির পাথর। ১৫ জুন ২০১৯ ল্যাপারোস্কোপিক কোলেসিস্টেক্টমি।'),
      meds: [m('Cefuroxime', '500 mg', '1+0+1', 'after-meal', 5), m('Paracetamol', '500 mg', '2+2+2', 'after-meal', 5), m('Omeprazole', '20 mg', '1+0+1', 'before-meal', 14)],
      advice: [T('Follow-up in Surgery OPD, Room 212, on 28 June.', '২৮ জুন সার্জারি বহির্বিভাগ, কক্ষ ২১২-এ ফলো-আপ।'), T('Drug allergy noted: PENICILLIN (rash).', 'ওষুধে অ্যালার্জি: পেনিসিলিন (র‍্যাশ)।')],
      extra: { admitted: '2019-06-14', discharged: '2019-06-17', reg: 'S-19/06/4471', ward: T('Ward 3, Bed 14', 'ওয়ার্ড ৩, বেড ১৪') },
    }),
    rx('rah-11', P, '2019-06-28', {
      doc: 'DR-08821', fac: 'HS-30002', title: T('Check-up after gallbladder surgery', 'পিত্তথলি অপারেশনের পর চেকআপ'),
      complaints: T('Review on day 13 after surgery. No pain, eating well.', 'অপারেশনের ১৩তম দিনে চেকআপ। ব্যথা নেই, খাওয়া স্বাভাবিক।'),
      vitals: { bp: '126/82', pulse: 74 }, dx: T('After laparoscopic cholecystectomy: healing well', 'ল্যাপারোস্কোপিক অপারেশনের পর: ভালোভাবে সেরে উঠছেন'),
      meds: [m('Omeprazole', '20 mg', '1+0+0', 'before-meal', 14)],
      advice: [T('Low-fat food for one month.', 'এক মাস কম চর্বির খাবার।'), T('No heavy lifting for 4 weeks.', '৪ সপ্তাহ ভারী জিনিস তুলবেন না।'), T('Stitches removed today.', 'আজ সেলাই কাটা হয়েছে।')],
    }),
    lab('rah-12', P, '2020-02-16', { fac: 'HS-30152', by: SHIRIN, labNo: 'KD-20-02-0716', panels: [{ test: 'hba1c', results: { hba1c: 5.8 } }, { test: 'lipid', results: { tc: 210, ldl: 131, hdl: 40, tg: 175 } }] }),
    lab('rah-13', P, '2020-08-05', { fac: 'HS-30011', by: NODI_LAB, labNo: 'NG-20-08-11902', panels: [{ test: 'covid', results: { covid: 'Not detected' } }] }),
    rx('rah-14', P, '2020-08-05', {
      doc: 'DR-09315', fac: 'HS-30120', title: T('Viral fever', 'ভাইরাল জ্বর'),
      complaints: T('Fever around 101°F for 2 days, body ache and a mild cough.', '২ দিন ধরে প্রায় ১০১°F জ্বর, গা ব্যথা ও হালকা কাশি।'),
      vitals: { bp: '124/80', pulse: 92, temp: 100.8 }, dx: T('Viral fever (COVID-19 test negative)', 'ভাইরাল জ্বর (কোভিড-১৯ পরীক্ষা নেগেটিভ)'),
      meds: [m('Paracetamol', '500 mg', '1+1+1+1', 'after-meal', 5), m('ORS', '', '1+1+1', 'as-needed', 5)],
      advice: [T('Rest and drink plenty of fluids.', 'বিশ্রাম নিন, প্রচুর পানি ও তরল খান।'), T('Stay home until the fever settles.', 'জ্বর না কমা পর্যন্ত বাসায় থাকুন।')],
    }),
    vac('rah-15', P, '2021-03-11', { fac: 'HS-30002', title: T('COVID-19 vaccine, dose 1', 'কোভিড-১৯ টিকা, ১ম ডোজ'), vaccine: T('COVID-19 (Oxford–AstraZeneca)', 'কোভিড-১৯ (অক্সফোর্ড–অ্যাস্ট্রাজেনেকা)'), dose: T('Dose 1', '১ম ডোজ'), batch: '4120Z005' }),
    vac('rah-16', P, '2021-05-13', { fac: 'HS-30002', title: T('COVID-19 vaccine, dose 2', 'কোভিড-১৯ টিকা, ২য় ডোজ'), vaccine: T('COVID-19 (Oxford–AstraZeneca)', 'কোভিড-১৯ (অক্সফোর্ড–অ্যাস্ট্রাজেনেকা)'), dose: T('Dose 2', '২য় ডোজ'), batch: '4121Z041' }),
    rx('rah-17', P, '2021-09-14', {
      doc: 'DR-10234', fac: 'HS-30011', title: T('High blood pressure: diagnosed', 'উচ্চ রক্তচাপ: শনাক্ত'),
      complaints: T('Headache at the back of the head and dizziness for a month. Home BP around 150/95.', 'এক মাস ধরে মাথার পেছনে ব্যথা ও মাথা ঘোরা। বাসায় রক্তচাপ প্রায় ১৫০/৯৫।'),
      vitals: { bp: '152/96', pulse: 84, weight: 76 }, dx: T('High blood pressure (new, stage 2)', 'উচ্চ রক্তচাপ (নতুন, স্টেজ ২)'),
      meds: [AML()], advice: BP_ADVICE, tests: ['lipid', 'creatinine', 'electrolytes', 'fbs', 'urine', 'ecg'], followUp: '2021-12-20',
    }),
    lab('rah-18', P, '2021-09-16', {
      fac: 'HS-30152', by: SHIRIN, labNo: 'KD-21-09-4410',
      panels: [
        { test: 'lipid', results: { tc: 212, ldl: 133, hdl: 41, tg: 171 } },
        { test: 'creatinine', results: { creatinine: 0.92, egfr: 92 } },
        { test: 'electrolytes', results: { na: 140, k: 4.2, cl: 101 } },
        { test: 'fbs', results: { fbs: 5.7 } },
        { test: 'urine', results: { u_alb: 'Nil', u_sugar: 'Nil', u_pus: 3, u_rbc: 'Nil' } },
      ],
    }),
    img('rah-19', P, '2021-09-16', {
      fac: 'HS-30152', test: 'ecg', title: T('ECG', 'ইসিজি'), ecg: { rate: 80, pattern: 'lvh' },
      findings: [T('Sinus rhythm, 80 per minute', 'সাইনাস রিদম, মিনিটে ৮০'), T('Borderline voltage for left ventricular hypertrophy', 'বাম নিলয় বড় হওয়ার সীমান্তবর্তী ভোল্টেজ'), T('No ischaemic changes', 'ইস্কেমিক পরিবর্তন নেই')],
      impression: T('Borderline LVH voltage: correlate with blood pressure history', 'সীমান্তবর্তী এলভিএইচ ভোল্টেজ: রক্তচাপের ইতিহাসের সাথে মিলিয়ে দেখুন'),
      by: { name: T('Dr. Tanvir Hasan', 'ডা. তানভীর হাসান'), title: T('Consultant Cardiologist (visiting)', 'কনসালট্যান্ট কার্ডিওলজিস্ট (ভিজিটিং)') },
    }),
    rx('rah-20', P, '2021-12-20', {
      doc: 'DR-10234', fac: 'HS-30011', title: T('High blood pressure: follow-up', 'উচ্চ রক্তচাপ: ফলো-আপ'),
      complaints: T('Headache gone. Home BP 135–140/85–90.', 'মাথাব্যথা নেই। বাসায় রক্তচাপ ১৩৫–১৪০/৮৫–৯০।'),
      vitals: { bp: '138/88', pulse: 76, weight: 76 }, dx: T('High blood pressure: follow-up', 'উচ্চ রক্তচাপ: ফলো-আপ'),
      meds: [AML()], advice: [...BP_ADVICE, T('Cholesterol is borderline high: less red meat and oily food.', 'কোলেস্টেরল সীমান্তে বেশি: লাল মাংস ও তেলযুক্ত খাবার কম।')],
    }),
    vac('rah-21', P, '2022-01-25', { fac: 'HS-30002', title: T('COVID-19 booster', 'কোভিড-১৯ বুস্টার'), vaccine: T('COVID-19 (Pfizer–BioNTech)', 'কোভিড-১৯ (ফাইজার–বায়োএনটেক)'), dose: T('Booster', 'বুস্টার'), batch: 'FK8892' }),
    rx('rah-22', P, '2022-05-09', {
      doc: 'DR-10234', fac: 'HS-30011', title: T('Acidity; blood pressure controlled', 'অ্যাসিডিটি; রক্তচাপ নিয়ন্ত্রিত'),
      complaints: T('Burning in the upper stomach after meals for 2 weeks. BP fine at home.', '২ সপ্তাহ ধরে খাবারের পর পেটের ওপরে জ্বালা। বাসায় রক্তচাপ ঠিক আছে।'),
      vitals: { bp: '134/86', pulse: 78, weight: 75 }, dx: T('Dyspepsia (acidity); high blood pressure controlled', 'ডিসপেপসিয়া (অ্যাসিডিটি); উচ্চ রক্তচাপ নিয়ন্ত্রিত'),
      meds: [AML(), m('Omeprazole', '20 mg', '1+0+1', 'before-meal', 14)],
      advice: [T('Avoid oily and spicy food and late dinners.', 'তেল-মসলাযুক্ত খাবার ও দেরিতে রাতের খাবার এড়িয়ে চলুন।')],
    }),
    scan('rah-23', P, '2022-07-19', {
      docType: 'prescription', image: '/images/records/scan-2022-prescription.jpg',
      ext: { name: T('Dr. Kamal Hossain', 'ডা. কামাল হোসেন'), title: 'MBBS, CCD (BIRDEM)', place: T('Private chamber, Kafrul', 'প্রাইভেট চেম্বার, কাফরুল') },
      title: T('Sore throat: given Co-amoxiclav', 'গলা ব্যথা: কো-অ্যামোক্সিক্লাভ দেওয়া হয়'),
      complaints: T('Sore throat and fever for 2 days.', '২ দিন ধরে গলা ব্যথা ও জ্বর।'),
      dx: T('Acute tonsillitis', 'অ্যাকিউট টনসিলাইটিস'),
      meds: [m('Co-amoxiclav', '625 mg', '1+1+1', 'after-meal', 7), m('Paracetamol', '500 mg', '1+1+1', 'as-needed', 5), m('Ambroxol', '15 mg/5 ml', '1+1+1', 'after-meal', 7, { note: T('2 teaspoons', '২ চা-চামচ') })],
      advice: [T('Warm salt-water gargle 3 times a day.', 'দিনে ৩ বার কুসুম গরম লবণ-পানিতে গার্গল।')],
      addedAt: '2025-06-20T21:16:00',
    }),
    note('rah-24', P, '2022-07-21', {
      kind: 'emergency', fac: 'HS-30011',
      ext: { name: T('Dr. Fahim Rahman', 'ডা. ফাহিম রহমান'), title: T('Emergency Medical Officer', 'জরুরি বিভাগের মেডিকেল অফিসার') },
      title: T('Emergency: allergic reaction to Co-amoxiclav', 'জরুরি বিভাগ: কো-অ্যামোক্সিক্লাভে অ্যালার্জি'),
      summary: T(
        'Hives all over the body and swelling of the lips 2 days after starting Co-amoxiclav. No breathing difficulty. BP 140/90, pulse 98, SpO₂ 98%.',
        'কো-অ্যামোক্সিক্লাভ শুরুর ২ দিন পর সারা শরীরে চাকা চাকা র‍্যাশ ও ঠোঁট ফোলা। শ্বাসকষ্ট নেই। রক্তচাপ ১৪০/৯০, পালস ৯৮, অক্সিজেন ৯৮%।',
      ),
      details: [
        T('Given injection chlorpheniramine and hydrocortisone; observed for 4 hours and settled.', 'ইনজেকশন ক্লোরফেনিরামিন ও হাইড্রোকর্টিসোন দেওয়া হয়; ৪ ঘণ্টা পর্যবেক্ষণে রেখে স্থিতিশীল।'),
        T('Co-amoxiclav stopped and replaced with Azithromycin for 3 days.', 'কো-অ্যামোক্সিক্লাভ বন্ধ করে ৩ দিনের অ্যাজিথ্রোমাইসিন দেওয়া হয়।'),
        T('Penicillin allergy confirmed. Advised to carry an allergy card.', 'পেনিসিলিন অ্যালার্জি নিশ্চিত। অ্যালার্জি কার্ড সাথে রাখার পরামর্শ।'),
      ],
      meds: [m('Azithromycin', '500 mg', '1+0+0', 'after-meal', 3), m('Fexofenadine', '120 mg', '1+0+1', 'after-meal', 5)],
    }),
    rx('rah-25', P, '2022-10-17', {
      doc: 'DR-10234', fac: 'HS-30011', title: T('Blood pressure follow-up after the allergic reaction', 'অ্যালার্জির পর রক্তচাপ ফলো-আপ'),
      complaints: T('Follow-up after the allergic reaction in July. Feeling well.', 'জুলাইয়ের অ্যালার্জির পর ফলো-আপ। ভালো আছেন।'),
      vitals: { bp: '136/88', pulse: 76, weight: 75 }, dx: T('High blood pressure: follow-up. Penicillin allergy confirmed (July 2022).', 'উচ্চ রক্তচাপ: ফলো-আপ। পেনিসিলিন অ্যালার্জি নিশ্চিত (জুলাই ২০২২)।'),
      meds: [AML()], advice: [T('Tell every doctor about your penicillin allergy.', 'প্রত্যেক ডাক্তারকে পেনিসিলিন অ্যালার্জির কথা জানাবেন।'), ...BP_ADVICE],
    }),
    lab('rah-26', P, '2023-02-20', { fac: 'HS-30152', by: SHIRIN, labNo: 'KD-23-02-0991', panels: [{ test: 'hba1c', results: { hba1c: 5.9 } }, { test: 'lipid', results: { tc: 215, ldl: 137, hdl: 40, tg: 180 } }] }),
    rx('rah-27', P, '2023-02-22', {
      doc: 'DR-10234', fac: 'HS-30011', title: T('Blood pressure not controlled: Losartan added', 'রক্তচাপ নিয়ন্ত্রণে নেই: লোসার্টান যোগ'),
      complaints: T('Routine follow-up. Home BP 145–150/90–95 for a month.', 'নিয়মিত ফলো-আপ। এক মাস ধরে বাসায় রক্তচাপ ১৪৫–১৫০/৯০–৯৫।'),
      vitals: { bp: '146/92', pulse: 82, weight: 75 }, dx: T('High blood pressure, not controlled on one medicine. Prediabetes (HbA1c 5.9%).', 'এক ওষুধে উচ্চ রক্তচাপ নিয়ন্ত্রণে নেই। প্রি-ডায়াবেটিস (HbA1c ৫.৯%)।'),
      meds: [AML(), LOS()],
      advice: [T('Cut sugar and sweets; ruti instead of rice at night.', 'চিনি ও মিষ্টি কমান; রাতে ভাতের বদলে রুটি।'), T('Walk 30 minutes a day.', 'প্রতিদিন ৩০ মিনিট হাঁটুন।')],
      tests: ['creatinine', 'electrolytes'],
    }),
    lab('rah-28', P, '2023-03-08', { fac: 'HS-30152', by: SHIRIN, labNo: 'KD-23-03-1520', panels: [{ test: 'creatinine', results: { creatinine: 0.95, egfr: 89 } }, { test: 'electrolytes', results: { na: 139, k: 4.3, cl: 102 } }] }),
    rx('rah-29', P, '2023-09-18', {
      doc: 'DR-10234', fac: 'HS-30011', title: T('Blood pressure controlled on two medicines', 'দুই ওষুধে রক্তচাপ নিয়ন্ত্রিত'),
      complaints: T('Follow-up. Home BP 128–135/80–85.', 'ফলো-আপ। বাসায় রক্তচাপ ১২৮–১৩৫/৮০–৮৫।'),
      vitals: { bp: '132/84', pulse: 74, weight: 74 }, dx: T('High blood pressure: controlled', 'উচ্চ রক্তচাপ: নিয়ন্ত্রিত'),
      meds: [AML(), LOS()], advice: BP_ADVICE,
    }),
    rx('rah-30', P, '2023-12-04', {
      doc: 'DR-10990', fac: 'HS-30176', title: T('Eye check: reading glasses', 'চোখ পরীক্ষা: পড়ার চশমা'),
      complaints: T('Difficulty reading small print; eyes tire in the evening.', 'ছোট লেখা পড়তে কষ্ট; সন্ধ্যায় চোখ ক্লান্ত হয়।'),
      vitals: null, dx: T('Presbyopia; grade I hypertensive retinopathy', 'প্রেসবায়োপিয়া; গ্রেড ১ হাইপারটেনসিভ রেটিনোপ্যাথি'),
      meds: [m('Carboxymethylcellulose 0.5% eye drops', '', '1+1+1', 'apply', 30, { note: T('1 drop in each eye', 'প্রতি চোখে ১ ফোঁটা') })],
      advice: [T('Reading glasses: +1.75 D for both eyes.', 'পড়ার চশমা: দুই চোখে +১.৭৫ ডি।'), T('Keep blood pressure controlled; it affects the eyes.', 'রক্তচাপ নিয়ন্ত্রণে রাখুন; এটা চোখের ক্ষতি করে।'), T('Eye check every year.', 'প্রতি বছর চোখ পরীক্ষা।')],
    }),
    lab('rah-31', P, '2024-03-11', { fac: 'HS-30152', by: SHIRIN, labNo: 'KD-24-03-0877', panels: [{ test: 'hba1c', results: { hba1c: 6.0 } }, { test: 'lipid', results: { tc: 224, ldl: 142, hdl: 39, tg: 186 } }] }),
    rx('rah-32', P, '2024-03-13', {
      doc: 'DR-10234', fac: 'HS-30011', title: T('High cholesterol: Atorvastatin started', 'উচ্চ কোলেস্টেরল: অ্যাটোরভাস্ট্যাটিন শুরু'),
      complaints: T('Routine follow-up with reports.', 'রিপোর্টসহ নিয়মিত ফলো-আপ।'),
      vitals: { bp: '134/86', pulse: 76, weight: 75 }, dx: T('High blood pressure (controlled). High LDL cholesterol (142 mg/dL). Prediabetes.', 'উচ্চ রক্তচাপ (নিয়ন্ত্রিত)। উচ্চ এলডিএল কোলেস্টেরল (১৪২ mg/dL)। প্রি-ডায়াবেটিস।'),
      meds: [AML(), LOS(), ATO()],
      advice: [T('Less oil and red meat; more vegetables and fish.', 'তেল ও লাল মাংস কম; শাকসবজি ও মাছ বেশি।'), T('Repeat the lipid profile in 3 months.', '৩ মাস পর আবার লিপিড প্রোফাইল।')],
      tests: ['lipid'],
    }),
    lab('rah-33', P, '2024-09-07', { fac: 'HS-30011', by: NODI_LAB, labNo: 'NG-24-09-30417', panels: [{ test: 'ns1', results: { ns1: 'Positive' } }, { test: 'cbc', results: { hb: 15.1, wbc: 3.2, plt: 98, hct: 44, neut: 52, lymph: 40, eos: 2, esr: 10 } }] }),
    rx('rah-34', P, '2024-09-07', {
      doc: 'DR-10234', fac: 'HS-30011', title: T('Dengue fever', 'ডেঙ্গু জ্বর'),
      complaints: T('High fever (103°F) for 2 days, severe body ache and pain behind the eyes.', '২ দিন ধরে তীব্র জ্বর (১০৩°F), প্রচণ্ড গা ব্যথা ও চোখের পেছনে ব্যথা।'),
      vitals: { bp: '118/76', pulse: 96, temp: 102.6, weight: 74 }, dx: T('Dengue fever (NS1 positive), day 2, no warning signs', 'ডেঙ্গু জ্বর (NS1 পজিটিভ), ২য় দিন, বিপদচিহ্ন নেই'),
      meds: [
        m('Paracetamol', '500 mg', '2+2+2', 'after-meal', 5, { note: T('Only if temperature is above 101°F', 'শুধু তাপমাত্রা ১০১°F-এর বেশি হলে') }),
        m('ORS', '', '1+1+1', 'as-needed', 5, { note: T('Plus 3 litres of fluids a day', 'সাথে দিনে ৩ লিটার তরল') }),
        AML({ note: T('Skip if BP is below 100/60 or you feel dizzy', 'রক্তচাপ ১০০/৬০-এর কম হলে বা মাথা ঘুরলে খাবেন না') }),
        LOS({ note: T('Skip if BP is below 100/60 or you feel dizzy', 'রক্তচাপ ১০০/৬০-এর কম হলে বা মাথা ঘুরলে খাবেন না') }),
        ATO(),
      ],
      advice: [T('Do NOT take ibuprofen, aspirin, diclofenac or any painkiller except paracetamol.', 'প্যারাসিটামল ছাড়া আইবুপ্রোফেন, অ্যাসপিরিন, ডাইক্লোফেনাকসহ কোনো ব্যথানাশক খাবেন না।'), T('CBC every day for 3 days.', '৩ দিন প্রতিদিন সিবিসি।'), T('Go to the emergency for stomach pain, vomiting, bleeding or severe weakness.', 'পেটে ব্যথা, বমি, রক্তপাত বা খুব দুর্বল লাগলে জরুরি বিভাগে যান।')],
      tests: ['cbc'],
    }),
    lab('rah-35', P, '2024-09-10', { fac: 'HS-30011', by: NODI_LAB, labNo: 'NG-24-09-30882', panels: [{ test: 'cbc', results: { hb: 15.6, wbc: 3.8, plt: 64, hct: 47, neut: 45, lymph: 46, eos: 2, esr: 8 } }] }),
    lab('rah-36', P, '2024-09-14', { fac: 'HS-30011', by: NODI_LAB, labNo: 'NG-24-09-31560', panels: [{ test: 'cbc', results: { hb: 14.4, wbc: 6.1, plt: 156, hct: 42, neut: 56, lymph: 36, eos: 3, esr: 10 } }] }),
    lab('rah-37', P, '2025-03-17', { fac: 'HS-30152', by: SHIRIN, labNo: 'KD-25-03-1033', panels: [{ test: 'hba1c', results: { hba1c: 6.0 } }, { test: 'lipid', results: { tc: 196, ldl: 118, hdl: 41, tg: 160 } }] }),
    rx('rah-38', P, '2025-03-19', {
      doc: 'DR-10234', fac: 'HS-30011', title: T('Cholesterol improving on Atorvastatin', 'অ্যাটোরভাস্ট্যাটিনে কোলেস্টেরল কমছে'),
      complaints: T('Follow-up with reports.', 'রিপোর্টসহ ফলো-আপ।'),
      vitals: { bp: '130/82', pulse: 74, weight: 74 }, dx: T('High blood pressure (controlled). LDL better on Atorvastatin (118 mg/dL).', 'উচ্চ রক্তচাপ (নিয়ন্ত্রিত)। অ্যাটোরভাস্ট্যাটিনে এলডিএল ভালো (১১৮ mg/dL)।'),
      meds: [AML(), LOS(), ATO()], advice: BP_ADVICE,
    }),
    rx('rah-39', P, '2025-08-04', {
      src: 'doctor', doc: 'DR-10234', fac: 'HS-30011', title: T('Palpitations: tests advised', 'বুক ধড়ফড়: পরীক্ষার পরামর্শ'),
      complaints: T('Fast heartbeat for a few seconds at a time, mostly after tea, for a month. No chest pain.', 'এক মাস ধরে মাঝে মাঝে কয়েক সেকেন্ড বুক ধড়ফড়, বেশিরভাগ চা খাওয়ার পর। বুকে ব্যথা নেই।'),
      vitals: { bp: '138/86', pulse: 88, weight: 75 }, dx: T('Palpitations, likely from caffeine; check thyroid and potassium', 'বুক ধড়ফড়, সম্ভবত ক্যাফেইনের কারণে; থাইরয়েড ও পটাশিয়াম পরীক্ষা'),
      meds: [AML(), LOS(), ATO()],
      advice: [T('No more than 2 cups of tea a day; none after evening.', 'দিনে ২ কাপের বেশি চা নয়; সন্ধ্যার পর নয়।'), T('If palpitations last more than a few minutes or come with chest pain, go to the emergency.', 'কয়েক মিনিটের বেশি ধড়ফড় করলে বা বুকে ব্যথা হলে জরুরি বিভাগে যান।')],
      tests: ['tsh', 'electrolytes', 'creatinine'], addedAt: '2025-08-04T19:12:00',
    }),
    lab('rah-40', P, '2025-08-04', {
      src: 'lab', fac: 'HS-30152', by: SHIRIN, labNo: 'KD-25-08-2264', addedAt: '2025-08-04T21:40:00',
      panels: [{ test: 'tsh', results: { tsh: 2.1 } }, { test: 'electrolytes', results: { na: 138, k: 4.4, cl: 101 } }, { test: 'creatinine', results: { creatinine: 1.0, egfr: 84 } }],
    }),
    vac('rah-41', P, '2025-11-02', { src: 'hospital', fac: 'HS-30011', title: T('Flu vaccine', 'ফ্লু টিকা'), vaccine: T('Influenza (seasonal)', 'ইনফ্লুয়েঞ্জা (মৌসুমি)'), dose: T('Yearly dose', 'বাৎসরিক ডোজ'), nextDue: '2026-11-02', batch: 'FLU25-118' }),
    lab('rah-42', P, '2026-03-12', { src: 'lab', fac: 'HS-30152', by: SHIRIN, labNo: 'KD-26-03-0712', panels: [{ test: 'hba1c', results: { hba1c: 6.1 } }], addedAt: '2026-03-12T18:20:00' }),
    lab('rah-43', P, '2026-07-20', { src: 'lab', fac: 'HS-30152', by: SHIRIN, labNo: 'KD-26-07-1890', panels: [{ test: 'vitd', results: { vitd: 18 } }], addedAt: '2026-07-20T20:05:00' }),
    rx('rah-44', P, '2026-07-22', {
      src: 'doctor', doc: 'DR-10234', fac: 'HS-30011', title: T('Low vitamin D: supplement started', 'ভিটামিন ডি কম: সাপ্লিমেন্ট শুরু'),
      complaints: T('Tiredness and aches in the legs and back for 2 months.', '২ মাস ধরে ক্লান্তি এবং পা ও কোমরে ব্যথা।'),
      vitals: { bp: '134/84', pulse: 76, weight: 75 }, dx: T('Vitamin D deficiency (18 ng/mL). High blood pressure: controlled.', 'ভিটামিন ডি-এর ঘাটতি (১৮ ng/mL)। উচ্চ রক্তচাপ: নিয়ন্ত্রিত।'),
      meds: [m('Cholecalciferol', '40,000 IU', '1 cap', 'weekly', 56), AML(), LOS(), ATO()],
      advice: [T('15–20 minutes of morning sun on the arms and face.', 'সকালের রোদে হাত ও মুখে ১৫–২০ মিনিট।'), T('Recheck vitamin D after 3 months.', '৩ মাস পর আবার ভিটামিন ডি পরীক্ষা।')],
      tests: ['vitd'], addedAt: '2026-07-22T19:48:00',
    }),
    img('rah-45', P, '2026-11-28', {
      src: 'doctor', doc: 'DR-10871', fac: 'HS-30002', test: 'ecg', title: T('ECG: palpitation check', 'ইসিজি: বুক ধড়ফড়ের পরীক্ষা'), ecg: { rate: 72, pattern: 'normal' },
      findings: [T('Sinus rhythm, 72 per minute', 'সাইনাস রিদম, মিনিটে ৭২'), T('Normal axis', 'স্বাভাবিক অক্ষ'), T('No ST–T changes', 'এসটি-টি পরিবর্তন নেই'), T('No signs of left ventricular hypertrophy', 'বাম নিলয় বড় হওয়ার লক্ষণ নেই')],
      impression: T('Normal ECG', 'স্বাভাবিক ইসিজি'),
      note: T('Seen for palpitations; no arrhythmia found. Echo only if symptoms come back.', 'বুক ধড়ফড়ের জন্য দেখা হয়েছে; অনিয়মিত হৃৎস্পন্দন পাওয়া যায়নি। উপসর্গ ফিরে এলে তবেই ইকো।'),
      addedAt: '2026-11-28T16:25:00',
    }),
    lab('rah-46', P, '2026-12-11', { src: 'lab', fac: 'HS-30152', by: SHIRIN, labNo: 'KD-26-12-4471', panels: [{ test: 'lipid', results: { tc: 221, ldl: 138, hdl: 39, tg: 192 } }], addedAt: '2026-12-11T12:41:00' }),
    rx('rah-47', P, '2026-12-11', {
      src: 'doctor', doc: 'DR-10234', fac: 'HS-30011', title: T('High blood pressure: follow-up', 'উচ্চ রক্তচাপ: ফলো-আপ'),
      complaints: T('Routine follow-up with the lipid report. Home BP 130–140/84–88.', 'লিপিড রিপোর্টসহ নিয়মিত ফলো-আপ। বাসায় রক্তচাপ ১৩০–১৪০/৮৪–৮৮।'),
      vitals: { bp: '136/86', pulse: 78, weight: 74 }, dx: T('High blood pressure: follow-up', 'উচ্চ রক্তচাপ: ফলো-আপ'),
      meds: [AML(), LOS(), ATO()],
      advice: [T('Less salt.', 'লবণ কম খাবেন।'), T('Walk 30 minutes a day.', 'প্রতিদিন ৩০ মিনিট হাঁটবেন।'), T('Check blood pressure twice a week.', 'সপ্তাহে দুবার রক্তচাপ মাপবেন।')],
      followUp: '2027-01-10', addedAt: '2026-12-11T18:05:00',
    }),
  ]
}

function familyRecords() {
  const S = 'VR-2051-0342'
  const A = 'VR-3317-2208'
  const K = 'VR-1092-7741'
  const LEVO = (strength) => m('Levothyroxine', strength, '1+0+0', 'empty-stomach', 90, { ongoing: true, note: T('30 minutes before breakfast', 'নাশতার ৩০ মিনিট আগে') })
  const KARIM_MEDS = [
    m('Metformin', '500 mg', '1+0+1', 'after-meal', 30, { ongoing: true }),
    m('Gliclazide', '30 mg MR', '1+0+0', 'before-meal', 30, { ongoing: true }),
    AML(),
    m('Tamsulosin', '0.4 mg', '0+0+1', 'after-dinner', 30, { ongoing: true }),
  ]
  const EPI = (id, date, title, vaccine, dose) => vac(id, A, date, { fac: 'HS-30011', title, vaccine, dose })
  return [
    lab('sal-01', S, '2019-05-11', { fac: 'HS-30152', by: SHIRIN, panels: [{ test: 'tsh', results: { tsh: 8.9 } }] }),
    rx('sal-02', S, '2019-05-13', {
      doc: 'DR-11655', fac: 'HS-30405', title: T('Underactive thyroid', 'থাইরয়েড হরমোন কম'),
      complaints: T('Tiredness, weight gain and feeling cold for 6 months.', '৬ মাস ধরে ক্লান্তি, ওজন বাড়া ও শীত লাগা।'),
      vitals: { bp: '118/76', pulse: 64, weight: 63 }, dx: T('Hypothyroidism', 'হাইপোথাইরয়েডিজম'),
      meds: [LEVO('25 mcg')], advice: [T('Take on an empty stomach, 30 minutes before breakfast.', 'খালি পেটে, নাশতার ৩০ মিনিট আগে খাবেন।')], tests: ['tsh'],
    }),
    lab('sal-03', S, '2020-01-20', { fac: 'HS-30152', by: SHIRIN, panels: [{ test: 'tsh', results: { tsh: 5.1 } }] }),
    rx('sal-04', S, '2020-01-22', { doc: 'DR-11655', fac: 'HS-30405', title: T('Thyroid dose increased', 'থাইরয়েডের ডোজ বাড়ানো'), dx: T('Hypothyroidism: dose adjusted', 'হাইপোথাইরয়েডিজম: ডোজ পরিবর্তন'), vitals: { bp: '120/78', weight: 62 }, meds: [LEVO('50 mcg')], advice: [T('TSH every 6 months.', 'প্রতি ৬ মাসে টিএসএইচ।')] }),
    lab('sal-05', S, '2023-06-05', { fac: 'HS-30152', by: SHIRIN, panels: [{ test: 'tsh', results: { tsh: 2.4 } }] }),
    lab('sal-06', S, '2025-11-18', { src: 'lab', fac: 'HS-30152', by: SHIRIN, panels: [{ test: 'tsh', results: { tsh: 3.2 } }] }),
    rx('sal-07', S, '2025-11-20', { src: 'doctor', doc: 'DR-11655', fac: 'HS-30405', title: T('Thyroid follow-up', 'থাইরয়েড ফলো-আপ'), dx: T('Hypothyroidism: well controlled', 'হাইপোথাইরয়েডিজম: ভালো নিয়ন্ত্রণে'), vitals: { bp: '122/78', weight: 61 }, meds: [LEVO('50 mcg')], advice: [T('Repeat TSH in 6 months (May 2026).', '৬ মাস পর (মে ২০২৬) আবার টিএসএইচ।')], tests: ['tsh'], followUp: '2026-05-20' }),

    EPI('ay-01', '2018-05-14', T('BCG vaccine at birth', 'জন্মের সময় বিসিজি টিকা'), T('BCG (tuberculosis)', 'বিসিজি (যক্ষ্মা)'), T('Birth dose', 'জন্মকালীন ডোজ')),
    EPI('ay-02', '2018-06-25', T('Pentavalent, PCV and OPV, dose 1', 'পেন্টাভ্যালেন্ট, পিসিভি ও ওপিভি, ১ম ডোজ'), T('Pentavalent + PCV + OPV', 'পেন্টাভ্যালেন্ট + পিসিভি + ওপিভি'), T('Dose 1 (6 weeks)', '১ম ডোজ (৬ সপ্তাহ)')),
    EPI('ay-03', '2018-08-06', T('Pentavalent, PCV and OPV, dose 2', 'পেন্টাভ্যালেন্ট, পিসিভি ও ওপিভি, ২য় ডোজ'), T('Pentavalent + PCV + OPV', 'পেন্টাভ্যালেন্ট + পিসিভি + ওপিভি'), T('Dose 2 (10 weeks)', '২য় ডোজ (১০ সপ্তাহ)')),
    EPI('ay-04', '2018-09-17', T('Pentavalent, PCV, OPV and IPV, dose 3', 'পেন্টাভ্যালেন্ট, পিসিভি, ওপিভি ও আইপিভি, ৩য় ডোজ'), T('Pentavalent + PCV + OPV + IPV', 'পেন্টাভ্যালেন্ট + পিসিভি + ওপিভি + আইপিভি'), T('Dose 3 (14 weeks)', '৩য় ডোজ (১৪ সপ্তাহ)')),
    EPI('ay-05', '2019-02-14', T('Measles-rubella vaccine, dose 1', 'হাম-রুবেলা টিকা, ১ম ডোজ'), T('Measles-Rubella (MR)', 'হাম-রুবেলা (এমআর)'), T('Dose 1 (9 months)', '১ম ডোজ (৯ মাস)')),
    EPI('ay-06', '2019-08-14', T('Measles-rubella vaccine, dose 2', 'হাম-রুবেলা টিকা, ২য় ডোজ'), T('Measles-Rubella (MR)', 'হাম-রুবেলা (এমআর)'), T('Dose 2 (15 months)', '২য় ডোজ (১৫ মাস)')),
    vac('ay-07', A, '2023-12-09', { fac: 'HS-30011', doc: 'DR-11402', title: T('Typhoid vaccine', 'টাইফয়েড টিকা'), vaccine: T('Typhoid (Vi polysaccharide)', 'টাইফয়েড (ভিআই পলিস্যাকারাইড)'), dose: T('Booster every 3 years', 'প্রতি ৩ বছরে বুস্টার'), nextDue: '2026-12-09', batch: 'TY23-0612' }),
    rx('ay-08', A, '2025-03-04', {
      doc: 'DR-11402', fac: 'HS-30011', title: T('Cough and cold', 'সর্দি-কাশি'),
      complaints: T('Cough and runny nose for 4 days; no fever now.', '৪ দিন ধরে কাশি ও নাক দিয়ে পানি; এখন জ্বর নেই।'),
      vitals: { weight: 21, temp: 98.6 }, dx: T('Common cold (viral)', 'সাধারণ সর্দি (ভাইরাল)'),
      meds: [m('Cetirizine', '5 mg/5 ml', '0+0+1', 'after-dinner', 5, { note: T('1 teaspoon', '১ চা-চামচ') }), m('Paracetamol', '120 mg/5 ml', '1+1+1', 'as-needed', 3, { note: T('2 teaspoons if fever', 'জ্বর হলে ২ চা-চামচ') })],
      advice: [T('Honey in warm water; saline nose drops.', 'কুসুম গরম পানিতে মধু; নাকে স্যালাইন ড্রপ।')],
    }),
    rx('ay-09', A, '2026-11-02', {
      src: 'doctor', doc: 'DR-11402', fac: 'HS-30011', title: T('Viral fever', 'ভাইরাল জ্বর'),
      complaints: T('Fever for 1 day (101°F); eating less.', '১ দিন ধরে জ্বর (১০১°F); কম খাচ্ছে।'),
      vitals: { weight: 24, temp: 101.2 }, dx: T('Viral fever', 'ভাইরাল জ্বর'),
      meds: [m('Paracetamol', '120 mg/5 ml', '1+1+1+1', 'as-needed', 3, { note: T('12 ml (2½ teaspoons) if fever', 'জ্বর হলে ১২ মিলি (আড়াই চা-চামচ)') })],
      advice: [T('Plenty of fluids; sponge with normal-temperature water.', 'প্রচুর তরল; স্বাভাবিক তাপমাত্রার পানিতে গা মুছে দিন।'), T('Typhoid vaccine booster is due in December 2026.', 'ডিসেম্বর ২০২৬-এ টাইফয়েড টিকার বুস্টার।')],
      addedAt: '2026-11-02T11:00:00',
    }),

    lab('ab-01', K, '2024-11-12', { fac: 'HS-30152', by: SHIRIN, panels: [{ test: 'hba1c', results: { hba1c: 7.4 } }, { test: 'creatinine', results: { creatinine: 1.2, egfr: 58 } }] }),
    rx('ab-02', K, '2024-11-14', { doc: 'DR-11655', fac: 'HS-30405', title: T('Diabetes, BP and prostate', 'ডায়াবেটিস, রক্তচাপ ও প্রোস্টেট'), dx: T('Type 2 diabetes; high blood pressure; enlarged prostate; CKD stage 3a', 'টাইপ ২ ডায়াবেটিস; উচ্চ রক্তচাপ; প্রোস্টেট বড়; সিকেডি স্টেজ ৩এ'), vitals: { bp: '142/84', pulse: 72, weight: 64 }, meds: KARIM_MEDS, advice: [T('Avoid painkillers like ibuprofen; they harm the kidneys.', 'আইবুপ্রোফেনের মতো ব্যথানাশক এড়িয়ে চলুন; কিডনির ক্ষতি করে।')] }),
    lab('ab-03', K, '2025-10-06', { src: 'lab', fac: 'HS-30152', by: SHIRIN, panels: [{ test: 'hba1c', results: { hba1c: 7.1 } }, { test: 'creatinine', results: { creatinine: 1.25, egfr: 55 } }] }),
    rx('ab-04', K, '2025-10-08', { src: 'doctor', doc: 'DR-11655', fac: 'HS-30405', title: T('Diabetes follow-up', 'ডায়াবেটিস ফলো-আপ'), dx: T('Type 2 diabetes: improving', 'টাইপ ২ ডায়াবেটিস: উন্নতি হচ্ছে'), vitals: { bp: '138/82', weight: 63 }, meds: KARIM_MEDS, advice: [T('Check blood sugar at home 3 times a week.', 'সপ্তাহে ৩ বার বাসায় সুগার মাপুন।')] }),
    lab('ab-05', K, '2026-09-15', { src: 'lab', fac: 'HS-30152', by: SHIRIN, panels: [{ test: 'hba1c', results: { hba1c: 7.0 } }, { test: 'creatinine', results: { creatinine: 1.22, egfr: 56 } }] }),
    rx('ab-06', K, '2026-09-17', { src: 'doctor', doc: 'DR-11655', fac: 'HS-30405', title: T('Diabetes follow-up', 'ডায়াবেটিস ফলো-আপ'), dx: T('Type 2 diabetes; BP controlled', 'টাইপ ২ ডায়াবেটিস; রক্তচাপ নিয়ন্ত্রিত'), vitals: { bp: '134/80', weight: 63 }, meds: KARIM_MEDS, followUp: '2027-03-17' }),
  ]
}

function otherPatientRecords(today) {
  return [
    lab('mit-01', 'VR-4410-0915', '2025-09-10', { src: 'lab', fac: 'HS-30198', panels: [{ test: 'cbc', results: { hb: 9.8, wbc: 6.4, plt: 310, hct: 31, neut: 60, lymph: 32, eos: 3, esr: 22 } }] }),
    rx('mit-02', 'VR-4410-0915', '2025-09-12', {
      src: 'doctor', doc: 'DR-10234', fac: 'HS-30011', title: T('Iron-deficiency anaemia', 'আয়রন-ঘাটতিজনিত রক্তস্বল্পতা'),
      complaints: T('Tiredness, dizziness on standing, heavy periods.', 'ক্লান্তি, দাঁড়ালে মাথা ঘোরা, অতিরিক্ত মাসিক।'),
      vitals: { bp: '104/68', pulse: 92, weight: 52 }, dx: T('Iron-deficiency anaemia (Hb 9.8 g/dL)', 'আয়রন-ঘাটতিজনিত রক্তস্বল্পতা (Hb ৯.৮ g/dL)'),
      meds: [m('Ferrous sulphate', '200 mg', '1+0+1', 'after-meal', 90), m('Folic acid', '5 mg', '1+0+0', 'after-breakfast', 90)],
      advice: [T('Eat red spinach, eggs, liver and dates.', 'লাল শাক, ডিম, কলিজা ও খেজুর খাবেন।'), T('See a gynaecologist about heavy periods.', 'অতিরিক্ত মাসিকের জন্য গাইনি ডাক্তার দেখান।')], tests: ['cbc'],
    }),
    lab('mit-03', 'VR-4410-0915', '2025-12-15', { src: 'lab', fac: 'HS-30198', panels: [{ test: 'cbc', results: { hb: 11.4, wbc: 6.9, plt: 288, hct: 35, neut: 58, lymph: 34, eos: 3, esr: 16 } }] }),
    lab('mit-04', 'VR-4410-0915', today, { src: 'lab', fac: 'HS-30152', by: SHIRIN, labNo: 'KD-26-12-4702', panels: [{ test: 'cbc', results: { hb: 13.1, wbc: 7.0, plt: 276, hct: 39, neut: 57, lymph: 35, eos: 3, esr: 12 } }] }),
    lab('hab-01', 'VR-0873-6624', '2026-06-03', { src: 'lab', fac: 'HS-30264', panels: [{ test: 'hba1c', results: { hba1c: 7.8 } }, { test: 'fbs', results: { fbs: 8.4 } }] }),
    rx('hab-02', 'VR-0873-6624', '2026-06-05', { src: 'doctor', doc: 'DR-11655', fac: 'HS-30405', title: T('Type 2 diabetes: diagnosed', 'টাইপ ২ ডায়াবেটিস: শনাক্ত'), dx: T('Type 2 diabetes (HbA1c 7.8%)', 'টাইপ ২ ডায়াবেটিস (HbA1c ৭.৮%)'), vitals: { bp: '128/84', weight: 82 }, meds: [m('Metformin', '500 mg', '1+0+1', 'after-meal', 90, { ongoing: true })], advice: [T('Lose 5 kg in 6 months; walk daily.', '৬ মাসে ৫ কেজি ওজন কমান; প্রতিদিন হাঁটুন।')], tests: ['hba1c', 'tsh'] }),
    rx('naf-01', 'VR-5520-1408', '2026-02-11', { src: 'doctor', doc: 'DR-10234', fac: 'HS-30011', title: T('Asthma review', 'হাঁপানি পর্যালোচনা'), dx: T('Asthma: partly controlled', 'হাঁপানি: আংশিক নিয়ন্ত্রিত'), vitals: { bp: '110/70', pulse: 84, weight: 54 }, meds: [m('Salbutamol', '100 mcg', '2 puffs', 'as-needed', 90, { ongoing: true }), m('Montelukast', '10 mg', '0+0+1', 'at-night', 90, { ongoing: true })], advice: [T('Avoid dust and smoke; keep the inhaler with you.', 'ধুলা-ধোঁয়া এড়িয়ে চলুন; ইনহেলার সাথে রাখুন।')] }),
    lab('jah-01', 'VR-7782-3051', '2026-10-20', { src: 'lab', fac: 'HS-30152', by: SHIRIN, panels: [{ test: 'creatinine', results: { creatinine: 1.6, egfr: 46 } }, { test: 'electrolytes', results: { na: 137, k: 5.0, cl: 103 } }] }),
    rx('jah-02', 'VR-7782-3051', '2026-10-22', { src: 'doctor', doc: 'DR-10234', fac: 'HS-30011', title: T('Kidney function reduced', 'কিডনির কার্যক্ষমতা কম'), dx: T('High blood pressure; CKD stage 3a (eGFR 46)', 'উচ্চ রক্তচাপ; সিকেডি স্টেজ ৩এ (eGFR ৪৬)'), vitals: { bp: '144/90', pulse: 78, weight: 77 }, meds: [m('Telmisartan', '40 mg', '1+0+0', 'after-breakfast', 30, { ongoing: true }), AML()], advice: [T('Never take painkillers like ibuprofen or diclofenac.', 'আইবুপ্রোফেন বা ডাইক্লোফেনাকের মতো ব্যথানাশক কখনো খাবেন না।'), T('Less salt; drink water normally.', 'লবণ কম; স্বাভাবিক পরিমাণে পানি।')], tests: ['creatinine', 'electrolytes'] }),
  ]
}

// ---------------------------------------------------------------------------
// Today: doctor's queue, lab work list, notifications
// ---------------------------------------------------------------------------
function todaySeed(now) {
  const ago = (mins) => new Date(now - mins * MIN).toISOString()
  const q = (serial, en, bn, age, sex, reasonEn, reasonBn, status, patientId = null) => ({
    serial, name: T(en, bn), age, sex, reason: T(reasonEn, reasonBn), status, patientId,
    booked: `${String(17 + Math.floor((serial - 1) * 15 / 60)).padStart(2, '0')}:${String(((serial - 1) * 15) % 60).padStart(2, '0')}`,
  })
  const queue = {
    'DR-10234': {
      date: isoDate(now), serving: 6,
      items: [
        q(1, 'Shahana Parvin', 'শাহানা পারভীন', 41, 'F', 'Follow-up: thyroid', 'ফলো-আপ: থাইরয়েড', 'done'),
        q(2, 'Kamrul Hasan', 'কামরুল হাসান', 52, 'M', 'Burning after meals', 'খাবারের পর জ্বালাপোড়া', 'done'),
        q(3, 'Rokeya Khatun', 'রোকেয়া খাতুন', 67, 'F', 'BP check', 'রক্তচাপ পরীক্ষা', 'done'),
        q(4, 'Tanjim Ahmed', 'তানজিম আহমেদ', 29, 'M', 'Fever for 3 days', '৩ দিন ধরে জ্বর', 'done'),
        q(5, 'Sharmin Sultana', 'শারমিন সুলতানা', 35, 'F', 'Headache', 'মাথাব্যথা', 'done'),
        q(6, 'Abdur Rouf', 'আব্দুর রউফ', 58, 'M', 'Diabetes review', 'ডায়াবেটিস পর্যালোচনা', 'serving'),
        q(7, 'Mithila Sarker', 'মিথিলা সরকার', 34, 'F', 'Follow-up: anaemia', 'ফলো-আপ: রক্তস্বল্পতা', 'waiting', 'VR-4410-0915'),
        q(8, 'Shahidul Islam', 'শহিদুল ইসলাম', 45, 'M', 'Back pain', 'কোমর ব্যথা', 'waiting'),
        q(9, 'Rahim Uddin', 'রহিম উদ্দিন', 58, 'M', 'Fever & sore throat for 2 days', '২ দিন ধরে জ্বর ও গলা ব্যথা', 'waiting', 'VR-2049-1187'),
        q(10, 'Nafisa Islam', 'নাফিসা ইসলাম', 26, 'F', 'Wheezing at night', 'রাতে শ্বাসকষ্ট', 'waiting', 'VR-5520-1408'),
        q(11, 'Jahangir Alam', 'জাহাঙ্গীর আলম', 63, 'M', 'BP review; knee pain', 'রক্তচাপ পর্যালোচনা; হাঁটু ব্যথা', 'waiting', 'VR-7782-3051'),
        q(12, 'Farhana Yasmin', 'ফারহানা ইয়াসমিন', 31, 'F', 'Follow-up', 'ফলো-আপ', 'waiting'),
        q(13, 'Mostafizur Rahman', 'মোস্তাফিজুর রহমান', 49, 'M', 'High sugar', 'সুগার বেশি', 'waiting'),
        q(14, 'Nazma Begum', 'নাজমা বেগম', 55, 'F', 'Joint pain', 'জয়েন্টে ব্যথা', 'waiting'),
      ],
    },
  }

  const uploads = [
    { id: 'up-01', facilityId: 'HS-30152', patientId: 'VR-2049-1187', tests: ['lipid'], status: 'delivered', sampleAt: '2026-12-11T08:20:00', deliveredAt: '2026-12-11T12:41:00', recordId: 'rah-46' },
    { id: 'up-02', facilityId: 'HS-30152', patientId: 'VR-4410-0915', tests: ['cbc'], status: 'delivered', sampleAt: ago(5 * 60), deliveredAt: ago(3 * 60 + 10), recordId: 'mit-04' },
    { id: 'up-03', facilityId: 'HS-30152', patientId: 'VR-0873-6624', tests: ['tsh'], status: 'waiting', sampleAt: ago(4 * 60) },
    { id: 'up-04', facilityId: 'HS-30152', patientId: 'VR-7782-3051', tests: ['creatinine', 'electrolytes'], status: 'waiting', sampleAt: ago(2 * 60) },
    { id: 'up-05', facilityId: 'HS-30152', patientId: null, walkIn: T('Rokeya Khatun (not on Viora)', 'রোকেয়া খাতুন (ভায়োরায় নেই)'), tests: ['cbc'], status: 'printed', sampleAt: ago(6 * 60), deliveredAt: ago(5 * 60) },
  ]

  const n = (id, to, mins, icon, title, body, link, read = false, at = null) => ({ id, to, at: at || ago(mins), icon, title, body, link, read })
  const notifications = [
    n('n-01', 'patient:VR-2049-1187', 50, 'booking', T('Serial confirmed: #9 today', 'সিরিয়াল নিশ্চিত: আজ #৯'), T('Dr. Nusrat Jahan, Nodi General Hospital, Room 204. Around 7:00 PM.', 'ডা. নুসরাত জাহান, নদী জেনারেল হাসপাতাল, কক্ষ ২০৪। আনুমানিক সন্ধ্যা ৭:০০।'), '/me'),
    n('n-02', 'patient:VR-2049-1187', 3 * 60, 'reminder', T('Ayesha’s typhoid booster is due', 'আয়েশার টাইফয়েড বুস্টারের সময় হয়েছে'), T('Due on 9 Dec 2026, three years after the last dose.', 'শেষ ডোজের ৩ বছর পর, ৯ ডিসেম্বর ২০২৬।'), '/records?member=VR-3317-2208'),
    n('n-03', 'patient:VR-2049-1187', 2 * 24 * 60, 'reminder', T('Salma’s thyroid test is overdue', 'সালমার থাইরয়েড পরীক্ষার সময় পেরিয়ে গেছে'), T('TSH was due in May 2026.', 'মে ২০২৬-এ টিএসএইচ করার কথা ছিল।'), '/records?member=VR-2051-0342'),
    n('n-04', 'patient:VR-2049-1187', 0, 'rx', T('New prescription from Dr. Nusrat Jahan', 'ডা. নুসরাত জাহানের নতুন প্রেসক্রিপশন'), T('High blood pressure follow-up. Next visit 10 Jan 2027.', 'উচ্চ রক্তচাপ ফলো-আপ। পরের ভিজিট ১০ জানুয়ারি ২০২৭।'), '/records/rah-47', true, '2026-12-11T18:06:00'),
    n('n-05', 'patient:VR-2049-1187', 0, 'lab', T('Lipid profile from Kashful Diagnostics', 'কাশফুল ডায়াগনস্টিকস থেকে লিপিড প্রোফাইল'), T('LDL 138 mg/dL, above the target. Ask your doctor at the next visit.', 'এলডিএল ১৩৮ mg/dL, লক্ষ্যের বেশি। পরের ভিজিটে ডাক্তারকে জিজ্ঞেস করুন।'), '/records/rah-46', true, '2026-12-11T12:42:00'),
    n('n-06', 'patient:VR-2049-1187', 0, 'access', T('Dr. Tanvir Hasan viewed your record', 'ডা. তানভীর হাসান আপনার রেকর্ড দেখেছেন'), T('22 minutes, with the code you shared.', '২২ মিনিট, আপনার দেওয়া কোড দিয়ে।'), '/share', true, '2026-11-28T16:33:00'),

    n('n-11', 'doctor:DR-10234', 12, 'access', T('Mithila Sarker shared her record with you', 'মিথিলা সরকার আপনার সাথে রেকর্ড শেয়ার করেছেন'), T('Full record for 4 hours.', '৪ ঘণ্টার জন্য পুরো রেকর্ড।'), '/chart/VR-4410-0915'),
    n('n-12', 'doctor:DR-10234', 23 * 60, 'booking', T('Rahim Uddin booked serial #9 for today', 'রহিম উদ্দিন আজকের জন্য #৯ সিরিয়াল নিয়েছেন'), T('Fever & sore throat for 2 days.', '২ দিন ধরে জ্বর ও গলা ব্যথা।'), '/doctor'),

    n('n-21', 'facility:HS-30152', 4 * 60, 'upload', T('2 samples are waiting for results', '২টি নমুনার রিপোর্ট বাকি'), T('Habibur Rahman (TSH), Jahangir Alam (creatinine, electrolytes).', 'হাবিবুর রহমান (টিএসএইচ), জাহাঙ্গীর আলম (ক্রিয়েটিনিন, ইলেক্ট্রোলাইট)।'), '/lab'),
  ]

  const appointments = [
    { id: 'ap-01', patientId: 'VR-2049-1187', kind: 'doctor', doctorId: 'DR-10234', facilityId: 'HS-30011', date: isoDate(now), time: '19:00', serial: 9, reason: T('Fever & sore throat for 2 days', '২ দিন ধরে জ্বর ও গলা ব্যথা'), status: 'booked', createdAt: ago(23 * 60) },
    { id: 'ap-02', patientId: 'VR-2049-1187', kind: 'doctor', doctorId: 'DR-10234', facilityId: 'HS-30011', date: '2027-01-10', time: '17:30', serial: null, reason: T('Blood pressure follow-up', 'রক্তচাপ ফলো-আপ'), status: 'planned', createdAt: '2026-12-11T18:05:00' },
  ]

  return { queue, uploads, notifications, appointments }
}

// Two antibiotic courses in the last three months, relative to today so the
// repeat-antibiotic alert works whenever the demo is shown.
function recentAntibiotics(now) {
  const back = (days) => isoDate(now - days * 24 * HOUR)
  const P = 'VR-2049-1187'
  return [
    rx('rah-ab1', P, back(64), {
      src: 'doctor', doc: 'DR-10871', fac: 'HS-30011', title: T('Chest infection', 'বুকে সংক্রমণ'), dx: T('Lower respiratory tract infection', 'শ্বাসনালীর নিচের অংশে সংক্রমণ'),
      complaints: T('Cough with yellow phlegm for 5 days.', '৫ দিন ধরে হলুদ কফসহ কাশি।'), vitals: { bp: '138/86', pulse: 88, temp: 100.4 },
      meds: [m('Doxycycline', '100 mg', '1+0+1', 'after-meal', 7)], advice: [T('Finish the full course.', 'পুরো কোর্স শেষ করুন।')], tests: [],
    }),
    rx('rah-ab2', P, back(30), {
      src: 'doctor', doc: 'DR-10871', fac: 'HS-30011', title: T('Urine infection', 'প্রস্রাবে সংক্রমণ'), dx: T('Urinary tract infection', 'মূত্রনালির সংক্রমণ'),
      complaints: T('Burning while passing urine.', 'প্রস্রাবে জ্বালাপোড়া।'), vitals: { bp: '136/84', pulse: 80 },
      meds: [m('Ciprofloxacin', '500 mg', '1+0+1', 'after-meal', 5)], advice: [T('Drink plenty of water.', 'প্রচুর পানি পান করুন।')], tests: [],
    }),
  ]
}

function careSeed(now) {
  const ago = (mins) => new Date(now - mins * MIN).toISOString()
  return {
    assistants: [{ id: 'AS-10234', name: T('Sumon Ali', 'সুমন আলী'), doctorId: 'DR-10234', phone: '01711-440218' }],
    admins: [{ id: 'AD-10001', name: T('Viora Admin', 'ভায়োরা অ্যাডমিন') }],
    applications: [
      { id: 'app-01', kind: 'doctor', at: ago(5 * 60), status: 'pending', name: T('Dr. Farhan Siddique', 'ডা. ফারহান সিদ্দিক'), license: 'A-63914', specialty: 'medicine', degrees: 'MBBS, FCPS (Part 1)', facilityId: 'HS-30087', fee: '700', password: 'doctor123' },
      { id: 'app-02', kind: 'facility', at: ago(28 * 60), status: 'pending', name: T('Shyamoli Care Lab', 'শ্যামলী কেয়ার ল্যাব'), license: 'HSM-104482', type: 'diagnostic', phone: '01799-104482', area: 'mirpur', address: T('Ring Road, Shyamoli, Dhaka', 'রিং রোড, শ্যামলী, ঢাকা'), lat: 23.7746, lng: 90.3657, password: 'hospital123' },
    ],
    corrections: [
      { id: 'cor-01', patientId: 'VR-4410-0915', recordId: 'mit-02', to: { kind: 'doctor', id: 'DR-10234' }, text: 'My weight was 56 kg, not 52.', at: ago(26 * 60), status: 'open', reply: null },
    ],
    emergencies: [
      { id: 'em-01', doctorId: 'DR-10871', patientId: 'VR-0873-6624', reason: 'Brought unconscious to the emergency room, no family present.', at: ago(3 * 24 * 60), review: 'pending' },
    ],
    referrals: [
      {
        id: 'RF-2041', patientId: 'VR-7782-3051', fromDoctorId: 'DR-10234', fromFacilityId: 'HS-30011', toFacilityId: 'HS-30002', reason: T('Kidney function falling (eGFR 46). Needs a kidney specialist.', 'কিডনির কার্যক্ষমতা কমছে (eGFR ৪৬)। কিডনি বিশেষজ্ঞ প্রয়োজন।'),
        status: 'accepted', steps: [{ status: 'sent', at: ago(2 * 24 * 60) }, { status: 'accepted', at: ago(26 * 60) }],
      },
      {
        id: 'RF-2042', patientId: 'VR-0873-6624', fromDoctorId: 'DR-11655', fromFacilityId: 'HS-30405', toFacilityId: 'HS-30152', reason: T('HbA1c and eye check before the next visit.', 'পরের ভিজিটের আগে HbA1c ও চোখ পরীক্ষা।'),
        status: 'sent', steps: [{ status: 'sent', at: ago(9 * 60) }],
      },
    ],
    sms: [],
    codeAttempts: {},
  }
}

// Sample notices only. None of them is a real or government announcement.
function noticeSeed(now) {
  const at = new Date(now - 6 * HOUR).toISOString()
  const day = (d) => addDays(isoDate(now), d)
  return [
    { id: 'nt-01', at, image: 'vaccine', audience: 'flu', facilityId: 'HS-30011', date: day(4), title: T('Winter flu vaccine day', 'শীতের ফ্লু টিকা দিবস'), body: T('Flu vaccine from 9 AM to 2 PM. Bring your Health ID.', 'সকাল ৯টা থেকে দুপুর ২টা পর্যন্ত ফ্লু টিকা। হেলথ আইডি সাথে আনুন।') },
    { id: 'nt-02', at, image: 'child-vaccine', audience: 'child', facilityId: 'HS-30311', date: day(9), title: T('Child vaccine check', 'শিশুর টিকা যাচাই'), body: T('A nurse checks the vaccine card and gives any missed dose.', 'নার্স টিকার কার্ড দেখে বাদ পড়া ডোজ দেবেন।') },
    { id: 'nt-03', at, image: 'bp-check', audience: 'bp', facilityId: 'HS-30120', date: day(6), title: T('Free pressure and sugar check', 'বিনামূল্যে প্রেশার ও সুগার পরীক্ষা'), body: T('A free camp for adults. No serial needed.', 'বড়দের জন্য ফ্রি ক্যাম্প। সিরিয়াল লাগবে না।') },
    { id: 'nt-04', at, image: 'mosquito', audience: 'dengue', test: 'ns1', facilityId: null, date: null, title: T('Dengue: stop mosquitoes at home', 'ডেঙ্গু: ঘরে মশা জন্মাতে দেবেন না'), body: T('Empty water from pots, tubs and tyres. If fever starts, see a doctor early.', 'টব, বালতি ও টায়ারের জমা পানি ফেলে দিন। জ্বর এলে দ্রুত ডাক্তার দেখান।') },
    { id: 'nt-05', at, image: 'eye-exam', audience: 'sugar', facilityId: 'HS-30176', date: day(13), title: T('Eye check for people with high sugar', 'বেশি সুগার থাকলে চোখ পরীক্ষা'), body: T('High sugar can harm the eyes slowly. A yearly check helps find it early.', 'বেশি সুগার ধীরে ধীরে চোখের ক্ষতি করতে পারে। বছরে একবার পরীক্ষা করলে আগেই ধরা পড়ে।') },
    { id: 'nt-06', at, image: 'lab-tubes', audience: 'all', facilityId: 'HS-30002', date: day(11), title: T('Blood donation day', 'রক্তদান দিবস'), body: T('Staff check your health first and tell you if you can donate.', 'আগে স্বাস্থ্য পরীক্ষা করে জানানো হবে আপনি রক্ত দিতে পারবেন কি না।') },
  ]
}

function accessSeed(now) {
  const ago = (mins) => new Date(now - mins * MIN).toISOString()
  const grants = [
    { id: 'g-01', patientId: 'VR-4410-0915', actor: { kind: 'doctor', id: 'DR-10234' }, scope: 'full', grantedAt: ago(12), expiresAt: new Date(now + 4 * HOUR - 12 * MIN).toISOString(), endedAt: null },
    { id: 'g-02', patientId: 'VR-2049-1187', actor: { kind: 'doctor', id: 'DR-10234' }, scope: 'full', grantedAt: '2026-12-11T17:40:00', expiresAt: '2026-12-11T18:40:00', endedAt: '2026-12-11T18:08:00', endedBy: 'doctor' },
    { id: 'g-03', patientId: 'VR-2049-1187', actor: { kind: 'doctor', id: 'DR-10871' }, scope: 'full', grantedAt: '2026-11-28T16:10:00', expiresAt: '2026-11-28T16:40:00', endedAt: '2026-11-28T16:32:00', endedBy: 'doctor' },
    { id: 'g-04', patientId: 'VR-3317-2208', actor: { kind: 'doctor', id: 'DR-11402' }, scope: 'full', grantedAt: '2026-11-02T10:45:00', expiresAt: '2026-11-02T11:15:00', endedAt: '2026-11-02T11:00:00', endedBy: 'doctor' },
  ]
  const log = (id, patientId, kind, aid, action, at, extra = {}) => ({ id, patientId, actor: { kind, id: aid }, action, at, ...extra })
  const accessLog = [
    log('l-01', 'VR-4410-0915', 'doctor', 'DR-10234', 'opened', ago(12), { grantId: 'g-01' }),
    log('l-02', 'VR-2049-1187', 'doctor', 'DR-10234', 'prescribed', '2026-12-11T18:05:00', { recordId: 'rah-47' }),
    log('l-03', 'VR-2049-1187', 'doctor', 'DR-10234', 'opened', '2026-12-11T17:40:00', { grantId: 'g-02', minutes: 28 }),
    log('l-04', 'VR-2049-1187', 'facility', 'HS-30152', 'uploaded', '2026-12-11T12:41:00', { recordId: 'rah-46' }),
    log('l-05', 'VR-2049-1187', 'doctor', 'DR-10871', 'uploaded', '2026-11-28T16:25:00', { recordId: 'rah-45' }),
    log('l-06', 'VR-2049-1187', 'doctor', 'DR-10871', 'opened', '2026-11-28T16:10:00', { grantId: 'g-03', minutes: 22 }),
    log('l-07', 'VR-3317-2208', 'doctor', 'DR-11402', 'opened', '2026-11-02T10:45:00', { grantId: 'g-04', minutes: 15 }),
    log('l-08', 'VR-4410-0915', 'facility', 'HS-30152', 'uploaded', ago(3 * 60 + 10), { recordId: 'mit-04' }),
  ]
  return { grants, accessLog }
}

export function createSeed(now) {
  const today = isoDate(now)
  const day = todaySeed(now)
  const access = accessSeed(now)
  return {
    version: DB_VERSION,
    seededAt: now,
    otpCount: 0,
    facilities: FACILITIES,
    doctors: DOCTORS,
    patients: PATIENTS.map((p) => ({ ...p, password: 'patient123' })),
    passwords: { doctor: 'doctor123', facility: 'hospital123', assistant: 'assistant123', admin: 'admin123' },
    records: [...rahimRecords(), ...recentAntibiotics(now), ...familyRecords(), ...otherPatientRecords(today)],
    shares: [],
    notices: noticeSeed(now),
    grants: access.grants,
    accessLog: access.accessLog,
    queue: day.queue,
    uploads: day.uploads,
    notifications: day.notifications,
    appointments: day.appointments,
    medLog: { 'VR-2049-1187': { [today]: ['Amlodipine'] } },
    ...careSeed(now),
  }
}
