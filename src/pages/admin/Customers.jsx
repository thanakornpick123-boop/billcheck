import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronRight, Plus, Search, Users } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { formatMoney, summarizeBills } from '../../lib/format'
import { formatPhone, isValidThaiPhone, normalizePhone } from '../../lib/phone'
import {
  Badge,
  Button,
  Card,
  ConfigNotice,
  EmptyState,
  Field,
  Input,
  Modal,
  PageLoader,
  cx,
} from '../../components/ui'

export default function Customers() {
  const navigate = useNavigate()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '' })
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  async function load() {
    setLoading(true)
    setError('')
    try {
      const { data, error: fetchError } = await supabase
        .from('customers')
        .select('id, phone, name, created_at, bills ( amount, paid, due_date )')
        .order('created_at', { ascending: false })
      if (fetchError) throw fetchError
      setRows(data ?? [])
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
        <PageHeader onAdd={() => setModalOpen(true)} />
        <ConfigNotice />
      </div>
    )
  }

  const q = query.trim().toLowerCase()
  const digits = q.replace(/\D/g, '')
  const filtered = rows.filter(
    (customer) =>
      (customer.name || '').toLowerCase().includes(q) ||
      (digits.length > 0 && customer.phone.includes(digits)),
  )

  function openAddModal() {
    setForm({ name: '', phone: '' })
    setFormError('')
    setModalOpen(true)
  }

  async function handleCreate(event) {
    event.preventDefault()
    setFormError('')
    const phone = normalizePhone(form.phone)
    if (!isValidThaiPhone(phone)) {
      setFormError('เบอร์โทรต้องเป็นตัวเลข 10 หลัก ขึ้นต้นด้วย 0')
      return
    }
    if (rows.some((customer) => customer.phone === phone)) {
      setFormError('มีเบอร์นี้ในระบบแล้ว')
      return
    }

    setSaving(true)
    try {
      const { data, error: insertError } = await supabase
        .from('customers')
        .insert({ phone, name: form.name.trim() })
        .select('id')
        .single()
      if (insertError) throw insertError
      setModalOpen(false)
      navigate(`/admin/customers/${data.id}`)
    } catch (err) {
      if (err?.code === '23505') setFormError('มีเบอร์นี้ในระบบแล้ว')
      else setFormError(err?.message || 'เพิ่มลูกค้าไม่สำเร็จ')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader onAdd={openAddModal} />

      <Card className="p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            type="search"
            placeholder="ค้นหาชื่อหรือเบอร์โทร"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="border-transparent bg-slate-50 pl-10 shadow-none focus:bg-white"
          />
        </div>
      </Card>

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
        <Card>
          {filtered.length === 0 ? (
            <EmptyState
              icon={Users}
              title={rows.length === 0 ? 'ยังไม่มีลูกค้า' : 'ไม่พบลูกค้า'}
              description={
                rows.length === 0
                  ? 'เริ่มต้นด้วยการเพิ่มลูกค้าคนแรกด้วยเบอร์มือถือ'
                  : 'ลองพิมพ์ชื่อหรือเบอร์โทรใหม่อีกครั้ง'
              }
              action={
                rows.length === 0 ? (
                  <Button onClick={openAddModal}>
                    <Plus className="size-4" />
                    เพิ่มลูกค้า
                  </Button>
                ) : null
              }
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {filtered.map((customer) => {
                const summary = summarizeBills(customer.bills)
                return (
                  <li key={customer.id}>
                    <Link
                      to={`/admin/customers/${customer.id}`}
                      className="flex flex-col gap-3 px-4 py-4 transition hover:bg-slate-50 sm:flex-row sm:items-center sm:px-5"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <div className="grid size-10 shrink-0 place-items-center rounded-full bg-indigo-50 text-sm font-semibold text-indigo-600">
                          {(customer.name || customer.phone).charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">
                            {customer.name || 'ไม่ระบุชื่อ'}
                          </p>
                          <p className="font-mono text-xs text-slate-500">
                            {formatPhone(customer.phone)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-4 pl-13 sm:w-64 sm:justify-end sm:pl-0">
                        <div className="text-right">
                          <p
                            className={cx(
                              'text-sm font-semibold tabular-nums',
                              summary.outstanding > 0 ? 'text-rose-600' : 'text-slate-400',
                            )}
                          >
                            {formatMoney(summary.outstanding)}
                          </p>
                          <p className="text-[11px] text-slate-400">ยอดค้างชำระ</p>
                        </div>
                        {summary.isOverdue ? (
                          <Badge tone="rose">ค้าง {summary.overdue.length} เดือน</Badge>
                        ) : summary.outstanding > 0 ? (
                          <Badge tone="amber">รอชำระ</Badge>
                        ) : (
                          <Badge tone="emerald">ปกติ</Badge>
                        )}
                        <ChevronRight className="size-4 shrink-0 text-slate-300" />
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      )}

      <p className="text-center text-xs text-slate-400">
        ทั้งหมด {rows.length} เบอร์ · แสดง {filtered.length} รายการ
      </p>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="เพิ่มลูกค้า"
        description="กรอกเบอร์มือถือที่ใช้ลงทะเบียนบิล"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              ยกเลิก
            </Button>
            <Button type="submit" form="customer-create-form" loading={saving}>
              เพิ่มลูกค้า
            </Button>
          </div>
        }
      >
        <form id="customer-create-form" onSubmit={handleCreate} className="space-y-4">
          <Field label="เบอร์มือถือ" htmlFor="new-phone" hint="10 หลัก ขึ้นต้นด้วย 0">
            <Input
              id="new-phone"
              type="tel"
              inputMode="tel"
              placeholder="0812345678"
              value={form.phone}
              onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))}
              autoFocus
              required
            />
          </Field>
          <Field label="ชื่อลูกค้า (ไม่บังคับ)" htmlFor="new-name">
            <Input
              id="new-name"
              placeholder="ชื่อ-นามสกุล หรือชื่อร้าน"
              value={form.name}
              onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
            />
          </Field>
          {formError && (
            <p className="rounded-xl border border-rose-100 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {formError}
            </p>
          )}
        </form>
      </Modal>
    </div>
  )
}

function PageHeader({ onAdd }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          ลูกค้า
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">จัดการเบอร์โทรและบิลรายเดือน</p>
      </div>
      <Button onClick={onAdd}>
        <Plus className="size-4" />
        เพิ่มลูกค้า
      </Button>
    </div>
  )
}
