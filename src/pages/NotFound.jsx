import { Link } from 'react-router-dom'
import { SearchX } from 'lucide-react'
import { Button, EmptyState, Logo } from '../components/ui'

export default function NotFound() {
  return (
    <div className="min-h-dvh bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center px-4 sm:px-6">
          <Link to="/">
            <Logo />
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-md px-4 py-16">
        <EmptyState
          icon={SearchX}
          title="ไม่พบหน้านี้"
          description="ลิงก์อาจไม่ถูกต้องหรือถูกย้ายแล้ว"
          action={
            <Link to="/">
              <Button>กลับหน้าแรก</Button>
            </Link>
          }
        />
      </main>
    </div>
  )
}
