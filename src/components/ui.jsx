import { useEffect } from 'react'
import {
  CheckCircle2,
  FlaskConical,
  Inbox,
  Loader2,
  ReceiptText,
  X,
} from 'lucide-react'
import { isPastDue } from '../lib/format'

export function cx(...parts) {
  return parts.filter(Boolean).join(' ')
}

const buttonVariants = {
  primary:
    'bg-indigo-600 text-white shadow-sm shadow-indigo-200 hover:bg-indigo-700 active:bg-indigo-800 disabled:bg-indigo-300 disabled:shadow-none',
  secondary:
    'border border-slate-300 bg-white text-slate-700 shadow-sm hover:bg-slate-50 active:bg-slate-100',
  ghost: 'text-slate-600 hover:bg-slate-100 active:bg-slate-200',
  danger: 'bg-rose-600 text-white shadow-sm hover:bg-rose-700 active:bg-rose-800',
  dangerGhost: 'text-rose-600 hover:bg-rose-50 active:bg-rose-100',
  success: 'bg-emerald-600 text-white shadow-sm hover:bg-emerald-700',
}

const buttonSizes = {
  sm: 'h-9 gap-1.5 px-3 text-sm',
  md: 'h-10 gap-2 px-4 text-sm',
  lg: 'h-12 gap-2 px-6 text-base',
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className = '',
  children,
  disabled,
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cx(
        'inline-flex items-center justify-center rounded-xl font-medium transition disabled:cursor-not-allowed',
        buttonVariants[variant],
        buttonSizes[size],
        className,
      )}
      {...props}
    >
      {loading && <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
}

export function Input({ className = '', ...props }) {
  return (
    <input
      className={cx(
        'h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100',
        className,
      )}
      {...props}
    />
  )
}

export function Textarea({ className = '', ...props }) {
  return (
    <textarea
      className={cx(
        'w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100',
        className,
      )}
      {...props}
    />
  )
}

export function Field({ label, htmlFor, hint, error, children }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-rose-600">{error}</p>
      ) : hint ? (
        <p className="text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  )
}

export function Card({ className = '', children }) {
  return (
    <div className={cx('rounded-2xl border border-slate-200 bg-white shadow-sm', className)}>
      {children}
    </div>
  )
}

const badgeTones = {
  gray: 'bg-slate-100 text-slate-600',
  indigo: 'bg-indigo-50 text-indigo-700',
  emerald: 'bg-emerald-50 text-emerald-700',
  rose: 'bg-rose-50 text-rose-700',
  amber: 'bg-amber-50 text-amber-700',
}

export function Badge({ tone = 'gray', className = '', children }) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

export function BillStatusBadge({ bill }) {
  if (bill.paid) return <Badge tone="emerald">ชำระแล้ว</Badge>
  if (isPastDue(bill.due_date)) return <Badge tone="rose">ค้างชำระ</Badge>
  return <Badge tone="amber">รอชำระ</Badge>
}

export function Modal({ open, onClose, title, description, children, footer, size = 'md' }) {
  useEffect(() => {
    if (!open) return
    function onKey(event) {
      if (event.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null

  const sizeClass = { sm: 'sm:max-w-md', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl' }[size]

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className={cx(
          'relative flex max-h-[92dvh] w-full flex-col rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl',
          sizeClass,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="-m-1 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="ปิด"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="border-t border-slate-100 px-5 py-3">{footer}</div>}
      </div>
    </div>
  )
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'ยืนยัน',
  loading = false,
  onConfirm,
  onClose,
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            ยกเลิก
          </Button>
          <Button variant="danger" onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </div>
      }
    />
  )
}

export function EmptyState({ icon: Icon = Inbox, title, description, action, className = '' }) {
  return (
    <div className={cx('flex flex-col items-center justify-center px-6 py-14 text-center', className)}>
      <div className="grid size-14 place-items-center rounded-2xl bg-slate-100 text-slate-400">
        <Icon className="size-7" />
      </div>
      <h3 className="mt-4 font-medium text-slate-900">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function PageLoader({ label = 'กำลังโหลด...' }) {
  return (
    <div className="flex min-h-[50dvh] flex-col items-center justify-center gap-3 text-slate-500">
      <Loader2 className="size-6 animate-spin text-indigo-600" />
      <p className="text-sm">{label}</p>
    </div>
  )
}

export function StatCard({ label, value, hint, icon: Icon = ReceiptText, tone = 'indigo' }) {
  const tones = {
    indigo: 'bg-indigo-50 text-indigo-600',
    rose: 'bg-rose-50 text-rose-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    slate: 'bg-slate-100 text-slate-600',
  }
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500 sm:text-sm">{label}</p>
          <p className="mt-1.5 truncate text-xl font-semibold tracking-tight text-slate-900 tabular-nums sm:text-2xl">
            {value}
          </p>
          {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>
        <div className={cx('grid size-10 shrink-0 place-items-center rounded-xl', tones[tone])}>
          <Icon className="size-5" />
        </div>
      </div>
    </Card>
  )
}

export function BillIcon({ bill }) {
  const cls = bill.paid
    ? 'bg-emerald-50 text-emerald-600'
    : isPastDue(bill.due_date)
      ? 'bg-rose-50 text-rose-600'
      : 'bg-amber-50 text-amber-600'
  const Icon = bill.paid ? CheckCircle2 : ReceiptText
  return (
    <div className={cx('grid size-11 shrink-0 place-items-center rounded-xl', cls)}>
      <Icon className="size-5" />
    </div>
  )
}

export function Logo({ compact = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid size-10 place-items-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-200">
        <ReceiptText className="size-5" />
      </div>
      <div className="leading-tight">
        <div className="font-semibold tracking-tight text-slate-900">BillCheck</div>
        {!compact && <div className="text-[11px] text-slate-500">ตรวจยอดค่ามือถือ</div>}
      </div>
    </div>
  )
}

export function DemoBanner({ className = '', hint, onReset }) {
  return (
    <div
      className={cx(
        'flex flex-col gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900 sm:flex-row sm:items-center sm:justify-between',
        className,
      )}
    >
      <div className="flex items-start gap-2">
        <FlaskConical className="mt-0.5 size-4 shrink-0 text-sky-600" />
        <div>
          <p className="font-medium">โหมดสาธิต — ยังไม่เชื่อมต่อฐานข้อมูลจริง</p>
          <p className="mt-0.5 text-xs text-sky-700">
            ข้อมูลตัวอย่างเก็บในเบราว์เซอร์นี้{hint ? ` · ${hint}` : ''}
          </p>
        </div>
      </div>
      {onReset && (
        <Button size="sm" variant="secondary" onClick={onReset} className="self-start sm:self-auto">
          รีเซ็ตข้อมูลตัวอย่าง
        </Button>
      )}
    </div>
  )
}

export function ConfigNotice({ className = '' }) {
  return (
    <div
      className={cx(
        'rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900',
        className,
      )}
    >
      <p className="font-semibold">ยังไม่ได้เชื่อมต่อฐานข้อมูล Supabase</p>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-amber-800">
        <li>สร้างโปรเจกต์ที่ supabase.com แล้วรันไฟล์ <code className="font-mono">supabase/schema.sql</code></li>
        <li>คัดลอก Project URL และ anon key ใส่ไฟล์ <code className="font-mono">.env.local</code></li>
        <li>รีสตาร์ท dev server อีกครั้ง</li>
      </ol>
      <p className="mt-2 text-xs text-amber-700">รายละเอียดทั้งหมดอยู่ใน README ของโปรเจกต์</p>
    </div>
  )
}
