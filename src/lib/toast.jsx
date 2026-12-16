import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { CircleCheck, CircleAlert, Info, X } from 'lucide-react'
import { Modal, Button } from '../components/ui.jsx'
import { useLang } from './i18n.jsx'

const ToastContext = createContext(null)

const ICONS = {
  success: <CircleCheck className="size-5 shrink-0 text-mint-400" />,
  error: <CircleAlert className="size-5 shrink-0 text-alert-400" />,
  info: <Info className="size-5 shrink-0 text-pulse-400" />,
}

function ToastItem({ item, onDismiss }) {
  useEffect(() => {
    const id = setTimeout(() => onDismiss(item.id), item.duration ?? 4200)
    return () => clearTimeout(id)
  }, [item.id, item.duration, onDismiss])

  return (
    <div role="status" className="pointer-events-auto flex w-full items-start gap-3 rounded-2xl bg-ink-900 px-4 py-3 text-[14px] text-white shadow-pop animate-rise sm:w-[380px]">
      {ICONS[item.tone || 'success']}
      <div className="min-w-0 flex-1 pt-px">
        <p className="font-semibold leading-snug">{item.message}</p>
        {item.body && <p className="mt-0.5 leading-snug text-white/70">{item.body}</p>}
      </div>
      {item.action && (
        <button
          className="shrink-0 rounded-lg px-2 py-0.5 font-bold text-pulse-400 hover:bg-white/10"
          onClick={() => {
            item.action.onClick()
            onDismiss(item.id)
          }}
        >
          {item.action.label}
        </button>
      )}
      <button aria-label="Dismiss" className="-mr-1 shrink-0 rounded-lg p-0.5 text-white/50 hover:bg-white/10 hover:text-white" onClick={() => onDismiss(item.id)}>
        <X className="size-4" />
      </button>
    </div>
  )
}

export function ToastProvider({ children }) {
  const { L } = useLang()
  const [items, setItems] = useState([])
  const [ask, setAsk] = useState(null)

  const dismiss = useCallback((id) => setItems((list) => list.filter((t) => t.id !== id)), [])
  const toast = useCallback((message, opts = {}) => {
    const id = `t-${Math.random().toString(36).slice(2, 9)}`
    setItems((list) => [...list.slice(-2), { id, message, ...opts }])
    return id
  }, [])
  const confirm = useCallback((opts) => new Promise((resolve) => setAsk({ ...opts, resolve })), [])

  const close = (result) => {
    ask?.resolve(result)
    setAsk(null)
  }

  const value = useMemo(() => ({ toast, confirm }), [toast, confirm])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-3 bottom-[84px] z-[70] flex flex-col items-center gap-2 sm:inset-x-auto sm:bottom-6 sm:left-6 sm:items-start lg:bottom-6">
        {items.map((item) => (
          <ToastItem key={item.id} item={item} onDismiss={dismiss} />
        ))}
      </div>
      <Modal open={!!ask} onClose={() => close(false)} size="sm" title={ask?.title}>
        {ask?.body && <p className="text-[15px] leading-relaxed text-ink-600">{ask.body}</p>}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => close(false)}>
            {ask?.cancelLabel || L('Cancel', 'বাতিল')}
          </Button>
          <Button variant={ask?.tone === 'danger' ? 'danger' : 'primary'} onClick={() => close(true)}>
            {ask?.confirmLabel || L('Confirm', 'নিশ্চিত করুন')}
          </Button>
        </div>
      </Modal>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
