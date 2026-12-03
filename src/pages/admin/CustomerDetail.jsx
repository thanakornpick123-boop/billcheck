import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  Pencil,
  Plus,
  ReceiptText,
  Trash2,
  Users,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import {
  currentMonthValue,
  daysLate,
  formatDate,
  formatMoney,
  formatPeriod,
  isPastDue,
  summarizeBills,
  todayISO,
} from '../../lib/format'
import { formatPhone, isValidThaiPhone, normalizePhone } from '../../lib/phone'
import {
  BillIcon,
  BillStatusBadge,
  Button,
  Card,
  ConfigNotice,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Modal,
  PageLoader,
  Textarea,
} from '../../components/ui'

export default function CustomerDetail() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [customer, setCustomer] = useState(null)
  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [billModal, setBillModal] = useState({ open: false, bill: null })
  const [editCustomerOpen, setEditCustomerOpen] = useState(false)
  const [deletingBill, setDeletingBill] = useState(null)
  const [deleteCustomerOpen, setDeleteCustomerOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  async function load(showLoader = true) {
    if (showLoader) setLoading(true)
    setError('')
    try {
      const { data, error: fetchError } = await supabase
        .from('customers')
        .select(
          'id, phone, name, created_at, bills ( id, period, amount, due_date, paid, paid_at, note )',
        )
        .eq('id', id)
        .maybeSingle()
      if (fetchError) throw fetchError
      if (!data) {
        setCustomer(null)
        return
      }
      setCustomer({
        ...data,
        bills: (data.bills ?? [])
          .slice()
          .sort((a, b) => String(b.period).localeCompare(String(a.period))),
      })
    } catch (err) {
      setError(err?.message || 'โหลดข้อมูลไม่สำเร็จ')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (supabase) load()
  }, [id])

  async function togglePaid(bill, paid) {
    setActionError('')
    setBusyId(bill.id)
    const { error: updateError } = await supabase
      .from('bills')
      .update({ paid, paid_at: paid ? todayISO() : null })
      .eq('id', bill.id)
    setBusyId(null)
    if (updateError) {
      setActionError(updateError.message)
      return
    }
    setCustomer((prev) =>
      prev
        ? {
            ...prev,
            bills: prev.bills.map((item) =>
              item.id === bill.id ? { ...item, paid, paid_at: paid ? todayISO() : null } : item,
            ),
          }
        : prev,
    )
  }

  async function handleDeleteBill() {
    if (!deletingBill) return
    setDeleting(true)
    setActionError('')
    const { error: deleteError } = await supabase.from('bills').delete().eq('id', deletingBill.id)
    setDeleting(false)
    setDeletingBill(null)
    if (deleteError) {
      setActionError(deleteError.message)
      return
    }
    setCustomer((prev) =>
      prev ? { ...prev, bills: prev.bills.filter((item) => item.id !== deletingBill.id) } : prev,
    )
  }

  async function handleDeleteCustomer() {
    if (!customer) return
    setDeleting(true)
    setActionError('')
    const { error: deleteError } = await supabase.from('customers').delete().eq('id', customer.id)
    setDeleting(false)
    if (deleteError) {
      setDeleteCustomerOpen(false)
      setActionError(deleteError.message)
      return
    }
    navigate('/admin/customers', { replace: true })
  }

  if (!supabase) {
    return (
      <div className="space-y-4">
        <BackLink />
        <ConfigNotice />
      </div>
    )
  }

  if (loading) return <PageLoader />

  if (error) {
    return (
      <Card className="p-6 text-center">
        <p className="text-sm text-rose-600">{error}</p>
        <Button variant="secondary" className="mt-4" onClick={() => load()}>
          ลองใหม่
        </Button>
      </Card>
    )
  }

  if (!customer) {
    return (
      <Card>
        <EmptyState
          icon={Users}
          title="ไม่พบลูกค้า"
          description="ข้อมูลนี้อาจถูกลบไปแล้ว"
          action={
            <Link to="/admin/customers">
              <Button variant="secondary">กลับรายการลูกค้า</Button>
            </Link>
          }
        />
      </Card>
    )
  }

  const summary = summarizeBills(customer.bills)

  return (
    <div className="space-y-5">
      <BackLink />

      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid size-12 shrink-0 place-items-center rounded-full bg-indigo-50 text-lg font-semibold text-indigo-600">
              {(customer.name || customer.phone).charAt(0)}
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-semibold tracking-tight text-slate-900">
                {customer.name || 'ไม่ระบุชื่อ'}
              </h1>
              <p className="font-mono text-sm text-slate-500">{formatPhone(customer.phone)}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => setEditCustomerOpen(true)}>
              <Pencil className="size-4" />
              แก้ไข
            </Button>
            <Button size="sm" variant="dangerGhost" onClick={() => setDeleteCustomerOpen(true)}>
              <Trash2 className="size-4" />
              ลบลูกค้า
            </Button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-4">
          <div>
            <p className="text-xs text-slate-500">ยอดค้างชำระ</p>
            <p
              className={`mt-0.5 text-lg font-semibold tabular-nums ${
                summary.outstanding > 0 ? 'text-rose-600' : 'text-emerald-600'
              }`}
            >
              {formatMoney(summary.outstanding)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">เลยกำหนด</p>
            <p className="mt-0.5 text-lg font-semibold tabular-nums text-slate-900">
              {summary.overdue.length} เดือน
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">ชำระแล้ว</p>
            <p className="mt-0.5 text-lg font-semibold tabular-nums text-slate-900">
              {summary.paid.length} บิล
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">บิลทั้งหมด</p>
            <p className="mt-0.5 text-lg font-semibold tabular-nums text-slate-900">
              {summary.total} บิล
            </p>
          </div>
        </div>
      </Card>

      {actionError && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError('')}
            className="text-xs font-medium underline"
          >
            ปิด
          </button>
        </div>
      )}

      <Card>
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
          <div>
            <h2 className="font-semibold text-slate-900">บิลรายเดือน</h2>
            <p className="mt-0.5 text-xs text-slate-500">เรียงจากเดือนล่าสุด</p>
          </div>
          <Button size="sm" onClick={() => setBillModal({ open: true, bill: null })}>
            <Plus className="size-4" />
            เพิ่มบิล
          </Button>
        </div>

        {customer.bills.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title="ยังไม่มีบิล"
            description="เพิ่มบิลรายเดือนแรกของลูกค้าคนนี้"
            action={
              <Button onClick={() => setBillModal({ open: true, bill: null })}>
                <Plus className="size-4" />
                เพิ่มบิล
              </Button>
            }
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {customer.bills.map((bill) => (
              <li
                key={bill.id}
                className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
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
                      <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-rose-600">
                        <AlertTriangle className="size-3.5" />
                        เลยกำหนด {daysLate(bill.due_date)} วัน
                      </p>
                    )}
                    {bill.note && (
                      <p className="mt-1 text-xs text-slate-500">หมายเหตุ: {bill.note}</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pl-14 sm:justify-end sm:pl-0">
                  <span className="mr-auto text-sm font-semibold tabular-nums text-slate-900 sm:mr-1">
                    {formatMoney(bill.amount)}
                  </span>
                  <BillStatusBadge bill={bill} />
                  {bill.paid ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={busyId === bill.id}
                      onClick={() => togglePaid(bill, false)}
                    >
                      ยกเลิกชำระ
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="success"
                      loading={busyId === bill.id}
                      onClick={() => togglePaid(bill, true)}
                    >
                      ชำระแล้ว
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busyId === bill.id}
                    onClick={() => setBillModal({ open: true, bill })}
                  >
                    แก้ไข
                  </Button>
                  <Button size="sm" variant="dangerGhost" onClick={() => setDeletingBill(bill)}>
                    ลบ
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <BillFormModal
        open={billModal.open}
        bill={billModal.bill}
        customerId={customer.id}
        onClose={() => setBillModal({ open: false, bill: null })}
        onSaved={() => load(false)}
      />

      <CustomerEditModal
        open={editCustomerOpen}
        customer={customer}
        onClose={() => setEditCustomerOpen(false)}
        onSaved={() => load(false)}
      />

      <ConfirmDialog
        open={Boolean(deletingBill)}
        title="ลบบิลนี้?"
        description={
          deletingBill
            ? `${formatPeriod(deletingBill.period)} · ${formatMoney(deletingBill.amount)} — ลบแล้วกู้คืนไม่ได้`
            : ''
        }
        confirmLabel="ลบบิล"
        loading={deleting}
        onConfirm={handleDeleteBill}
        onClose={() => {
          if (!deleting) setDeletingBill(null)
        }}
      />

      <ConfirmDialog
        open={deleteCustomerOpen}
        title="ลบลูกค้ารายนี้?"
        description="บิลทั้งหมดของลูกค้าคนนี้จะถูกลบไปด้วย และกู้คืนไม่ได้"
        confirmLabel="ลบลูกค้า"
        loading={deleting}
        onConfirm={handleDeleteCustomer}
        onClose={() => {
          if (!deleting) setDeleteCustomerOpen(false)
        }}
      />
    </div>
  )
}

function BackLink() {
  return (
    <Link
      to="/admin/customers"
      className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-800"
    >
      <ArrowLeft className="size-4" />
      กลับรายการลูกค้า
    </Link>
  )
}

function BillFormModal({ open, onClose, bill, customerId, onSaved }) {
  const isEdit = Boolean(bill)
  const [month, setMonth] = useState('')
  const [amount, setAmount] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    if (bill) {
      setMonth(String(bill.period).slice(0, 7))
      setAmount(String(Number(bill.amount)))
      setDueDate(String(bill.due_date).slice(0, 10))
      setNote(bill.note || '')
    } else {
      setMonth(currentMonthValue())
      setAmount('')
      setDueDate(`${currentMonthValue()}-15`)
      setNote('')
    }
    setError('')
  }, [open, bill])

  async function handleSave(event) {
    event.preventDefault()
    setError('')
    const numericAmount = Number(amount)
    if (!month) {
      setError('กรุณาเลือกเดือนที่เรียกเก็บ')
      return
    }
    if (!Number.isFinite(numericAmount) || numericAmount < 0) {
      setError('จำนวนเงินไม่ถูกต้อง')
      return
    }
    if (!dueDate) {
      setError('กรุณาเลือกวันครบกำหนด')
      return
    }

    setSaving(true)
    try {
      const payload = {
        period: `${month}-01`,
        amount: numericAmount,
        due_date: dueDate,
        note: note.trim(),
      }
      const query = isEdit
        ? supabase.from('bills').update(payload).eq('id', bill.id)
        : supabase.from('bills').insert({ ...payload, customer_id: customerId })
      const { error: saveError } = await query
      if (saveError) throw saveError
      onSaved()
      onClose()
    } catch (err) {
      if (err?.code === '23505') setError('มีบิลของเดือนนี้อยู่แล้ว')
      else if (err?.code === '23514') setError('ข้อมูลไม่ถูกต้อง กรุณาตรวจสอบเดือน/จำนวนเงิน')
      else setError(err?.message || 'บันทึกบิลไม่สำเร็จ')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'แก้ไขบิล' : 'เพิ่มบิล'}
      description={isEdit ? 'แก้ไขข้อมูลบิลรายเดือน' : 'บันทึกยอดค่าบริการรายเดือน'}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            ยกเลิก
          </Button>
          <Button type="submit" form="bill-form" loading={saving}>
            {isEdit ? 'บันทึกการแก้ไข' : 'เพิ่มบิล'}
          </Button>
        </div>
      }
    >
      <form id="bill-form" onSubmit={handleSave} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="เดือนที่เรียกเก็บ" htmlFor="bill-period">
            <Input
              id="bill-period"
              type="month"
              value={month}
              onChange={(event) => setMonth(event.target.value)}
              required
            />
          </Field>
          <Field label="จำนวนเงิน (บาท)" htmlFor="bill-amount">
            <Input
              id="bill-amount"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              required
            />
          </Field>
        </div>
        <Field label="วันครบกำหนดชำระ" htmlFor="bill-due">
          <Input
            id="bill-due"
            type="date"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
            required
          />
        </Field>
        <Field label="หมายเหตุ (ไม่บังคับ)" htmlFor="bill-note">
          <Textarea
            id="bill-note"
            rows={2}
            placeholder="เช่น ค่าบริการรายเดือน, มียอดค้างเดิม"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </Field>
        {error && (
          <p className="rounded-xl border border-rose-100 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </p>
        )}
      </form>
    </Modal>
  )
}

