const DB_KEY = 'billcheck_demo_db_v1'
const SESSION_KEY = 'billcheck_demo_session_v1'

export const DEMO_ADMIN = { email: 'admin@demo.local', password: 'demo1234' }
export const DEMO_SAMPLE_PHONE = '0812345678'

function pad(value) {
  return String(value).padStart(2, '0')
}

function dateInMonth(offset, day) {
  const now = new Date()
  const first = new Date(now.getFullYear(), now.getMonth() - offset, 1)
  const year = first.getFullYear()
  const month = first.getMonth() + 1
  const maxDay = new Date(year, month, 0).getDate()
  return `${year}-${pad(month)}-${pad(Math.min(day, maxDay))}`
}

function isoDaysAgo(days) {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return date.toISOString()
}

function uid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function seedDb() {
  return {
    customers: [
      { id: 'c1', phone: '0812345678', name: 'สมชาย ใจดี', created_at: isoDaysAgo(120) },
      { id: 'c2', phone: '0899999999', name: 'ร้านกาแฟบ้านสวน', created_at: isoDaysAgo(80) },
      { id: 'c3', phone: '0865551234', name: 'สมหญิง แสนดี', created_at: isoDaysAgo(30) },
    ],
    bills: [
      {
        id: 'b1',
        customer_id: 'c1',
        period: dateInMonth(0, 1),
        amount: 480,
        due_date: dateInMonth(0, 15),
        paid: false,
        paid_at: null,
        note: '',
        created_at: isoDaysAgo(2),
      },
      {
        id: 'b2',
        customer_id: 'c1',
        period: dateInMonth(1, 1),
        amount: 520,
        due_date: dateInMonth(1, 15),
        paid: false,
        paid_at: null,
        note: 'ค่าบริการรายเดือน',
        created_at: isoDaysAgo(32),
      },
      {
        id: 'b3',
        customer_id: 'c1',
        period: dateInMonth(2, 1),
        amount: 450,
        due_date: dateInMonth(2, 15),
        paid: true,
        paid_at: dateInMonth(2, 14),
        note: '',
        created_at: isoDaysAgo(62),
      },
      {
        id: 'b4',
        customer_id: 'c1',
        period: dateInMonth(3, 1),
        amount: 420,
        due_date: dateInMonth(3, 15),
        paid: true,
        paid_at: dateInMonth(3, 13),
        note: '',
        created_at: isoDaysAgo(92),
      },
      {
        id: 'b5',
        customer_id: 'c2',
        period: dateInMonth(1, 1),
        amount: 1200,
        due_date: dateInMonth(1, 10),
        paid: false,
        paid_at: null,
        note: '',
        created_at: isoDaysAgo(32),
      },
      {
        id: 'b6',
        customer_id: 'c2',
        period: dateInMonth(2, 1),
        amount: 1200,
        due_date: dateInMonth(2, 10),
        paid: true,
        paid_at: dateInMonth(2, 9),
        note: '',
        created_at: isoDaysAgo(62),
      },
      {
        id: 'b7',
        customer_id: 'c3',
        period: dateInMonth(0, 1),
        amount: 299,
        due_date: dateInMonth(0, 25),
        paid: false,
        paid_at: null,
        note: 'โปรโมชันรายเดือน',
        created_at: isoDaysAgo(2),
      },
      {
        id: 'b8',
        customer_id: 'c3',
        period: dateInMonth(1, 1),
        amount: 299,
        due_date: dateInMonth(1, 25),
        paid: true,
        paid_at: dateInMonth(1, 22),
        note: '',
        created_at: isoDaysAgo(32),
      },
    ],
  }
}

function readDb() {
  try {
    const raw = window.localStorage.getItem(DB_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && Array.isArray(parsed.customers) && Array.isArray(parsed.bills)) return parsed
    }
  } catch {
    // ignore corrupted storage and reseed
  }
  const fresh = seedDb()
  writeDb(fresh)
  return fresh
}

function writeDb(db) {
  try {
    window.localStorage.setItem(DB_KEY, JSON.stringify(db))
  } catch {
    // storage unavailable: data lives only for this call
  }
}

export function resetDemoDatabase() {
  try {
    window.localStorage.removeItem(DB_KEY)
  } catch {
    // ignore
  }
  const fresh = seedDb()
  writeDb(fresh)
  return fresh
}

