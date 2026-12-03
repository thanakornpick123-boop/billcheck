import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  ReceiptText,
  Users,
  Wallet,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { daysLate, formatMoney, formatPeriod, summarizeBills } from '../../lib/format'
import { formatPhone } from '../../lib/phone'
import {
  Badge,
  Button,
  Card,
  ConfigNotice,
  EmptyState,
  PageLoader,
  StatCard,
} from '../../components/ui'

export default function Dashboard() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [customerCount, setCustomerCount] = useState(0)
  const [bills, setBills] = useState([])

  async function load() {
    setLoading(true)
    setError('')
    try {
      const [customersRes, billsRes] = await Promise.all([
        supabase.from('customers').select('id', { count: 'exact', head: true }),
        supabase
          .from('bills')
          .select('id, period, amount, due_date, paid, paid_at, customer:customers ( id, phone, name )')
          .order('due_date', { ascending: true }),
      ])
      if (customersRes.error) throw customersRes.error
      if (billsRes.error) throw billsRes.error
      setCustomerCount(customersRes.count ?? 0)
      setBills(billsRes.data ?? [])
    } catch (err) {
      setError(err?.message || 'โหลดข้อมูลไม่สำเร็จ')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (supabase) load()
  }, [])

  if (!supabase) {
    return (
      <div className="space-y-4">
        <PageHeader />
        <ConfigNotice />
      </div>
    )
  }

  const summary = summarizeBills(bills)
  const overdue = summary.overdue

  return (
    <div className="space-y-6">
      <PageHeader />

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>{error}</span>
          <Button size="sm" variant="dangerGhost" onClick={load}>
            ลองใหม่
          </Button>
        </div>
      )}

      {loading ? (
        <PageLoader />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="ลูกค้าทั้งหมด"
              value={customerCount.toLocaleString('th-TH')}
              hint="เบอร์ที่ลงทะเบียนในระบบ"
              icon={Users}
            />
            <StatCard
              label="ยอดค้างชำระรวม"
              value={formatMoney(summary.outstanding)}
              hint={`${summary.unpaid.length} บิลที่ยังไม่ชำระ`}
              icon={Wallet}
              tone="rose"
            />
            <StatCard
              label="บิลที่เลยกำหนด"
              value={summary.overdue.length.toLocaleString('th-TH')}
              hint="ต้องติดตามการชำระ"
              icon={AlertTriangle}
              tone="amber"
            />
            <StatCard
              label="บิลที่ชำระแล้ว"
              value={summary.paid.length.toLocaleString('th-TH')}
              hint={`จากทั้งหมด ${summary.total} บิล`}
              icon={CheckCircle2}
              tone="emerald"
            />
          </div>

          <Card>
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
              <div>
                <h2 className="font-semibold text-slate-900">บิลที่เลยกำหนดชำระ</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  เรียงตามวันครบกำหนดที่ค้างนานที่สุด
                </p>
              </div>
              {overdue.length > 0 && <Badge tone="rose">{overdue.length} รายการ</Badge>}
            </div>

            {overdue.length === 0 ? (
              <EmptyState
                icon={CheckCircle2}
                title="ไม่มีบิลเลยกำหนดชำระ"
                description="ทุกบิลที่ยังไม่ชำระยังอยู่ในกำหนดเวลา"
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {overdue.slice(0, 10).map((bill) => (
                  <li key={bill.id}>
                    <Link
                      to={`/admin/customers/${bill.customer?.id}`}
                      className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-slate-50 sm:px-5"
                    >
                      <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600">
                        <ReceiptText className="size-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-slate-900">
                          {bill.customer?.name || 'ไม่ระบุชื่อ'}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {formatPhone(bill.customer?.phone)} · {formatPeriod(bill.period)}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-semibold tabular-nums text-rose-600">
                          {formatMoney(bill.amount)}
                        </p>
                        <p className="text-xs text-slate-500">เลย {daysLate(bill.due_date)} วัน</p>
                      </div>
                      <ChevronRight className="size-4 shrink-0 text-slate-300" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </div>
  )
}

function PageHeader() {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          ภาพรวม
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">สรุปยอดค้างชำระและบิลทั้งระบบ</p>
      </div>
      <Link to="/admin/customers">
        <Button>
          <Users className="size-4" />
          จัดการลูกค้า
        </Button>
      </Link>
    </div>
  )
}