function CustomerEditModal({ open, onClose, customer, onSaved }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open || !customer) return
    setName(customer.name || '')
    setPhone(formatPhone(customer.phone))
    setError('')
  }, [open, customer])

  async function handleSave(event) {
    event.preventDefault()
    setError('')
    const normalized = normalizePhone(phone)
    if (!isValidThaiPhone(normalized)) {
      setError('เบอร์โทรต้องเป็นตัวเลข 10 หลัก ขึ้นต้นด้วย 0')
      return
    }

    setSaving(true)
    try {
      const { error: updateError } = await supabase
        .from('customers')
        .update({ name: name.trim(), phone: normalized })
        .eq('id', customer.id)
      if (updateError) throw updateError
      onSaved()
      onClose()
    } catch (err) {
      if (err?.code === '23505') setError('เบอร์นี้ถูกใช้กับลูกค้าคนอื่นแล้ว')
      else setError(err?.message || 'บันทึกไม่สำเร็จ')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="แก้ไขข้อมูลลูกค้า"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            ยกเลิก
          </Button>
          <Button type="submit" form="customer-edit-form" loading={saving}>
            บันทึก
          </Button>
        </div>
      }
    >
      <form id="customer-edit-form" onSubmit={handleSave} className="space-y-4">
        <Field label="เบอร์มือถือ" htmlFor="edit-phone" hint="10 หลัก ขึ้นต้นด้วย 0">
          <Input
            id="edit-phone"
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            required
          />
        </Field>
        <Field label="ชื่อลูกค้า" htmlFor="edit-name">
          <Input
            id="edit-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="ชื่อ-นามสกุล หรือชื่อร้าน"
          />
        </Field>
        {error && (
          <p className="rounded-xl border border-rose-100 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </p>
        )}
      </form>
    </Modal>
  )
}
