import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router'
import { ArrowLeft, BadgeCheck, LoaderCircle, Star, X } from 'lucide-react'
import { cn, initials, toneFor } from '../lib/utils.js'
import { useLang } from '../lib/i18n.jsx'

// ---------------------------------------------------------------------------
// Buttons
// ---------------------------------------------------------------------------
// Every button is a raised pill on the base surface and presses inward.
// "primary" carries the accent colour; only destructive actions are filled.
const BTN_VARIANTS = {
  primary: 'button button--primary',
  secondary: 'button',
  soft: 'button button--primary',
  outline: 'button button--primary',
  white: 'button button--primary',
  ghost: 'button button--flat',
  danger: 'button button--danger',
  'danger-soft': 'button !text-alert-700',
}
const BTN_SIZES = {
  xs: 'h-8 gap-1 px-3 text-[12px]',
  sm: 'h-9 gap-1.5 px-3.5 text-[13px]',
  md: 'h-11 gap-2 px-5 text-[14px]',
  lg: 'h-14 gap-2 px-7 text-[16px]',
}
const ICON_SIZES = { xs: 'size-3.5', sm: 'size-4', md: 'size-[18px]', lg: 'size-5' }

export function Button({ variant = 'primary', size = 'md', icon: Icon, iconRight: IconRight, to, href, block, loading, className, children, ...rest }) {
  const cls = cn(
    'inline-flex shrink-0 items-center justify-center whitespace-nowrap select-none disabled:cursor-not-allowed',
    BTN_VARIANTS[variant], BTN_SIZES[size], block && 'w-full', className,
  )
  const content = (
    <>
      {loading ? <LoaderCircle className={cn(ICON_SIZES[size], 'animate-spin')} /> : Icon && <Icon className={ICON_SIZES[size]} strokeWidth={2.2} />}
      {children}
      {IconRight && <IconRight className={ICON_SIZES[size]} strokeWidth={2.2} />}
    </>
  )
  if (to) return <Link to={to} className={cls} {...rest}>{content}</Link>
  if (href) return <a href={href} target="_blank" rel="noreferrer" className={cls} {...rest}>{content}</a>
  return <button type="button" className={cls} disabled={loading || rest.disabled} {...rest}>{content}</button>
}

export function IconButton({ icon: Icon, label, className, size = 'md', badge, to, ...rest }) {
  const cls = cn(
    'relative inline-grid shrink-0 place-items-center rounded-full text-ink-600 transition hover:text-ink-900 hover:shadow-card active:shadow-inset',
    size === 'sm' ? 'size-9' : 'size-11', className,
  )
  const inner = (
    <>
      <Icon className={size === 'sm' ? 'size-4' : 'size-5'} strokeWidth={2} />
      {badge ? <span className="absolute top-0.5 right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-alert-600 px-1 text-[10px] font-bold text-white ring-2 ring-canvas">{badge > 9 ? '9+' : badge}</span> : null}
    </>
  )
  if (to) return <Link to={to} aria-label={label} title={label} className={cls} {...rest}>{inner}</Link>
  return <button type="button" aria-label={label} title={label} className={cls} {...rest}>{inner}</button>
}

// ---------------------------------------------------------------------------
// Badges & chips
// ---------------------------------------------------------------------------
const BADGE_SOFT = {
  brand: 'bg-brand-50 text-brand-700 ring-brand-600/15',
  azure: 'bg-azure-50 text-azure-700 ring-azure-600/15',
  honey: 'bg-honey-50 text-honey-700 ring-honey-600/20',
  mint: 'bg-mint-50 text-mint-700 ring-mint-600/15',
  alert: 'bg-alert-50 text-alert-700 ring-alert-600/15',
  iris: 'bg-iris-50 text-iris-700 ring-iris-600/15',
  coral: 'bg-coral-50 text-coral-700 ring-coral-600/15',
  ink: 'bg-ink-100 text-ink-700 ring-ink-600/10',
}
const BADGE_SOLID = {
  brand: 'bg-brand-600 text-white ring-transparent',
  azure: 'bg-azure-600 text-white ring-transparent',
  honey: 'bg-honey-500 text-white ring-transparent',
  mint: 'bg-mint-600 text-white ring-transparent',
  alert: 'bg-alert-600 text-white ring-transparent',
  iris: 'bg-iris-600 text-white ring-transparent',
  coral: 'bg-coral-500 text-white ring-transparent',
  ink: 'bg-ink-800 text-white ring-transparent',
}

export function Badge({ tone = 'ink', solid, icon: Icon, className, children, size = 'sm' }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full font-semibold whitespace-nowrap ring-1 ring-inset',
        size === 'xs' ? 'h-5 px-1.5 text-[10.5px]' : 'h-6 px-2 text-[11.5px]',
        (solid ? BADGE_SOLID : BADGE_SOFT)[tone], className,
      )}
    >
      {Icon && <Icon className="size-3" strokeWidth={2.5} />}
      {children}
    </span>
  )
}

