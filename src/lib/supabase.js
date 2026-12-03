import { createClient } from '@supabase/supabase-js'
import { DEMO_ADMIN, createDemoClient } from './demoDb'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

const hasSupabase = Boolean(url && anonKey)

// โหมดสาธิต: ใช้เมื่อยังไม่ตั้งค่า Supabase และรันบน dev server
// (หรือเปิด VITE_DEMO_MODE=true สำหรับเวอร์ชัน deploy)
export const isDemoMode =
  !hasSupabase && (import.meta.env.DEV || import.meta.env.VITE_DEMO_MODE === 'true')

export const supabase = hasSupabase
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : isDemoMode
    ? createDemoClient()
    : null

export const demoCredentials = isDemoMode ? DEMO_ADMIN : null
