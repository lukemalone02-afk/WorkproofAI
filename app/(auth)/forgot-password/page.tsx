'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { CheckCircle } from 'lucide-react'

export default function ForgotPasswordPage() {
  const { toast } = useToast()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/confirm?type=recovery`,
    })
    if (error) {
      toast('error', error.message)
    } else {
      setSent(true)
    }
    setLoading(false)
  }

  if (sent) {
    return (
      <div className="bg-[#252538] rounded-2xl border border-[#3A3A55] p-8 flex flex-col items-center gap-4 text-center">
        <CheckCircle className="w-12 h-12 text-[#22C55E]" />
        <h2 className="text-xl font-bold text-white">Reset link sent</h2>
        <p className="text-sm text-[#A0A0BC]">Check your email for a password reset link.</p>
        <Link href="/login" className="text-sm text-[#FF6B2B]">Back to login</Link>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-[#252538] rounded-2xl border border-[#3A3A55] p-6 flex flex-col gap-5">
        <div>
          <h2 className="text-xl font-bold text-white">Forgot password</h2>
          <p className="text-sm text-[#A0A0BC] mt-1">We&apos;ll send you a reset link.</p>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            label="Email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />
          <Button type="submit" loading={loading} fullWidth size="lg">
            Send reset link
          </Button>
        </form>
      </div>
      <p className="text-center text-sm text-[#A0A0BC]">
        <Link href="/login" className="text-[#FF6B2B] font-semibold">Back to login</Link>
      </p>
    </div>
  )
}