const DUPLICATE_PHONE = {
  code: '23505',
  message: 'duplicate key value violates unique constraint "customers_phone_key"',
}
const DUPLICATE_PERIOD = {
  code: '23505',
  message: 'duplicate key value violates unique constraint "bills_customer_period_key"',
}

class DemoQuery {
  constructor(table) {
    this.table = table
    this.action = 'select'
    this.columns = '*'
    this.options = {}
    this.filters = []
    this.orders = []
    this.mode = 'many'
    this.payload = null
    this.hasReturning = false
  }

  select(columns = '*', options = {}) {
    this.columns = columns
    this.options = options
    this.hasReturning = true
    return this
  }

  insert(payload) {
    this.action = 'insert'
    this.payload = payload
    return this
  }

  update(payload) {
    this.action = 'update'
    this.payload = payload
    return this
  }

  delete() {
    this.action = 'delete'
    return this
  }

  eq(column, value) {
    this.filters.push([column, value])
    return this
  }

  order(column, options = {}) {
    this.orders.push([column, options.ascending !== false])
    return this
  }

  single() {
    this.mode = 'single'
    return this
  }

  maybeSingle() {
    this.mode = 'maybeSingle'
    return this
  }

  then(resolve) {
    resolve(this.execute())
  }

  execute() {
    try {
      const db = readDb()
      if (this.action === 'insert') return this.insertRows(db)
      if (this.action === 'update') return this.updateRows(db)
      if (this.action === 'delete') return this.deleteRows(db)
      return this.selectRows(db)
    } catch (err) {
      return { data: null, error: { message: err?.message || 'Demo database error' } }
    }
  }

  matching(rows) {
    return rows.filter((row) =>
      this.filters.every(([column, value]) => String(row[column]) === String(value)),
    )
  }

  insertRows(db) {
    const rows = this.table === 'customers' ? db.customers : db.bills
    const incoming = Array.isArray(this.payload) ? this.payload : [this.payload]
    const inserted = []

    for (const item of incoming) {
      const row = {
        id: uid(),
        ...item,
        created_at: item.created_at || new Date().toISOString(),
      }

      if (this.table === 'customers') {
        if (rows.some((existing) => existing.phone === row.phone)) {
          return { data: null, error: DUPLICATE_PHONE }
        }
        row.name = row.name || ''
      } else {
        if (!row.customer_id || !db.customers.some((customer) => customer.id === row.customer_id)) {
          return { data: null, error: { code: '23503', message: 'customer not found' } }
        }
        if (
          rows.some(
            (existing) =>
              existing.customer_id === row.customer_id &&
              String(existing.period) === String(row.period),
          )
        ) {
          return { data: null, error: DUPLICATE_PERIOD }
        }
        row.amount = Number(row.amount) || 0
        row.paid = Boolean(row.paid)
        row.paid_at = row.paid_at || null
        row.note = row.note || ''
      }

      rows.push(row)
      inserted.push({ ...row })
    }

    writeDb(db)
    if (this.hasReturning) {
      return { data: this.mode === 'single' ? inserted[0] : inserted, error: null }
    }
    return { data: null, error: null }
  }

  updateRows(db) {
    const rows = this.table === 'customers' ? db.customers : db.bills
    const targets = this.matching(rows)
    const payload = this.payload || {}

    if (this.table === 'customers' && payload.phone !== undefined) {
      if (rows.some((row) => !targets.includes(row) && row.phone === payload.phone)) {
        return { data: null, error: DUPLICATE_PHONE }
      }
    }

    if (this.table === 'bills' && payload.period !== undefined) {
      for (const target of targets) {
        const clash = rows.some(
          (row) =>
            row.id !== target.id &&
            row.customer_id === target.customer_id &&
            String(row.period) === String(payload.period),
        )
        if (clash) return { data: null, error: DUPLICATE_PERIOD }
      }
    }

    for (const target of targets) Object.assign(target, payload)
    writeDb(db)
    return { data: null, error: null }
  }

  deleteRows(db) {
    const rows = this.table === 'customers' ? db.customers : db.bills
    const ids = new Set(this.matching(rows).map((row) => row.id))

    if (this.table === 'customers') {
      db.customers = db.customers.filter((row) => !ids.has(row.id))
      db.bills = db.bills.filter((bill) => !ids.has(bill.customer_id))
    } else {
      db.bills = db.bills.filter((row) => !ids.has(row.id))
    }

    writeDb(db)
    return { data: null, error: null }
  }

