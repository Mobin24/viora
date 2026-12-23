import { cn } from '../lib/utils.js'

export function Logo({ className, compact, size = 'md' }) {
  const h = { sm: ['h-6', 'h-[18px]'], md: ['h-7', 'h-[22px]'], lg: ['h-10', 'h-8'] }[size]
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-2', className)}>
      <img src="/brand/viora-mark.png" alt={compact ? 'Viora' : ''} className={cn(h[0], 'w-auto dark:brightness-150')} />
      {!compact && <img src="/brand/viora-wordmark.png" alt="Viora" className={cn(h[1], 'w-auto dark:hidden')} />}
      {!compact && <img src="/brand/viora-wordmark-white.png" alt="Viora" className={cn(h[1], 'hidden w-auto dark:block')} />}
    </span>
  )
}

export function LogoMark({ className }) {
  return <img src="/brand/viora-mark.png" alt="" className={cn('w-auto dark:brightness-150', className)} />
}
