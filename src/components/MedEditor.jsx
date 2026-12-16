import { useMemo, useState } from 'react'
import { Pill, Plus, Trash2 } from 'lucide-react'
import { BRAND_ALIASES, DOSE_PATTERNS, DRUGS, TIMINGS } from '../data/catalog.js'
import { drugInfo } from '../lib/ai.js'
import { useLang } from '../lib/i18n.jsx'
import { cn, uid } from '../lib/utils.js'

export const emptyMed = () => ({ key: uid('m'), drug: '', strength: '', dose: '1+0+1', timing: 'after-meal', days: 7, ongoing: false })

function strengthOf(form) {
  return form.replace(/^(Tab|Cap|Syrup|Inj|Susp|Drop|Cream|Gel|Inhaler|Spray)\s*/i, '')
}

// Generic + Bangladeshi brand-name search ("napa" finds Paracetamol).
export function searchDrugs(q) {
  const needle = q.trim().toLowerCase()
  if (!needle) return []
  const out = []
  for (const d of DRUGS) if (d.name.toLowerCase().includes(needle)) out.push({ name: d.name, brand: null })
  for (const [brand, generic] of Object.entries(BRAND_ALIASES)) {
    if (brand.startsWith(needle) && !out.some((o) => o.name === generic && o.brand)) out.push({ name: generic, brand })
  }
  return out.slice(0, 7)
}

export function DrugInput({ value, onPick, autoFocus, invalid }) {
  const { L } = useLang()
  const [q, setQ] = useState(value)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const results = useMemo(() => searchDrugs(q), [q])

  const pick = (r) => {
    setQ(r.name)
    setOpen(false)
    onPick(r.name)
  }
  return (
    <div className="relative">
      <Pill className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
      <input
        autoFocus={autoFocus}
        value={q}
        className={cn('field pl-9 font-semibold', invalid && 'border-alert-400')}
        placeholder={L('Medicine, e.g. Napa', 'ওষুধ, যেমন নাপা')}
        onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(0); onPick(e.target.value) }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (!open || !results.length) return
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
          if (e.key === 'Enter') { e.preventDefault(); pick(results[active]) }
        }}
      />
      {open && results.length > 0 && (
        <ul className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-xl border border-ink-150 bg-white py-1 shadow-pop">
          {results.map((r, i) => (
            <li key={r.name + r.brand}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(r)}
                className={cn('flex w-full items-center justify-between px-3 py-2 text-left text-[14px]', i === active ? 'bg-brand-50' : 'hover:bg-ink-50')}
              >
                <span className="font-semibold text-ink-900">{r.name}</span>
                {r.brand && <span className="text-[12px] text-ink-500 capitalize">{L('brand', 'ব্র্যান্ড')}: {r.brand}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function MedRow({ med, onChange, onRemove, index, autoFocus, flagged }) {
  const { L, t, n } = useLang()
  const info = drugInfo(med.drug)
  const forms = info?.forms || []
  const set = (patch) => onChange({ ...med, ...patch })
  return (
    <div className={cn('rounded-2xl border p-3', flagged === 'block' ? 'border-alert-300 bg-alert-50/50' : flagged === 'warn' ? 'border-honey-300 bg-honey-50/40' : 'border-ink-150 bg-white')}>
      <div className="flex items-start gap-2">
        <span className="num mt-2.5 w-5 shrink-0 text-[13px] font-bold text-ink-400">{n(index + 1)}.</span>
        <div className="min-w-0 flex-1 space-y-2">
          <DrugInput
            key={med.key || index}
            value={med.drug}
            autoFocus={autoFocus}
            onPick={(name) => {
              const d = drugInfo(name)
              set({ drug: d ? d.name : name, strength: d ? strengthOf(d.forms[0]) : med.strength })
            }}
          />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {forms.length > 0 ? (
              <select className="field" value={med.strength} onChange={(e) => set({ strength: e.target.value })} aria-label={L('Strength', 'শক্তি')}>
                {forms.map((f) => <option key={f} value={strengthOf(f)}>{f}</option>)}
                {!forms.map(strengthOf).includes(med.strength) && med.strength && <option value={med.strength}>{med.strength}</option>}
              </select>
            ) : (
              <input className="field" value={med.strength} onChange={(e) => set({ strength: e.target.value })} placeholder={L('Strength', 'শক্তি')} aria-label={L('Strength', 'শক্তি')} />
            )}
            <select className="field font-mono" value={med.dose} onChange={(e) => set({ dose: e.target.value })} aria-label={L('Dose', 'ডোজ')}>
              {DOSE_PATTERNS.map((d) => <option key={d}>{d}</option>)}
            </select>
            <select className="field" value={med.timing} onChange={(e) => set({ timing: e.target.value })} aria-label={L('When', 'কখন')}>
              {Object.entries(TIMINGS).map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}
            </select>
            <div className="flex items-center gap-2">
              <input type="number" min="1" max="365" className="field w-full" value={med.days} onChange={(e) => set({ days: Number(e.target.value) || '' })} aria-label={L('Days', 'দিন')} />
              <span className="text-[13px] text-ink-500">{L('days', 'দিন')}</span>
            </div>
          </div>
          <label className="flex items-center gap-2 text-[13px] text-ink-600">
            <input type="checkbox" className="size-4 accent-brand-600" checked={!!med.ongoing} onChange={(e) => set({ ongoing: e.target.checked })} />
            {L('Long-term medicine (continue after this course)', 'দীর্ঘমেয়াদি ওষুধ (কোর্সের পরও চলবে)')}
          </label>
        </div>
        {onRemove && (
          <button type="button" onClick={onRemove} aria-label={L('Remove', 'বাদ দিন')} className="mt-1.5 rounded-lg p-1.5 text-ink-400 hover:bg-alert-50 hover:text-alert-600">
            <Trash2 className="size-4" />
          </button>
        )}
      </div>
    </div>
  )
}

export function MedList({ meds, onChange, flags = {} }) {
  const { L } = useLang()
  return (
    <div className="space-y-2">
      {meds.map((m, i) => (
        <MedRow
          key={m.key || i}
          index={i}
          med={m}
          flagged={flags[m.drug]}
          autoFocus={i === meds.length - 1 && !m.drug && meds.length > 1}
          onChange={(next) => onChange(meds.map((x, j) => (j === i ? next : x)))}
          onRemove={meds.length > 1 ? () => onChange(meds.filter((_, j) => j !== i)) : null}
        />
      ))}
      <button
        type="button"
        onClick={() => onChange([...meds, { ...emptyMed(), key: uid('m') }])}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-ink-300 py-2.5 text-[14px] font-semibold text-brand-700 hover:border-brand-400 hover:bg-brand-50"
      >
        <Plus className="size-4" /> {L('Add medicine', 'ওষুধ যোগ করুন')}
      </button>
    </div>
  )
}
