// Viora Assistant: a rule-based helper (no outside AI service). It answers
// from saved records through answer(), performs a few actions, and knows what
// each role is allowed to ask. It never diagnoses or suggests medicine.
import { answer } from './ai.js'
import { testPriceList } from './selectors.js'
import { LAB_TESTS } from '../data/catalog.js'

const has = (re) => (s) => re.test(s)

// Banglish spellings mapped to the English keywords answer() understands.
const BANGLISH = [
  [/\b(o|ou|au)?(s|sh)?(oshudh?|osudh?|ousodh?|oushodh?|osud|medicin|medi?sin)\w*/g, 'medicine'],
  [/\b(khacch?i|khachi|khacchen|cholche|choltese|cholse)\b/g, 'taking'],
  [/\b(presh?ar|presh?er|pressar|rokto ?chap)\w*/g, 'blood pressure'],
  [/\b[ae]l+[aeio]r?[gj]\w*/g, 'allergy'],
  [/\b(suger|shugar|diabetis|daibetis|diabetic)\b/g, 'sugar'],
  [/\b(kol[ae]st[ea]rol|cholestrol|kolestrol|chorbi)\b/g, 'cholesterol'],
  [/\b(kidni|kidny)\b/g, 'kidney'], [/\b(thairoid|thairoyed|thyroyd)\b/g, 'thyroid'],
  [/\b(antibaiotik|antibiotik|antibayotik)\w*/g, 'antibiotic'],
  [/\b(tika|vaksin|vaccin)\w*/g, 'vaccine'], [/\b(dengu|dengi)\b/g, 'dengue'],
  [/\b(daktar|dakter|doktor)\w*/g, 'doctor'], [/\b(op[ae]r[ae]shon|oparation)\b/g, 'operation'],
  [/\b(porer|agami|poroborti) (visit|bar|serial|appointment)\w*/g, 'next visit'],
  [/\b(shongkhep\w*|songkhep\w*|saransho|sharangsho|obostha|shob miliye)\b/g, 'summary'],
  [/\b(jomano|age ki ki rog)\b/g, 'summary'],
]
export function normalise(q) {
  let s = ` ${q.toLowerCase()} `
  for (const [re, to] of BANGLISH) s = s.replace(re, to)
  return s.trim()
}

