import { cn } from '../lib/utils.js'

export function Logo({ className, white, compact, size = 'md' }) {
  const h = { sm: ['h-6', 'h-[18px]'], md: ['h-7', 'h-[22px]'], lg: ['h-10', 'h-8'] }[size]
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-2', className)}>
      <img src="/brand/viora-mark.png" alt={compact ? 'Viora' : ''} className={cn(h[0], 'w-auto')} />
      {!compact && <img src={white ? '/brand/viora-wordmark-white.png' : '/brand/viora-wordmark.png'} alt="Viora" className={cn(h[1], 'w-auto')} />}
    </span>
  )
}

export function LogoStacked({ className }) {
  return <img src="/brand/viora-logo-stacked.png" alt="Viora · Unified National Health Record" className={className} />
}
