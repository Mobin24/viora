const EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const BN = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি']
const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5]

export function chamberDays(days, bn) {
  const names = bn ? BN : EN
  if (days.length === 6 && !days.includes(5)) return bn ? 'শনি–বৃহঃ (শুক্র বন্ধ)' : 'Sat–Thu (Fri off)'
  if (days.length === 7) return bn ? 'প্রতিদিন' : 'Every day'
  return WEEK_ORDER.filter((d) => days.includes(d)).map((d) => names[d]).join(', ')
}

export function hoursRange(from, to, time) {
  return `${time(from)} – ${time(to)}`
}

export function patientAge(dob, now) {
  const b = new Date(dob)
  const n = new Date(now)
  let age = n.getFullYear() - b.getFullYear()
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) age -= 1
  return age
}