  selectRows(db) {
    let rows = this.matching(this.table === 'customers' ? db.customers : db.bills).map((row) => ({
      ...row,
    }))

    if (this.table === 'customers' && String(this.columns).includes('bills')) {
      rows = rows.map((customer) => ({
        ...customer,
        bills: db.bills
          .filter((bill) => bill.customer_id === customer.id)
          .map((bill) => ({ ...bill })),
      }))
    }

    if (this.table === 'bills' && String(this.columns).includes('customer')) {
      rows = rows.map((bill) => {
        const customer = db.customers.find((item) => item.id === bill.customer_id)
        return { ...bill, customer: customer ? { ...customer } : null }
      })
    }

    for (const [column, ascending] of this.orders) {
      rows.sort((a, b) => {
        const left = a[column]
        const right = b[column]
        if (left === right) return 0
        if (left === null || left === undefined) return 1
        if (right === null || right === undefined) return -1
        const result = left < right ? -1 : 1
        return ascending ? result : -result
      })
    }

    if (this.options.head) return { data: null, error: null, count: rows.length }

    if (this.mode === 'single') {
      if (rows.length === 0) {
        return {
          data: null,
          error: { code: 'PGRST116', message: 'No rows found' },
        }
      }
      return { data: rows[0], error: null }
    }
    if (this.mode === 'maybeSingle') return { data: rows[0] ?? null, error: null }
    return { data: rows, error: null }
  }
}

function lookupBills({ p_phone }) {
  const db = readDb()
  const customer = db.customers.find((item) => item.phone === p_phone)
  if (!customer) return { data: null, error: null }

  const bills = db.bills
    .filter((bill) => bill.customer_id === customer.id)
    .slice()
    .sort((a, b) => String(b.period).localeCompare(String(a.period)))
    .map((bill) => ({
      id: bill.id,
      period: bill.period,
      amount: Number(bill.amount),
      due_date: bill.due_date,
      paid: Boolean(bill.paid),
      paid_at: bill.paid_at || null,
      note: bill.note || '',
    }))

  return {
    data: { customer: { phone: customer.phone, name: customer.name }, bills },
    error: null,
  }
}

const listeners = new Set()

function readSession() {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeSession(session) {
  try {
    if (session) window.localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    else window.localStorage.removeItem(SESSION_KEY)
  } catch {
    // ignore
  }
}

function buildSession() {
  const now = new Date().toISOString()
  return {
    access_token: 'demo-access-token',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    refresh_token: 'demo-refresh-token',
    user: {
      id: 'demo-admin',
      aud: 'authenticated',
      role: 'authenticated',
      email: DEMO_ADMIN.email,
      email_confirmed_at: now,
      created_at: now,
      app_metadata: { provider: 'email', providers: ['email'] },
      user_metadata: {},
    },
  }
}

function emit(event, session) {
  listeners.forEach((callback) => {
    try {
      callback(event, session)
    } catch {
      // ignore listener errors
    }
  })
}

const demoAuth = {
  async getSession() {
    return { data: { session: readSession() }, error: null }
  },

  onAuthStateChange(callback) {
    listeners.add(callback)
    return {
      data: {
        subscription: {
          unsubscribe: () => listeners.delete(callback),
        },
      },
    }
  },

  async signInWithPassword({ email, password }) {
    const normalized = String(email || '')
      .trim()
      .toLowerCase()
    if (normalized !== DEMO_ADMIN.email || password !== DEMO_ADMIN.password) {
      return {
        data: { user: null, session: null },
        error: { message: 'Invalid login credentials', status: 400 },
      }
    }
    const session = buildSession()
    writeSession(session)
    emit('SIGNED_IN', session)
    return { data: { user: session.user, session }, error: null }
  },

  async signOut() {
    writeSession(null)
    emit('SIGNED_OUT', null)
    return { error: null }
  },
}

export function createDemoClient() {
  return {
    auth: demoAuth,
    from: (table) => new DemoQuery(table),
    rpc: (fn, args) => {
      if (fn === 'lookup_bills') return Promise.resolve(lookupBills(args || {}))
      return Promise.resolve({
        data: null,
        error: { message: `Demo mode: unknown function ${fn}` },
      })
    },
  }
}
