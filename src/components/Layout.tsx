import { type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { BottomNav } from './BottomNav'

export function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const fullscreen = pathname.startsWith('/barcode/')
  return (
    <div className="min-h-screen bg-slate-900 text-white">
      <main className={fullscreen ? '' : 'pb-20'}>{children}</main>
      {!fullscreen && <BottomNav />}
    </div>
  )
}
