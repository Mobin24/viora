// Health notices. An admin writes them once for everyone; which ones are "for
// you" is worked out here from the patient's own record. The admin never
// learns who matched.
import { ageFrom, isoDate } from './utils.js'

export const NOTICE_IMAGES = ['vaccine', 'child-vaccine', 'mosquito', 'bp-check', 'eye-exam', 'lab-tubes']
export const noticeImage = (key) => `/images/photos/${key}.jpg`

export const NOTICE_AUDIENCES = {
  all: { en: 'Everyone', bn: 'সবাই' },
  flu: { en: 'Flu vaccine is due', bn: 'ফ্লু টিকা বাকি' },
  child: { en: 'Child under 10 in the family', bn: 'পরিবারে ১০ বছরের কম শিশু' },
  bp: { en: 'High blood pressure', bn: 'উচ্চ রক্তচাপ' },
  sugar: { en: 'Diabetes or prediabetes', bn: 'ডায়াবেটিস বা প্রি-ডায়াবেটিস' },
  dengue: { en: 'Had dengue before', bn: 'আগে ডেঙ্গু হয়েছে' },
}
const ORDER = ['flu', 'child', 'bp', 'sugar', 'dengue', 'all']

function reasonFor(audience, { snap, members, now }, { L, t, n, date }) {
  const active = (re) => snap.patient.conditions.some((c) => c.status === 'active' && re.test(c.name.en))
  if (audience === 'flu') {
    const d = snap.due.find((x) => x.kind === 'vaccine' && /influenza|flu/i.test(x.title.en))
    return d && (d.overdue ? L(`Your flu vaccine was due on ${date(d.date)}`, `আপনার ফ্লু টিকার তারিখ ছিল ${date(d.date)}`) : L(`Your flu vaccine is due on ${date(d.date)}`, `আপনার ফ্লু টিকার তারিখ ${date(d.date)}`))
  }
  if (audience === 'child') {
    const c = members.find((m) => m.dob && ageFrom(m.dob, now) < 10)
    return c && L(`For ${t(c.name).split(' ')[0]}, age ${ageFrom(c.dob, now)}`, `${t(c.name).split(' ')[0]}-এর জন্য, বয়স ${n(ageFrom(c.dob, now))}`)
  }
  if (audience === 'bp') return active(/blood pressure|hypertension/i) && L('High blood pressure is in your record', 'আপনার রেকর্ডে উচ্চ রক্তচাপ আছে')
  if (audience === 'sugar') return active(/diabetes/i) && L('High sugar is in your record', 'আপনার রেকর্ডে বেশি সুগার আছে')
  if (audience === 'dengue') return snap.dengue.length > 0 && L('You had dengue before. A second time can be more serious.', 'আপনার আগে ডেঙ্গু হয়েছে। দ্বিতীয়বার বেশি গুরুতর হতে পারে।')
  return null
}

/** Current notices, the ones that fit this patient first. */
export function noticesFor(db, me, i, now) {
  const today = isoDate(now)
  return db.notices
    .filter((x) => !x.date || x.date >= today)
    .map((x) => ({ ...x, reason: (me && reasonFor(x.audience, { ...me, now }, i)) || null }))
    .sort((a, b) => (a.reason ? 0 : 1) - (b.reason ? 0 : 1) || (a.reason ? ORDER.indexOf(a.audience) - ORDER.indexOf(b.audience) : (a.date || '9').localeCompare(b.date || '9')))
}
