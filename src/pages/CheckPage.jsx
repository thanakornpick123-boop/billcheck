import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  CircleAlert,
  Clock3,
  Phone,
  ReceiptText,
  Search,
  ShieldCheck,
  Smartphone,
  Wallet,
} from 'lucide-react'
import { isDemoMode, supabase } from '../lib/supabase'
import { formatPhone, isValidThaiPhone, normalizePhone } from '../lib/phone'
import {
  daysLate,
  formatDate,
  formatMoney,
  formatPeriod,
  isPastDue,
  summarizeBills,
  todayISO,
} from '../lib/format'
import {
  Badge,
  BillIcon,
  BillStatusBadge,
  Button,
  Card,
  ConfigNotice,
  DemoBanner,
  EmptyState,
  Field,
  Input,
  Logo,
  cx,
} from '../components/ui'

const FILTERS = [
  { key: 'all', label: 'ทั้งหมด' },
  { key: 'unpaid', label: 'ค้างชำระ' },
  { key: 'paid', label: 'ชำระแล้ว' },
]

export default function CheckPage() {
  const [input, setInput] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [searchedPhone, setSearchedPhone] = useState('')
  const [hasSearched, setHasSearched] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    const phone = normalizePhone(input)
    if (!isValidThaiPhone(phone)) {
      setError('กรุณากรอกเบอร์มือถือ 10 หลัก ขึ้นต้นด้วย 0')
      return
    }
    if (!supabase) {
      setError('ยังไม่ได้เชื่อมต่อฐานข้อมูล — ดูวิธีตั้งค่าในไฟล์ README')
      return
    }
    setLoading(true)
    try {
      const { data, error: rpcError } = await supabase.rpc('lookup_bills', {
        p_phone: phone,
      })
      if (rpcError) throw rpcError
      setResult(data)
      setSearchedPhone(phone)
      setHasSearched(true)
    } catch (err) {
      setResult(null)
      setHasSearched(false)
      setError(err?.message || 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-slate-50">
      <header className="sticky top-0 z-10 border-b border-slate-200/70 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <Link
            to="/admin/login"
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            สำหรับแอดมิน
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-14 pt-8 sm:px-6 sm:pt-12">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
            <ShieldCheck className="size-3.5" />
            ตรวจสอบได้เองตลอด 24 ชั่วโมง
          </span>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            ตรวจยอดค้างชำระค่ามือถือ
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 sm:text-base">
            กรอกเบอร์โทรเพื่อดูยอดค้างชำระ เดือนที่ค้างชำระ และประวัติการชำระบิลของคุณ
          </p>
        </div>

        {isDemoMode && <DemoBanner className="mt-6" hint="ลองเบอร์ 081-234-5678" />}
        {!supabase && <ConfigNotice className="mt-6" />}

        <form
          onSubmit={handleSubmit}
          className="mt-6 rounded-3xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-200/50 sm:p-6"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Field label="เบอร์มือถือ" htmlFor="phone" hint="ตัวอย่าง 081-234-5678" error={error}>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="0812345678"
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    className="pl-10 text-base tracking-wide"
                  />
                </div>
              </Field>
            </div>
            <Button type="submit" size="lg" loading={loading} className="sm:w-auto">
              {!loading && <Search className="size-4" />}
              ตรวจสอบ
            </Button>
          </div>
        </form>

        <section className="mt-8">
          {hasSearched && result ? (
            <ResultPanel data={result} phone={searchedPhone} />
          ) : hasSearched ? (
            <Card>
              <EmptyState
                icon={Search}
                title="ไม่พบข้อมูลของเบอร์นี้"
                description={`ไม่พบบิลสำหรับเบอร์ ${formatPhone(searchedPhone)} ในระบบ กรุณาตรวจสอบเบอร์อีกครั้ง หรือติดต่อผู้ให้บริการ`}
              />
            </Card>
          ) : (
            <HowItWorks />
          )}
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center justify-between gap-2 px-4 text-center text-xs text-slate-500 sm:flex-row sm:text-left">
          <p>BillCheck — ข้อมูลบิลแสดงเฉพาะเบอร์ที่ทำรายการ</p>
          <p>หากยอดไม่ถูกต้อง กรุณาติดต่อผู้ให้บริการ</p>
        </div>
      </footer>
    </div>
  )
}

function HowItWorks() {
  const steps = [
    {
      icon: Smartphone,
      title: 'กรอกเบอร์มือถือ',
      description: 'ใช้เบอร์ที่ลงทะเบียนกับบิล 10 หลัก',
    },
    {
      icon: ReceiptText,
      title: 'ดูบิลและยอดค้าง',
      description: 'เห็นยอดค้างรวมและเดือนที่เลยกำหนดชำระ',
    },
    {
      icon: Wallet,
      title: 'ชำระตามกำหนด',
      description: 'ตรวจประวัติการจ่ายย้อนหลังได้ทุกเดือน',
    },
  ]
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {steps.map((step, index) => (
        <Card key={step.title} className="p-4">
          <div className="flex items-center gap-2">
            <div className="grid size-9 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
              <step.icon className="size-4" />
            </div>
            <span className="text-xs font-medium text-slate-400">ขั้นที่ {index + 1}</span>
          </div>
          <h3 className="mt-3 font-medium text-slate-900">{step.title}</h3>
          <p className="mt-1 text-sm text-slate-500">{step.description}</p>
        </Card>
      ))}
    </div>
  )
}

