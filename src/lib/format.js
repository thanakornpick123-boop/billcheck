const MONTHS_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
]

const MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
]

function parseDate(value) {
  if (!value) return null
  const [y, m, d] = String(value).slice(0, 10).split('-').map(Number)
  if (!y || !m) return null
  return { y, m, d: d || 1 }
}

export function formatPeriod(value) {
  const date = parseDate(value)
  if (!date) return '-'
  return `${MONTHS_FULL[date.m - 1]} ${date.y + 543}`
}

export function formatPeriodShort(value) {
  const date = parseDate(value)
  if (!date) return '-'
  return `${MONTHS_SHORT[date.m - 1]} ${String(date.y + 543).slice(-2)}`
}

export function formatDate(value) {
  const date = parseDate(value)
  if (!date) return '-'
  return `${date.d} ${MONTHS_SHORT[date.m - 1]} ${date.y + 543}`
}

const moneyFormat = new Intl.NumberFormat('th-TH', {
  style: 'currency',
  currency: 'THB',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatMoney(value) {
  return moneyFormat.format(Number(value) || 0)
}

export function todayISO() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function isPastDue(dueDate) {
  const due = parseDate(dueDate)
  if (!due) return false
  const today = parseDate(todayISO())
  if (due.y !== today.y) return due.y < today.y
  if (due.m !== today.m) return due.m < today.m
  return due.d < today.d
}

export function daysLate(dueDate) {
  const due = parseDate(dueDate)
  if (!due) return 0
  const dueTime = new Date(due.y, due.m - 1, due.d).getTime()
  const now = new Date()
  const todayTime = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const diff = Math.floor((todayTime - dueTime) / 86_400_000)
  return diff > 0 ? diff : 0
}

export function currentMonthValue() {
  return todayISO().slice(0, 7)
}

export function summarizeBills(bills) {
  const list = bills ?? []
  const unpaid = list.filter((b) => !b.paid)
  const paid = list.filter((b) => b.paid)
  const overdue = unpaid.filter((b) => isPastDue(b.due_date))
  const outstanding = unpaid.reduce((sum, b) => sum + Number(b.amount || 0), 0)
  return {
    total: list.length,
    unpaid,
    paid,
    overdue,
    outstanding,
    isOverdue: overdue.length > 0,
  }
}
