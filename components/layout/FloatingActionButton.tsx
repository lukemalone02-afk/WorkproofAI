'use client'

import Link from 'next/link'
import { Plus } from 'lucide-react'

export function FloatingActionButton() {
  return (
    <Link
      href="/jobs/new"
      className="fixed bottom-20 right-4 z-50 w-14 h-14 rounded-full bg-[#FF6B2B] text-white flex items-center justify-center shadow-lg shadow-[#FF6B2B]/30 hover:bg-[#FF8550] active:scale-95 transition-all"
      aria-label="New Job"
    >
      <Plus className="w-7 h-7" />
    </Link>
  )
}