const DANGER = has(/chest pain|buk(e)? (batha|betha|byatha|vari|chap)|buker (batha|betha|byatha)|বুকে? ?(র )?(ব্যথা|ব্যাথা|চাপ)|breathless|short(ness)? of breath|can'?t breathe|sh?ash? ?(koshto|kosto|nite)|nish?s?ash|শ্বাসকষ্ট|শ্বাস নিতে|নিঃশ্বাস|unconscious|faint(ed|ing)|oggan|ogyan|অজ্ঞান|stroke|স্ট্রোক|heart attack|হার্ট অ্যাটাক|onek rokto|heavy bleeding|রক্ত পড়|bish kheye|বিষ খে|poison|suicid|আত্মহত্যা|nijeke mere/i)
const ADVICE = has(/(what|which) (medicine|drug|tablet)s? (should|can|do) i|should i (take|stop)|can i (take|stop)|(ki|kon) (medicine|osudh?|oshudh?) (kha(bo|wa|ite)|nebo|nibo|lagbe|dibo)|medicine (khabo|khaite parbo|bondho|bad dibo|chere)|taking (bondho|parbo)|(কী|কি|কোন) ওষুধ (খাব|নেব|লাগবে|দেব)|ওষুধ (খাব|বন্ধ|ছেড়ে)|dose (komabo|barabo)|ki rog|amar ki hoi?(y|l|s)|ki hoise|কী রোগ|কি রোগ|আমার কী হয়েছে|what (disease|illness) do i|diagnos|am i sick/i)
const CODE = has(/\b(code|otp|kod)\b|কোড|ওটিপি|share (my )?(record|history)|(record|history|itihash) (dekhabo|share|dite)/i)
const STOP = has(/(stop|bondho|cancel|batil).*(access|dekha|code|kod)|(code|kod).*(stop|bondho|cancel|batil)|কোড.*(বন্ধ|বাতিল)|access.*(stop|bondho)|অ্যাক্সেস.*বন্ধ|দেখা বন্ধ/i)
const EMERGENCY = has(/emergency|joru?ri|zoruri|999|জরুরি|৯৯৯/i)
const REPORT = has(/((last|latest|new|notun|shesh|sesh|recent) (report|prescription|record))|report (dekha|open|khul|dao|kothay)|(open|show|dekhao).*(report|prescription)|(রিপোর্ট|প্রেসক্রিপশন).*(দেখ|খোল|দাও|দিন)/i)
const PRICE = has(/price|cost|how much|dam\b|daam|khoroch|taka|koto (lage|lagbe|porbe)|cheap|kom dam|দাম|খরচ|টাকা|কত লাগ/i)
const BOOK = has(/\bbook|serial|appointment|সিরিয়াল|বুক (কর|দা)|ডাক্তার (খুঁজ|দেখা)|(find|need|khuj|lagbe|dekhabo).*(doctor|specialist)|doctor.*(khuj|lagbe|dekhabo|dorkar)/i)
const NOTICE = has(/notice|\bcamp\b|campaign|health camp|ক্যাম্প|বার্তা|নোটিশ/i)
const NEAR = has(/near|kache|kase|map|hospital|clinic|হাসপাতাল|কাছে|ম্যাপ/i)
const ADD = has(/(add|jog|scan|upload|purono|old).*(paper|prescription|report|record|kagoj)|(যোগ|স্ক্যান|পুরনো)/i)
const MISTAKE = has(/mistake|wrong|\bbhul\b|\bvul\b|ভুল/i)
const HIDE = has(/\bhide|lukai|lukab|lukano|লুকা/i)
const BEFORE = has(/\b(ager|aage|age|previous|before|last time|earlier)\b|আগে|আগের/i)
const TREND = has(/graph|chart|trend|bar(se|che|tese|tase)|kom(se|che|tese)|bere|badl|গ্রাফ|বেড়ে|কমে|বদল/i)
const FOLLOW = has(/^(and|ar|r|kintu|ta(hole|ile)?|then|ki|keno|why|when|kobe|koto|kokhon|কবে|কত|কেন|আর|তাহলে|তারপর)\b|\b(eta|ota|oita|eita|that|it)\b|এটা|ওটা/i)
const HELLO = has(/^(hi|hello|hey|salam|assalam\w*|as-?salam\w*|হাই|হ্যালো|সালাম|আসসালাম\S*)\b|^(হ্যালো|সালাম|আসসালাম)/i)
const THANKS = has(/thank|dhonn?obad|ধন্যবাদ/i)
const HISTORY = has(/history|itihash|record|medicine|taking|allergy|blood pressure|\bbp\b|sugar|cholesterol|summary|vaccine|antibiotic|ইতিহাস|রেকর্ড|ওষুধ|অ্যালার্জি|প্রেশার|রক্তচাপ|সুগার|টিকা/i)

const TEST_RE = Object.entries({
  cbc: /\bcbc\b|blood count|সিবিসি/i, lipid: /lipid|cholesterol|লিপিড|কোলেস্টেরল/i, hba1c: /hba1c|a1c/i, fbs: /\bfbs\b|fasting/i, rbs: /\brbs\b|\bsugar\b|সুগার/i,
  creatinine: /creatinine|kidney|কিডনি|ক্রিয়েটিনিন/i, electrolytes: /electrolyte/i, lft: /\blft\b|liver|লিভার/i, tsh: /\btsh\b|thyroid|থাইরয়েড/i, vitd: /vitamin ?d|ভিটামিন ?ডি/i,
  urine: /urine|প্রস্রাব/i, ns1: /ns1|dengue|ডেঙ্গু/i, hbsag: /hbsag|hepatitis/i, ecg: /\becg\b|ইসিজি/i, xray: /x-? ?ray|এক্স/i, usg: /\busg\b|ultra|আল্ট্রা/i, echo: /\becho\b|ইকো/i,
})

export function starters(user, inChart, i) {
  const { L } = i
  if (!user) return [L('What is the price of a CBC?', 'সিবিসি পরীক্ষার দাম কত?'), L('Which hospitals are near?', 'কাছে কোন হাসপাতাল?'), L('How do I get a Health ID?', 'হেলথ আইডি কীভাবে পাব?')]
  if (user.role === 'patient') return [L('Make a code for my doctor', 'ডাক্তারের জন্য কোড দাও'), L('Which medicines am I taking?', 'এখন কী ওষুধ খাচ্ছি?'), L('How is my cholesterol?', 'আমার কোলেস্টেরল কেমন?'), L('What is the price of a CBC?', 'সিবিসি পরীক্ষার দাম কত?')]
  if (user.role === 'doctor') return inChart ? [L('Any allergy?', 'অ্যালার্জি আছে?'), L('Current medicines', 'এখনকার ওষুধ'), L('Which antibiotics before?', 'আগে কী অ্যান্টিবায়োটিক?'), L('Blood pressure history', 'রক্তচাপের ইতিহাস')] : [L('How do I open a record?', 'রেকর্ড কীভাবে খুলব?'), L('Edit my old prescription', 'পুরনো প্রেসক্রিপশন ঠিক করব'), L('Emergency access', 'জরুরি অ্যাক্সেস')]
  if (user.role === 'facility') return [L('How do I send a report?', 'রিপোর্ট কীভাবে পাঠাব?'), L('How do I set a price?', 'দাম কীভাবে বসাব?'), L('Where are referrals?', 'রেফারেল কোথায়?')]
  if (user.role === 'assistant') return [L('How do I give a serial?', 'সিরিয়াল কীভাবে দেব?'), L('How do I register a patient?', 'রোগী নিবন্ধন কীভাবে?'), L('Where do I enter pressure?', 'প্রেশার কোথায় লিখব?')]
  return [L('How do I approve a doctor?', 'ডাক্তার অনুমোদন কীভাবে?'), L('Where is the access log?', 'অ্যাক্সেস লগ কোথায়?')]
}

/**
 * ctx: { user, db, snap, linkBase, last, i }
 *   snap  the record this person may read right now, or null
 *   last  { q, chart } from the previous answer, so follow-ups make sense
 * returns { text, bullets, sources, chart, note, tone, links, act, last }
 */
export function respond(question, { user, db, snap, last, i }) {
  const { L, t, n, date, money } = i
  const q = normalise(question)
  const role = user?.role || 'guest'
  const say = (text, extra = {}) => ({ text, bullets: [], sources: [], links: [], ...extra, last: extra.last || (last?.q === 'price' ? null : last) })
  const go = (label, to) => ({ label, to })

  // 1. Danger first, for everyone.
  if (DANGER(q) || DANGER(question)) {
    return say(L('This can be serious. Call 999 now or go to the nearest hospital.', 'এটা গুরুতর হতে পারে। এখনই ৯৯৯-এ কল করুন বা কাছের হাসপাতালে যান।'), {
      tone: 'alert',
      links: [{ label: L('Call 999', '৯৯৯-এ কল'), href: 'tel:999', danger: true }, ...(role === 'patient' ? [go(L('Emergency card', 'জরুরি কার্ড'), '/emergency')] : []), go(L('Nearest hospital', 'কাছের হাসপাতাল'), '/find?tab=facilities')],
    })
  }
  if (HELLO(question.trim())) return say(L('Hello! Ask me about your records, test prices or how to use Viora.', 'আসসালামু আলাইকুম! রেকর্ড, পরীক্ষার দাম বা ভায়োরা ব্যবহার নিয়ে জিজ্ঞেস করুন।'))
  if (THANKS(question)) return say(L('You are welcome.', 'আপনাকেও ধন্যবাদ।'))

  // 2. Never diagnose or choose a medicine.
  if (role !== 'doctor' && (ADVICE(q) || ADVICE(question))) {
    return say(L('I can’t say what illness it is or which medicine to take or stop. A doctor has to decide that.', 'কী রোগ, বা কোন ওষুধ খাবেন বা বন্ধ করবেন, তা আমি বলতে পারি না। এটা ডাক্তার ঠিক করবেন।'), { links: [go(L('Find a doctor', 'ডাক্তার খুঁজুন'), '/find')] })
  }

  // 3. Prices: open to everyone, sorted by price, no lab is promoted.
  const testKey = TEST_RE.find(([, re]) => re.test(q))?.[0]
  if (PRICE(q) && role !== 'facility') {
    if (!testKey) return say(L('Which test? For example CBC, sugar or lipid profile.', 'কোন পরীক্ষা? যেমন সিবিসি, সুগার বা লিপিড।'), { links: [go(L('All test prices', 'সব পরীক্ষার দাম'), '/find?tab=tests')], last: { q: 'price' } })
    return prices(testKey)
  }
  if (last?.q === 'price' && testKey) return prices(testKey)
  function prices(key) {
    const list = testPriceList(db, key).slice(0, 3)
    return say(L(`${LAB_TESTS[key].name.en}, lowest price first:`, `${LAB_TESTS[key].name.bn}, কম দাম আগে:`), {
      bullets: list.map((x) => `${t(x.facility.name)}: ${money(x.price)} · ${L(`${x.km.toFixed(1)} km`, `${n(Number(x.km.toFixed(1)))} কিমি`)}`),
      links: [go(L('See all and book', 'সব দেখুন ও বুক করুন'), `/find?tab=tests&q=${encodeURIComponent(LAB_TESTS[key].short)}`)], last: { q: 'price' },
    })
  }

  if (NOTICE(q) && role !== 'admin') return say(L('Vaccine days, camps and warnings are here. The ones that fit you come first.', 'টিকা, ক্যাম্প ও সতর্কতা এখানে। আপনার সাথে মেলে এমনগুলো আগে।'), { links: [go(L('Health notices', 'স্বাস্থ্য বার্তা'), '/notices')] })

  // 4. Patient actions.
  if (role === 'patient') {
    if (STOP(q) || STOP(question)) return say(L('You can cancel a code or stop any doctor’s access here.', 'এখান থেকে কোড বাতিল বা যেকোনো ডাক্তারের অ্যাক্সেস বন্ধ করতে পারবেন।'), { links: [go(L('Who can see now', 'কে দেখতে পারছেন'), '/share')] })
    if (CODE(q)) return say('', { act: 'code' })
    if (MISTAKE(q)) return say(L('Open the record and press “Mistake?”. The doctor or lab who wrote it will check.', 'রেকর্ডটি খুলে “ভুল আছে?” চাপুন। যিনি লিখেছেন তিনি দেখবেন।'), { links: [go(L('My records', 'আমার রেকর্ড'), '/records')] })
    if (HIDE(q)) return say(L('Open the record and press “Hide”. Doctors will see only that one record is hidden. Allergies always stay visible.', 'রেকর্ডটি খুলে “লুকান” চাপুন। ডাক্তার শুধু জানবেন একটি রেকর্ড লুকানো। অ্যালার্জি সবসময় দেখা যাবে।'), { links: [go(L('My records', 'আমার রেকর্ড'), '/records')] })
    if (EMERGENCY(q)) return say(L('Your emergency card has blood group, allergy, medicines and family phone.', 'জরুরি কার্ডে রক্তের গ্রুপ, অ্যালার্জি, ওষুধ ও পরিবারের ফোন আছে।'), { links: [go(L('Open emergency card', 'জরুরি কার্ড খুলুন'), '/emergency'), { label: L('Call 999', '৯৯৯-এ কল'), href: 'tel:999', danger: true }] })
    if (ADD(q)) return say(L('You can scan a sample paper or type in an old report.', 'নমুনা কাগজ স্ক্যান করতে বা পুরনো রিপোর্ট লিখে যোগ করতে পারবেন।'), { links: [go(L('Add a record', 'রেকর্ড যোগ করুন'), '/records/new')] })
    if (REPORT(q) || REPORT(question)) {
      const wantRx = /prescription|প্রেসক্রিপশন/i.test(question)
      const r = snap.records.find((x) => (wantRx ? x.type === 'prescription' : ['lab', 'imaging'].includes(x.type)))
      if (r) return say(L(`Your latest ${wantRx ? 'prescription' : 'report'} is from ${date(r.date)}.`, `আপনার সর্বশেষ ${wantRx ? 'প্রেসক্রিপশন' : 'রিপোর্ট'} ${date(r.date)}-এর।`), { sources: [r.id], links: [go(L('Open it', 'খুলুন'), `/records/${r.id}`)] })
    }
  }

  // 5. History, only when this person may read one right now.
  if (snap) {
    const prev = last?.chart
    if (prev && BEFORE(q) && !TEST_RE.some(([, re]) => re.test(q)) && !/medicine|antibiotic|allergy/.test(q)) {
      const s = prev.series
      if (s.length > 1) {
        const a = s.at(-2)
        const b = s.at(-1)
        const value = (x) => (prev.kind === 'bp' ? `${n(x.sys)}/${n(x.dia)}` : `${n(x.value)} ${prev.unit || ''}`.trim())
        const diff = prev.kind === 'bp' ? b.sys - a.sys : b.value - a.value
        return say(L(`Before that it was ${value(a)} on ${date(a.date)}. ${diff === 0 ? 'It has not changed.' : `It has gone ${diff > 0 ? 'up' : 'down'} since.`}`, `তার আগে ছিল ${value(a)} (${date(a.date)})। ${diff === 0 ? 'বদলায়নি।' : diff > 0 ? 'এরপর বেড়েছে।' : 'এরপর কমেছে।'}`), { sources: [a.recordId], last })
      }
    }
    if (prev && TREND(q) && q.split(/\s+/).length < 7) return say(L('Here is the graph.', 'এই যে গ্রাফ।'), { chart: prev, last })
    if (BOOK(q) && role === 'patient') return booking()
    if (NEAR(q) && !HISTORY(q)) return near()
    let a = answer(snap, q, i)
    const missed = /couldn’t find that|এটা পাইনি/.test(a.text)
    if (missed && last?.q && last.q !== 'price' && FOLLOW(q)) a = answer(snap, `${last.q} ${q}`, i)
    if (missed && /couldn’t find that|এটা পাইনি/.test(a.text)) {
      return say(L('I couldn’t find that in the record. Try medicines, allergy, pressure, sugar, cholesterol or the next visit.', 'রেকর্ডে এটা পাইনি। ওষুধ, অ্যালার্জি, প্রেশার, সুগার, কোলেস্টেরল বা পরের ভিজিট নিয়ে জিজ্ঞেস করুন।'))
    }
    return { links: [], ...a, last: { q, chart: a.chart || null } }
  }

  // 6. Everyone else gets help with the app.
  if (role === 'doctor') {
    if (EMERGENCY(q)) return say(L('If the patient can’t give a code, write a reason and you will see blood group, allergy, conditions and medicines only.', 'রোগী কোড দিতে না পারলে কারণ লিখুন। শুধু রক্তের গ্রুপ, অ্যালার্জি, রোগ ও ওষুধ দেখা যাবে।'), { links: [go(L('Emergency access', 'জরুরি অ্যাক্সেস'), '/emergency-access')] })
    if (/edit|old prescription|my prescription|ঠিক|প্রেসক্রিপশন|purono/i.test(question)) return say(L('You can correct your own prescriptions without a code. The old version is kept.', 'নিজের প্রেসক্রিপশন কোড ছাড়াই ঠিক করতে পারবেন। আগেরটি থেকে যাবে।'), { links: [go(L('My prescriptions', 'আমার প্রেসক্রিপশন'), '/prescriptions')] })
    if (/refer|রেফার/i.test(question)) return say(L('Open the patient’s chart and press Refer. Follow it under My prescriptions.', 'রোগীর চার্ট খুলে রেফার চাপুন। আমার প্রেসক্রিপশনে অবস্থা দেখবেন।'), { links: [go(L('Referrals', 'রেফারেল'), '/prescriptions?tab=referrals')] })
    return say(L('I can answer about a patient only after they give you a code. Open the record, then ask me.', 'রোগী কোড দিলে তবেই তাঁর ইতিহাস নিয়ে উত্তর দিতে পারি। আগে রেকর্ড খুলুন, তারপর জিজ্ঞেস করুন।'), { links: [go(L('Open a record', 'রেকর্ড খুলুন'), '/open')] })
  }
  if (role === 'facility') {
    if (PRICE(q) || /offer|discount|chhar|ছাড়|অফার/i.test(question)) return say(L('Set each test’s price and discount here.', 'এখানে প্রতিটি পরীক্ষার দাম ও ছাড় বসান।'), { links: [go(L('Test prices', 'পরীক্ষার দাম'), '/lab/prices')] })
    if (/refer|রেফার/i.test(question)) return say(L('Accept a referral, then mark when the patient arrives.', 'রেফারেল গ্রহণ করুন, রোগী এলে জানিয়ে দিন।'), { links: [go(L('Referrals', 'রেফারেল'), '/lab?tab=referrals')] })
    if (/report|send|result|রিপোর্ট|পাঠ/i.test(q)) return say(L('Enter the patient’s ID, choose the test, fill in the results and send.', 'রোগীর আইডি দিন, পরীক্ষা বাছুন, ফল লিখে পাঠান।'), { links: [go(L('Send a report', 'রিপোর্ট পাঠান'), '/lab/upload')] })
  }
  if (role === 'assistant') {
    if (/register|new patient|nibondhon|notun|নিবন্ধন|নতুন/i.test(question)) return say(L('Fill in the name, NID and phone. The patient tells you the code from their phone.', 'নাম, এনআইডি ও ফোন লিখুন। রোগী ফোনের কোড বলবেন।'), { links: [go(L('New patient', 'নতুন রোগী'), '/assistant/register')] })
    if (BOOK(q) || /\bbp\b|pressure|weight|temperature|ojon|ওজন|প্রেশার/i.test(q)) return say(L('On the serial page, use “Give a serial”, or “BP and weight” next to a name.', 'সিরিয়াল পেজে “সিরিয়াল দিন”, বা নামের পাশে “প্রেশার, ওজন” চাপুন।'), { links: [go(L('Serial', 'সিরিয়াল'), '/assistant')] })
  }
  if (role === 'admin') return say(L('Approve doctors and hospitals, review emergency access, and read the access log.', 'ডাক্তার ও হাসপাতাল অনুমোদন, জরুরি অ্যাক্সেস যাচাই ও অ্যাক্সেস লগ দেখুন।'), { links: [go(L('Approvals', 'অনুমোদন'), '/admin'), go(L('Reviews', 'যাচাই'), '/admin/reviews'), go(L('Access log', 'অ্যাক্সেস লগ'), '/admin/log')] })
  if (role !== 'guest' && HISTORY(q)) return say(L('I can’t show patient history to this account. Only the patient, or a doctor with their code, can see it.', 'এই অ্যাকাউন্টে রোগীর ইতিহাস দেখানো যায় না। শুধু রোগী, বা কোড পাওয়া ডাক্তার দেখতে পারেন।'))
  if (/health id|register|account|আইডি|নিবন্ধন|kholbo|khulbo/i.test(q)) return say(L('You need your NID and phone. It takes about a minute.', 'এনআইডি ও ফোন লাগবে। এক মিনিটের কাজ।'), { links: [go(L('Create Health ID', 'হেলথ আইডি খুলুন'), '/register')] })
  if (BOOK(q)) return booking()
  if (NEAR(q)) return near()
  if (HISTORY(q)) return say(L('Log in as a patient and I can answer from your own records.', 'রোগী হিসেবে লগইন করলে আপনার রেকর্ড থেকে উত্তর দিতে পারব।'), { act: 'login' })
  return say(L('I can help with records, codes, test prices, doctors and how to use Viora.', 'রেকর্ড, কোড, পরীক্ষার দাম, ডাক্তার ও ভায়োরা ব্যবহার নিয়ে সাহায্য করতে পারি।'))

  function booking() {
    return say(L('Choose a doctor and pick a time.', 'ডাক্তার বেছে সময় নিন।'), { links: [go(L('Find a doctor', 'ডাক্তার খুঁজুন'), '/find')] })
  }
  function near() {
    return say(L('Hospitals and labs, nearest first:', 'কাছের হাসপাতাল ও ল্যাব:'), { links: [go(L('Show list', 'তালিকা'), '/find?tab=facilities'), go(L('Show map', 'ম্যাপ'), '/find?tab=facilities&view=map')] })
  }
}
