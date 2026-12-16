import { useEffect, useMemo } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import { Link } from 'react-router'
import { Navigation } from 'lucide-react'
import { useLang } from '../lib/i18n.jsx'
import { facilityTypeLabel } from '../lib/selectors.js'
import { googleDirections, openState } from '../lib/utils.js'
import { cn } from '../lib/utils.js'

const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

const TYPE_COLOR = { hospital: '#da4545', diagnostic: '#d98c1b', clinic: '#2f6bdb' }

function pinIcon(facility, active) {
  const color = TYPE_COLOR[facility.type] || '#0c7182'
  const size = active ? 40 : 32
  return L.divIcon({
    className: 'vio-pin',
    iconSize: [size, size + 8],
    iconAnchor: [size / 2, size + 6],
    popupAnchor: [0, -size],
    html: `<div style="position:relative;width:${size}px;height:${size + 8}px;filter:drop-shadow(0 4px 6px rgb(11 18 36 / .28))">
      <div style="position:absolute;inset:0 0 8px 0;background:${color};border:2.5px solid #fff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);"></div>
      <div style="position:absolute;top:0;left:0;width:${size}px;height:${size}px;display:grid;place-items:center;color:#fff;font:800 ${active ? 13 : 11}px/1 'Plus Jakarta Sans Variable',sans-serif;letter-spacing:-.02em">${facility.short}</div>
    </div>`,
  })
}

const youIcon = L.divIcon({
  className: 'vio-pin',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
  html: `<span style="position:relative;display:block;width:22px;height:22px">
    <span class="animate-ping" style="position:absolute;inset:0;border-radius:9999px;background:rgb(47 107 219 / .35)"></span>
    <span style="position:absolute;inset:4px;border-radius:9999px;background:#2f6bdb;border:3px solid #fff;box-shadow:0 1px 4px rgb(0 0 0 / .3)"></span>
  </span>`,
})

function FlyTo({ target, zoom }) {
  const map = useMap()
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], zoom ?? Math.max(map.getZoom(), 14), { duration: 0.6 })
  }, [map, target, zoom])
  return null
}

function FitTo({ points, padding = 36 }) {
  const map = useMap()
  const key = points.map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join('|')
  useEffect(() => {
    if (points.length < 2) return
    map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])), { padding: [padding, padding], maxZoom: 15 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key, padding])
  return null
}

function Resize() {
  const map = useMap()
  useEffect(() => {
    const id = setTimeout(() => map.invalidateSize(), 150)
    return () => clearTimeout(id)
  }, [map])
  return null
}

export function FacilityPopup({ facility, now }) {
  const { L: tr, t, n } = useLang()
  const state = openState(facility, now)
  return (
    <div className="w-60 p-3.5">
      <p className="text-[14px] leading-snug font-bold text-ink-900">{t(facility.name)}</p>
      <p className="mt-0.5 text-[12.5px] text-ink-500">
        {t(facilityTypeLabel(facility.type))}
        {facility.km != null && <> · {n(facility.km.toFixed(1))} {tr('km', 'কিমি')}</>}
      </p>
      <p className={cn('mt-1 text-[12.5px] font-semibold', state.open ? 'text-mint-700' : 'text-alert-600')}>
        {state.always ? tr('Open 24 hours', '২৪ ঘণ্টা খোলা') : state.open ? tr('Open now', 'এখন খোলা') : tr('Closed now', 'এখন বন্ধ')}
      </p>
      <div className="mt-3 flex gap-2">
        <Link to={`/facility/${facility.id}`} className="inline-flex h-8 flex-1 items-center justify-center rounded-lg bg-brand-600 text-[12.5px] font-semibold !text-white hover:bg-brand-700">
          {tr('View', 'দেখুন')}
        </Link>
        <a href={googleDirections(facility.lat, facility.lng)} target="_blank" rel="noreferrer" className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg border border-ink-200 text-[12.5px] font-semibold !text-ink-800 hover:bg-ink-50">
          <Navigation className="size-3.5" /> {tr('Directions', 'দিকনির্দেশ')}
        </a>
      </div>
    </div>
  )
}

export default function MapView({ facilities, you, selectedId, onSelect, interactive = true, className, now, fit = true, zoom = 14 }) {
  const selected = facilities.find((f) => f.id === selectedId) || null
  const points = useMemo(() => (fit ? [...(you ? [you] : []), ...facilities.slice(0, 6)] : []), [fit, you, facilities])
  return (
    <MapContainer
      center={[you?.lat ?? 23.8069, you?.lng ?? 90.3687]}
      zoom={zoom}
      zoomControl={interactive}
      dragging={interactive}
      scrollWheelZoom={interactive}
      doubleClickZoom={interactive}
      touchZoom={interactive}
      keyboard={interactive}
      className={cn('z-0 size-full', className)}
    >
      <TileLayer url={TILES} attribution={ATTRIBUTION} maxZoom={19} />
      <Resize />
      {fit && <FitTo points={points} />}
      {selected && <FlyTo target={selected} zoom={15} />}
      {you && <Marker position={[you.lat, you.lng]} icon={youIcon} interactive={false} />}
      {facilities.map((f) => (
        <Marker
          key={f.id}
          position={[f.lat, f.lng]}
          icon={pinIcon(f, f.id === selectedId)}
          eventHandlers={{ click: () => onSelect?.(f.id) }}
        >
          {interactive && (
            <Popup closeButton={false}>
              <FacilityPopup facility={f} now={now} />
            </Popup>
          )}
        </Marker>
      ))}
    </MapContainer>
  )
}
