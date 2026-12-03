import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowLeft, LockKeyhole } from 'lucide-react'
import { isDemoMode, supabase, demoCredentials } from '../lib/supabase'
import {
  Button,
  Card,
  ConfigNotice,
  DemoBanner,
  Field,
  Input,
  Logo,
  PageLoader,
} from '../components/ui'

function loginErrorMessage(message) {
  if (/invalid login credentials/i.test(message)) return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง'
  if (/email not confirmed/i.test(message))
    return 'บัญชียังไม่ยืนยันอีเมล — เปิด Auto Confirm ใน Supabase หรือยืนยันผ่านอีเมล'
  if (/too many requests/i.test(message)) return 'ลองผิดหลายครั้งเกินไป กรุณารอสักครู่แล้วลองใหม่'
  return message || 'เข้าสู่ระบบไม่สำเร็จ'
}

export default function AdminLogin() {
  const navigate = useNavigate()
  const [session, setSession] = useState(undefined)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!supabase) {
      setSession(null)
      return
    }
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (active) setSession(data.session ?? null)
    })
    return () => {
      active = false
    }
  }, [])

  if (session === undefined) {
    return (
      <div className="grid min-h-dvh place-items-center bg-slate-50">
        <PageLoader />
      </div>
    )
  }
  if (session) return <Navigate to="/admin" replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (!supabase) {
      setError('ยังไม่ได้เชื่อมต่อฐานข้อมูล — ดูวิธีตั้งค่าในไฟล์ README')
      return
    }
    setLoading(true)
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (signInError) throw signInError
      navigate('/admin', { replace: true })
    } catch (err) {
      setError(loginErrorMessage(err?.message))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-indigo-50 via-slate-50 to-slate-50">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-1.5 self-start text-sm font-medium text-slate-500 transition hover:text-slate-800"
        >
          <ArrowLeft className="size-4" />
          กลับหน้าแรก
        </Link>

        {isDemoMode && (
          <DemoBanner className="mb-4" hint="ใช้บัญชีทดลองด้านล่างได้เลย" />
        )}

        <Card className="p-6 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <Logo />
            <h1 className="mt-5 text-xl font-semibold tracking-tight text-slate-900">
              เข้าสู่ระบบแอดมิน
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              ใช้บัญชีที่สร้างไว้ใน Supabase
            </p>
          </div>

          {!supabase && <ConfigNotice className="mt-5" />}

          {demoCredentials && (
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
              <p className="font-medium text-slate-700">บัญชีทดลอง (โหมดสาธิต)</p>
              <p className="mt-1 font-mono text-xs text-slate-600">{demoCredentials.email}</p>
              <p className="font-mono text-xs text-slate-600">{demoCredentials.password}</p>
              <button
                type="button"
                onClick={() => {
                  setEmail(demoCredentials.email)
                  setPassword(demoCredentials.password)
                  setError('')
                }}
                className="mt-2 text-xs font-medium text-indigo-600 underline underline-offset-2"
              >
                กรอกบัญชีทดลองให้อัตโนมัติ
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <Field label="อีเมล" htmlFor="email">
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="admin@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </Field>
            <Field label="รหัสผ่าน" htmlFor="password">
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </Field>

            {error && (
              <p className="rounded-xl border border-rose-100 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {error}
              </p>
            )}

            <Button type="submit" size="lg" loading={loading} className="w-full">
              {!loading && <LockKeyhole className="size-4" />}
              เข้าสู่ระบบ
            </Button>
          </form>
        </Card>

        <p className="mt-6 text-center text-xs text-slate-400">
          เฉพาะผู้ดูแลระบบเท่านั้น — ผู้ใช้ทั่วไปตรวจยอดได้ที่หน้าแรก
        </p>
      </div>
    </div>
  )
}