function ResultPanel({ data, phone }) {
  const [filter, setFilter] = useState('all')
  const bills = data?.bills ?? []
  const customer = data?.customer ?? {}
  const summary = summarizeBills(bills)

  const filtered = bills.filter((bill) => {
    if (filter === 'paid') return bill.paid
    if (filter === 'unpaid') return !bill.paid
    return true
  })

  const counts = {
    all: bills.length,
    unpaid: summary.unpaid.length,
    paid: summary.paid.length,
  }

  return (
    <Card className="overflow-hidden">
      <div className="border-b border-slate-100 bg-gradient-to-br from-indigo-50 via-white to-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">บัญชีมือถือ</p>
            <p className="mt-0.5 truncate text-lg font-semibold text-slate-900">
              {customer.name || 'ไม่ระบุชื่อ'}
            </p>
            <p className="font-mono text-sm text-slate-600">
              {formatPhone(customer.phone || phone)}
            </p>
          </div>
          {summary.isOverdue ? (
            <Badge tone="rose">
              <CircleAlert className="size-3.5" />
              ค้างชำระ {summary.overdue.length} เดือน
            </Badge>
          ) : summary.outstanding > 0 ? (
            <Badge tone="amber">
              <Clock3 className="size-3.5" />
              มีบิลรอชำระ
            </Badge>
          ) : (
            <Badge tone="emerald">
              <CheckCircle2 className="size-3.5" />
              ไม่มียอดค้างชำระ
            </Badge>
          )}
        </div>

        <div className="mt-5">
          <p className="text-sm text-slate-500">ยอดค้างชำระรวม</p>
          <p
            className={cx(
              'mt-1 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl',
              summary.outstanding > 0 ? 'text-rose-600' : 'text-emerald-600',
            )}
          >
            {formatMoney(summary.outstanding)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            บิลทั้งหมด {summary.total} รายการ · รอชำระ {summary.unpaid.length} · ชำระแล้ว{' '}
            {summary.paid.length}
          </p>
        </div>

        {summary.isOverdue && (
          <div className="mt-4 rounded-xl border border-rose-100 bg-rose-50/70 p-3">
            <p className="flex items-center gap-1.5 text-sm font-medium text-rose-700">
              <CircleAlert className="size-4" />
              เดือนที่เลยกำหนดชำระ
            </p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {summary.overdue.map((bill) => (
                <li
                  key={bill.id}
                  className="rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-sm"
                >
                  <span className="font-medium text-rose-700">{formatPeriod(bill.period)}</span>
                  <span className="ml-1.5 text-xs text-rose-500">
                    เลย {daysLate(bill.due_date)} วัน
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="flex gap-1.5 overflow-x-auto px-4 pt-4 sm:px-5" role="tablist">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={filter === item.key}
            onClick={() => setFilter(item.key)}
            className={cx(
              'rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap transition',
              filter === item.key
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-100',
            )}
          >
            {item.label} ({counts[item.key]})
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="ไม่มีบิลในหมวดนี้"
          description="ลองเปลี่ยนตัวกรองเพื่อดูรายการอื่น"
        />
      ) : (
        <ul className="mt-2 divide-y divide-slate-100 px-4 pb-4 sm:px-5">
          {filtered.map((bill) => (
            <li
              key={bill.id}
              className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <BillIcon bill={bill} />
                <div className="min-w-0">
                  <p className="font-medium text-slate-900">{formatPeriod(bill.period)}</p>
                  <p className="text-xs text-slate-500">
                    ครบกำหนด {formatDate(bill.due_date)}
                    {bill.paid && bill.paid_at ? ` · ชำระเมื่อ ${formatDate(bill.paid_at)}` : ''}
                  </p>
                  {!bill.paid && isPastDue(bill.due_date) && (
                    <p className="mt-0.5 text-xs font-medium text-rose-600">
                      เลยกำหนด {daysLate(bill.due_date)} วัน
                    </p>
                  )}
                  {bill.note && (
                    <p className="mt-1 text-xs text-slate-500">หมายเหตุ: {bill.note}</p>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 pl-14 sm:justify-end sm:pl-0">
                <span className="text-sm font-semibold tabular-nums text-slate-900">
                  {formatMoney(bill.amount)}
                </span>
                <BillStatusBadge bill={bill} />
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">
        ข้อมูล ณ วันที่ {formatDate(todayISO())}
      </div>
    </Card>
  )
}