export function Chip({ active, onClick, icon: Icon, children, count, className }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex h-9 button shrink-0 snap-start items-center gap-1.5 px-4 text-[13px] whitespace-nowrap',
        active && 'is-active !text-brand-700',
        className,
      )}
    >
      {Icon && <Icon className="size-4" />}
      {children}
      {count != null && <span className={cn('num text-[12px]', 'text-ink-400')}>{count}</span>}
    </button>
  )
}

// ---------------------------------------------------------------------------
// Avatars
// ---------------------------------------------------------------------------
export function Avatar({ src, name, size = 40, color, short, square, verified, className, ring }) {
  const style = { width: size, height: size }
  const text = typeof name === 'string' ? name : name?.en || ''
  const radius = square ? (size >= 56 ? 'rounded-2xl' : 'rounded-xl') : 'rounded-full'
  let inner
  if (src) {
    inner = <img src={src} alt="" className={cn('size-full object-cover', radius)} loading="lazy" />
  } else if (color) {
    inner = (
      <span className={cn('grid size-full place-items-center font-bold tracking-tight text-white', radius)} style={{ backgroundColor: color, fontSize: size * 0.36 }}>
        {short || initials(text)}
      </span>
    )
  } else {
    inner = (
      <span className={cn('grid size-full place-items-center font-bold', radius, toneFor(text))} style={{ fontSize: size * 0.38 }}>
        {initials(text)}
      </span>
    )
  }
  return (
    <span className={cn('relative inline-block shrink-0', ring && 'rounded-full ring-4 ring-canvas', className)} style={style}>
      {inner}
      {verified && (
        <span className="absolute -right-0.5 -bottom-0.5 grid place-items-center rounded-full bg-canvas" style={{ width: Math.max(14, size * 0.36), height: Math.max(14, size * 0.36) }}>
          <BadgeCheck className="size-[85%] text-brand-600" fill="currentColor" stroke="white" strokeWidth={2.2} />
        </span>
      )}
    </span>
  )
}

export function ActorAvatar({ info, size = 44, verified = false, className }) {
  const { t } = useLang()
  if (!info) return <Avatar name="?" size={size} className={className} />
  if (info.kind === 'viora') {
    return (
      <span className={cn('grid shrink-0 place-items-center inset rounded-xl bg-canvas', className)} style={{ width: size, height: size }}>
        <img src="/brand/viora-mark.png" alt="" className="w-[72%]" />
      </span>
    )
  }
  if (info.kind === 'facility') return <Avatar name={t(info.name)} color={info.color} short={info.short} square size={size} verified={verified} className={className} />
  return <Avatar src={info.photo} name={t(info.name)} size={size} verified={verified} className={className} />
}

// ---------------------------------------------------------------------------
// Overlays
// ---------------------------------------------------------------------------
export function Modal({ open, onClose, title, subtitle, children, size = 'md', footer, bare, className }) {
  const panelRef = useRef(null)
  // Kept in a ref so a parent that re-renders every second (live countdowns)
  // cannot re-run the effect below and pull focus out of a field.
  const closeRef = useRef(onClose)
  useEffect(() => { closeRef.current = onClose })
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') closeRef.current?.()
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    const before = document.activeElement
    document.body.style.overflow = 'hidden'
    if (!panelRef.current?.contains(before)) panelRef.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
      before?.focus?.()
    }
  }, [open])

  if (!open) return null
  const width = { sm: 'sm:max-w-sm', md: 'sm:max-w-md', lg: 'sm:max-w-lg', xl: 'sm:max-w-2xl', '2xl': 'sm:max-w-4xl' }[size]
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-ink-950/40 animate-fade-in" onClick={onClose} />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : undefined}
        className={cn(
          'relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-canvas shadow-pop outline-none animate-sheet sm:rounded-3xl sm:animate-pop',
          width, className,
        )}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-ink-200 sm:hidden" />
        {!bare && (title || onClose) && (
          <div className="flex shrink-0 items-start gap-3 px-5 pt-3 pb-1 sm:px-6 sm:pt-5">
            <div className="min-w-0 flex-1">
              {title && <h2 className="text-[18px] leading-tight font-bold text-ink-900">{title}</h2>}
              {subtitle && <p className="mt-1 text-[14px] text-ink-500">{subtitle}</p>}
            </div>
            {onClose && <IconButton icon={X} label="Close" size="sm" onClick={onClose} className="-mt-0.5 -mr-2" />}
          </div>
        )}
        <div className={cn('min-h-0 flex-1 overflow-y-auto', !bare && 'px-5 pt-3 pb-5 sm:px-6 sm:pb-6')}>{children}</div>
        {footer && <div className="safe-bottom shrink-0 bg-canvas px-5 py-4 shadow-[0_-6px_16px_var(--neu-dark)] sm:px-6">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export function Popover({ trigger, children, align = 'right', className }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])
  return (
    <div className="relative" ref={ref}>
      {trigger({ open, toggle: () => setOpen((v) => !v) })}
      {open && (
        <div
          className={cn('absolute top-full z-50 mt-1.5 min-w-52 overflow-hidden inset rounded-2xl bg-canvas py-1.5 shadow-pop animate-pop', align === 'right' ? 'right-0' : 'left-0', className)}
          onClick={() => setOpen(false)}
        >
          {children}
        </div>
      )}
    </div>
  )
}

