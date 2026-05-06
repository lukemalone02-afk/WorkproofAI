import { BottomNav } from '@/components/layout/BottomNav'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-[#1C1C2E] pb-20">
      {children}
      <BottomNav />
    </div>
  )
}
