import { useMemo, useRef, useState } from 'react'
import { Table2, ChartLine } from 'lucide-react'
import { useLang } from '../lib/i18n.jsx'
import { cn } from '../lib/utils.js'

// Series colours validated for CVD separation and contrast on white
// (dataviz validator: azure #2f6bdb + coral #ec6236, all checks pass).
export const SERIES = ['#2f6bdb', '#ec6236']

function niceTicks(min, max, count = 4) {
  if (min === max) { min -= 1; max += 1 }
  const raw = (max - min) / count
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((s) => s * mag).find((s) => raw <= s) || raw
  const lo = Math.floor(min / step) * step
  const hi = Math.ceil(max / step) * step
  const out = []
  for (let v = lo; v <= hi + step / 2; v += step) out.push(Number(v.toFixed(6)))
  return out
}

const ts = (d) => new Date(`${d}T00:00:00`).getTime()

/**
 * series: [{ id, name, color, points: [{ date: 'YYYY-MM-DD', value, flag? }] }]
 * band:   optional { lo, hi } normal range, drawn as a quiet backdrop
 */
export function TrendChart({ series, unit, band, height = 200, className, label }) {
  const { L, n, date } = useLang()
  const [hover, setHover] = useState(null)
  const [table, setTable] = useState(false)
  const box = useRef(null)
  const W = 640
  const H = height
  const pad = { l: 40, r: series.length > 1 ? 86 : 18, t: 14, b: 26 }

  const geo = useMemo(() => {
    const all = series.flatMap((s) => s.points)
    const xs = all.map((p) => ts(p.date))
    const ys = all.map((p) => p.value)
    if (band?.lo !== undefined) ys.push(band.lo)
    if (band?.hi !== undefined) ys.push(band.hi)
    const ticks = niceTicks(Math.min(...ys), Math.max(...ys))
    const x0 = Math.min(...xs)
    const x1 = Math.max(...xs) === x0 ? x0 + 86400000 : Math.max(...xs)
    const y0 = ticks[0]
    const y1 = ticks[ticks.length - 1]
    const X = (t) => pad.l + ((t - x0) / (x1 - x0)) * (W - pad.l - pad.r)
    const Y = (v) => pad.t + (1 - (v - y0) / (y1 - y0)) * (H - pad.t - pad.b)
    const dates = [...new Set(all.map((p) => p.date))].sort()
    const years = [...new Set(dates.map((d) => d.slice(0, 4)))]
    return { X, Y, ticks, dates, years, x0, x1 }
  }, [series, band, H, pad.l, pad.r, pad.t, pad.b])

  const onMove = (e) => {
    const rect = box.current.getBoundingClientRect()
    const px = ((e.clientX - rect.left) / rect.width) * W
    let best = null
    for (const d of geo.dates) {
      const dx = Math.abs(geo.X(ts(d)) - px)
      if (!best || dx < best.dx) best = { d, dx }
    }
    setHover(best?.d || null)
  }

  const hoverX = hover ? geo.X(ts(hover)) : 0
  const yearTicks = geo.years.length > 1 ? geo.years : null

  return (
    <div className={cn('min-w-0', className)}>
      <div className="mb-2 flex items-center gap-3">
        {series.length > 1 && (
          <div className="flex flex-wrap gap-3 text-[12.5px] text-ink-600">
            {series.map((s) => (
              <span key={s.id} className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded" style={{ background: s.color }} />{s.name}</span>
            ))}
          </div>
        )}
        {band && <span className="flex items-center gap-1.5 text-[12.5px] text-ink-500"><span className="size-3 rounded-sm bg-mint-100 ring-1 ring-mint-200" />{L('Normal range', 'স্বাভাবিক সীমা')}</span>}
        <button
          type="button"
          onClick={() => setTable((v) => !v)}
          className="ml-auto flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] font-semibold text-ink-500 hover:bg-ink-100"
          aria-pressed={table}
        >
          {table ? <ChartLine className="size-3.5" /> : <Table2 className="size-3.5" />}{table ? L('Chart', 'চার্ট') : L('Table', 'টেবিল')}
        </button>
      </div>

      {table ? (
        <div className="max-h-64 overflow-auto rounded-xl border border-ink-150">
          <table className="w-full text-[13px]">
            <thead className="sticky top-0 bg-ink-50 text-left text-[11.5px] text-ink-500 uppercase">
              <tr><th className="px-3 py-2 font-semibold">{L('Date', 'তারিখ')}</th>{series.map((s) => <th key={s.id} className="px-3 py-2 text-right font-semibold">{s.name}</th>)}</tr>
            </thead>
            <tbody>
              {[...geo.dates].reverse().map((d) => (
                <tr key={d} className="border-t border-ink-100">
                  <td className="px-3 py-1.5 text-ink-600">{date(d)}</td>
                  {series.map((s) => {
                    const p = s.points.find((x) => x.date === d)
                    return <td key={s.id} className="num px-3 py-1.5 text-right font-semibold text-ink-900">{p ? n(p.value) : '–'}{p?.flag ? <span className="ml-1 text-[10.5px] font-extrabold text-alert-600">{p.flag}</span> : null}</td>
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="relative">
          <svg
            ref={box}
            viewBox={`0 0 ${W} ${H}`}
            className="block h-auto w-full touch-pan-y overflow-visible"
            role="img"
            aria-label={label}
            onPointerMove={onMove}
            onPointerLeave={() => setHover(null)}
            onPointerDown={onMove}
          >
            {band && (
              <rect
                x={pad.l} width={W - pad.l - pad.r}
                y={geo.Y(Math.min(band.hi ?? geo.ticks.at(-1), geo.ticks.at(-1)))}
                height={Math.max(0, geo.Y(Math.max(band.lo ?? geo.ticks[0], geo.ticks[0])) - geo.Y(Math.min(band.hi ?? geo.ticks.at(-1), geo.ticks.at(-1))))}
                fill="#e5f6ee"
              />
            )}
            {geo.ticks.map((tk) => (
              <g key={tk}>
                <line x1={pad.l} x2={W - pad.r} y1={geo.Y(tk)} y2={geo.Y(tk)} stroke="#e6eaef" strokeWidth="1" />
                <text x={pad.l - 8} y={geo.Y(tk)} dy="0.32em" textAnchor="end" className="fill-ink-400 text-[11px]">{n(tk)}</text>
              </g>
            ))}
            {(yearTicks || [geo.dates[0], geo.dates.at(-1)]).map((d, idx, arr) => {
              const x = yearTicks ? Math.max(pad.l, geo.X(ts(`${d}-01-01`))) : geo.X(ts(d))
              const anchor = !yearTicks && idx === arr.length - 1 ? 'end' : 'start'
              return <text key={d} x={x} y={H - 6} textAnchor={anchor} className="fill-ink-400 text-[11px]">{yearTicks ? n(Number(d)).replace(/,/g, '') : date(d, 'month')}</text>
            })}
            {hover && <line x1={hoverX} x2={hoverX} y1={pad.t} y2={H - pad.b} stroke="#9aa5b4" strokeWidth="1" strokeDasharray="3 3" />}
            {series.map((s) => {
              const pts = s.points.map((p) => [geo.X(ts(p.date)), geo.Y(p.value)])
              const last = pts.at(-1)
              return (
                <g key={s.id}>
                  <path d={pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ')} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
                  {s.points.map((p, i) => (
                    <circle key={p.date + i} cx={pts[i][0]} cy={pts[i][1]} r={hover === p.date ? 5.5 : 4} fill={s.color} stroke="#fff" strokeWidth="2" />
                  ))}
                  {series.length > 1 && last && (
                    <text x={last[0] + 10} y={last[1]} dy="0.32em" className="fill-ink-700 text-[12px] font-semibold">{s.name} {n(s.points.at(-1).value)}</text>
                  )}
                </g>
              )
            })}
          </svg>
          {hover && (
            <div
              className="pointer-events-none absolute top-0 z-10 min-w-[130px] -translate-x-1/2 rounded-xl bg-ink-900 px-3 py-2 text-[12.5px] text-white shadow-pop"
              style={{ left: `${Math.min(85, Math.max(15, (hoverX / W) * 100))}%` }}
            >
              <p className="font-semibold text-white/70">{date(hover)}</p>
              {series.map((s) => {
                const p = s.points.find((x) => x.date === hover)
                if (!p) return null
                return (
                  <p key={s.id} className="flex items-center gap-2">
                    <span className="size-2 rounded-full" style={{ background: s.color }} />
                    {series.length > 1 && <span className="text-white/70">{s.name}</span>}
                    <b className="num ml-auto">{n(p.value)}</b>
                    {unit && series.length === 1 && <span className="text-white/60">{unit}</span>}
                    {p.flag && <span className="rounded bg-alert-500 px-1 text-[10px] font-extrabold">{p.flag === 'H' ? L('High', 'বেশি') : L('Low', 'কম')}</span>}
                  </p>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function BpChart({ readings, height }) {
  const { L } = useLang()
  const series = [
    { id: 'sys', name: L('Systolic', 'সিস্টোলিক'), color: SERIES[0], points: readings.map((r) => ({ date: r.date, value: r.sys, flag: r.sys >= 140 ? 'H' : '' })) },
    { id: 'dia', name: L('Diastolic', 'ডায়াস্টোলিক'), color: SERIES[1], points: readings.map((r) => ({ date: r.date, value: r.dia, flag: r.dia >= 90 ? 'H' : '' })) },
  ]
  return <TrendChart series={series} unit="mmHg" band={{ lo: 60, hi: 130 }} height={height} label={L('Blood pressure over time', 'সময়ের সাথে রক্তচাপ')} />
}

export function LabChart({ name, unit, points, def, height }) {
  const { L } = useLang()
  const series = [{ id: 'v', name, color: SERIES[0], points: points.filter((p) => typeof p.value === 'number').map((p) => ({ date: p.date, value: p.value, flag: p.flag })) }]
  if (series[0].points.length < 2) return null
  const band = def && (def.lo !== undefined || def.hi !== undefined) ? { lo: def.lo, hi: def.hi } : null
  return <TrendChart series={series} unit={unit} band={band} height={height} label={L(`${name} over time`, `সময়ের সাথে ${name}`)} />
}