export function MenuItem({ icon: Icon, children, onClick, to, danger }) {
  const cls = cn('flex w-full items-center gap-3 px-4 py-2.5 text-left text-[14px] font-medium transition hover:bg-ink-50', danger ? 'text-alert-600' : 'text-ink-700')
  const inner = (
    <>
      {Icon && <Icon className="size-[18px] shrink-0 opacity-80" />}
      <span className="min-w-0 flex-1">{children}</span>
    </>
  )
  if (to) return <Link to={to} className={cls}>{inner}</Link>
  return <button type="button" className={cls} onClick={onClick}>{inner}</button>
}

// ---------------------------------------------------------------------------
// Layout bits
// ---------------------------------------------------------------------------
export function PageHeader({ title, subtitle, back, actions, eyebrow, className }) {
  const navigate = useNavigate()
  return (
    <div className={cn('flex items-start gap-3', className)}>
      {back && (
        <IconButton
          icon={ArrowLeft}
          label="Back"
          className="-ml-2 shadow-card lg:hidden"
          onClick={() => (typeof back === 'string' ? navigate(back) : window.history.length > 1 ? navigate(-1) : navigate('/'))}
        />
      )}
      <div className="min-w-0 flex-1">
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        <h1 className="text-[22px] leading-tight font-bold tracking-tight text-ink-900 sm:text-[26px]">{title}</h1>
        {subtitle && <p className="mt-1 text-[14px] text-ink-500 sm:text-[15px]">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  )
}

export function SectionTitle({ title, action, className, sub }) {
  return (
    <div className={cn('mb-3 flex items-end justify-between gap-3', className)}>
      <div className="min-w-0">
        <h2 className="text-[16px] font-bold text-ink-900">{title}</h2>
        {sub && <p className="mt-0.5 text-[13px] text-ink-500">{sub}</p>}
      </div>
      {action}
    </div>
  )
}

export function Card({ className, children, ...rest }) {
  return <div className={cn('card', className)} {...rest}>{children}</div>
}

export function EmptyState({ icon: Icon, title, body, action, className }) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-10 text-center', className)}>
      {Icon && (
        <span className="mb-4 grid size-14 place-items-center inset rounded-2xl text-ink-500">
          <Icon className="size-7" />
        </span>
      )}
      <p className="text-[16px] font-bold text-ink-900">{title}</p>
      {body && <p className="mt-1 max-w-sm text-[14px] text-ink-500">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Tabs({ value, onChange, items, className, size = 'md' }) {
  return (
    <div role="tablist" className={cn('scroll-x -mx-2 gap-2.5 px-2 py-2', className)}>
      {items.map((it) => {
        const active = it.value === value
        return (
          <button
            key={it.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(it.value)}
            className={cn('button inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap', size === 'sm' ? 'h-9 px-4 text-[13px]' : 'h-11 px-5 text-[14px]', active && 'is-active !text-brand-700')}
          >
            {it.icon && <it.icon className="size-4" />}
            {it.label}
            {it.count != null && <span className="num text-[12px] text-ink-400">{it.count}</span>}
          </button>
        )
      })}
    </div>
  )
}

export function Segmented({ value, onChange, items, className }) {
  return (
    <div className={cn('inset inline-flex gap-1 !rounded-full p-1.5', className)}>
      {items.map((it) => (
        <button
          key={it.value}
          type="button"
          aria-pressed={it.value === value}
          onClick={() => onChange(it.value)}
          className={cn(
            'inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full px-4 text-[13px] font-semibold whitespace-nowrap transition duration-150',
            it.value === value ? 'text-brand-700 shadow-card' : 'text-ink-500 hover:text-ink-800',
          )}
        >
          {it.icon && <it.icon className="size-4" />}
          {it.label}
        </button>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Form controls
// ---------------------------------------------------------------------------
export function Field({ label, hint, error, children, className, optional }) {
  const { L } = useLang()
  return (
    <label className={cn('block', className)}>
      {label && (
        <span className="label">
          {label}
          {optional && <span className="ml-1 font-normal text-ink-400">({L('optional', 'ঐচ্ছিক')})</span>}
        </span>
      )}
      {children}
      {error ? <span className="mt-1.5 block text-[13px] font-medium text-alert-600">{error}</span> : hint ? <span className="mt-1.5 block text-[12.5px] text-ink-500">{hint}</span> : null}
    </label>
  )
}

export function Switch({ checked, onChange, label, description }) {
  const id = useId()
  return (
    <div className="flex items-center gap-4">
      <div className="min-w-0 flex-1">
        <p id={id} className="text-[14.5px] font-semibold text-ink-800">{label}</p>
        {description && <p className="text-[13px] text-ink-500">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={id}
        onClick={() => onChange(!checked)}
        className={cn('relative h-7 w-12 shrink-0 rounded-full transition', 'shadow-inset')}
      >
        <span className={cn('absolute top-1 size-5 rounded-full transition-all duration-150', checked ? 'left-6 bg-brand-500' : 'left-1 bg-ink-300')} />
      </button>
    </div>
  )
}

export function Stars({ value, size = 14, className }) {
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)} aria-label={`${value.toFixed(1)} of 5`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)))
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <Star className="absolute inset-0 text-ink-200" fill="currentColor" strokeWidth={0} style={{ width: size, height: size }} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star className="text-honey-400" fill="currentColor" strokeWidth={0} style={{ width: size, height: size }} />
            </span>
          </span>
        )
      })}
    </span>
  )
}

export function StarInput({ value, onChange }) {
  const { L } = useLang()
  const labels = [L('Poor', 'খারাপ'), L('Fair', 'মোটামুটি'), L('Good', 'ভালো'), L('Very good', 'খুব ভালো'), L('Excellent', 'অসাধারণ')]
  return (
    <div className="flex items-center gap-3">
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <button key={i} type="button" onClick={() => onChange(i)} aria-label={`${i}`} className="rounded-lg p-0.5 transition hover:scale-110">
            <Star className={cn('size-8', i <= value ? 'text-honey-400' : 'text-ink-200')} fill="currentColor" strokeWidth={0} />
          </button>
        ))}
      </div>
      {value > 0 && <span className="text-[14px] font-semibold text-ink-700">{labels[value - 1]}</span>}
    </div>
  )
}

export function Spinner({ className }) {
  return <LoaderCircle className={cn('size-5 animate-spin text-brand-600', className)} />
}

// Circular countdown ring (value 0..1 remaining)
export function Ring({ value, size = 56, stroke = 5, tone = 'brand', children }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const color = { brand: 'stroke-brand-600', alert: 'stroke-alert-500', honey: 'stroke-honey-500', mint: 'stroke-mint-500', white: 'stroke-white' }[tone]
  return (
    <span className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" className={tone === 'white' ? 'stroke-white/20' : 'stroke-ink-150'} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" className={cn(color, 'transition-[stroke-dashoffset] duration-1000 ease-linear')} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0, Math.min(1, value)))} />
      </svg>
      <span className="absolute inset-0 grid place-items-center">{children}</span>
    </span>
  )
}

export function Stat({ label, value, sub, icon: Icon, tone = 'blue', className }) {
  return (
    <div className={cn('card p-4', className)}>
      <div className="flex items-center gap-2.5">
        {Icon && (
          <span className={cn('chip chip--sm max-sm:hidden', tone === 'pink' && 'chip--pink')}>
            <Icon className="size-[18px]" />
          </span>
        )}
        <p className="text-[13px] font-semibold text-ink-500">{label}</p>
      </div>
      <p className="num mt-3 text-[26px] leading-none font-bold tracking-tight text-ink-900">{value}</p>
      {sub && <p className="mt-1.5 text-[12.5px] text-ink-500">{sub}</p>}
    </div>
  )
}

export function Divider({ className }) {
  return <hr className={cn('border-transparent shadow-card', className)} />
}

export function InfoNote({ icon: Icon, tone = 'brand', children, className }) {
  const cls = {
    brand: 'inset !border-transparent text-ink-700',
    alert: 'bg-alert-50 text-alert-800 border-alert-100',
    honey: 'bg-honey-50 text-honey-800 border-honey-100',
    azure: 'bg-azure-50 text-azure-800 border-azure-100',
    ink: 'bg-ink-50 text-ink-700 border-transparent shadow-card',
    mint: 'bg-mint-50 text-mint-800 border-mint-100',
  }[tone]
  return (
    <div className={cn('flex gap-2.5 rounded-2xl border px-3.5 py-3 text-[13.5px] leading-snug', cls, className)}>
      {Icon && <Icon className="mt-px size-[18px] shrink-0" />}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}
