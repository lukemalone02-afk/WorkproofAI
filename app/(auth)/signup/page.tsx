'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { CheckCircle } from 'lucide-react'

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
  </svg>
)

export default function SignupPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [done, setDone] = useState(false)

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault()
    if (password.length < 8) {
      toast('error', 'Password must be at least 8 characters.')
      return
    }
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    })
    if (error) {
      toast('error', error.message)
      setLoading(false)
    } else {
      setDone(true)
    }
  }

  async function handleGoogle() {
    setGoogleLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    })
    if (error) {
      toast('error', error.message)
      setGoogleLoading(false)
    }
  }

  if (done) {
    return (
      <div className="bg-[#252538] rounded-2xl border border-[#3A3A55] p-8 flex flex-col items-center gap-4 text-center">
        <CheckCircle className="w-12 h-12 text-[#22C55E]" />
        <h2 className="text-xl font-bold text-white">Check your email</h2>
        <p className="text-sm text-[#A0A0BC]">
          We sent a confirmation link to <strong className="text-white">{email}</strong>. Click it to activate your account — no credit card needed.
        </p>
        <Button variant="ghost" onClick={() => router.push('/login')}>
          Back to login
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-[#252538] rounded-2xl border border-[#3A3A55] p-6 flex flex-col gap-5">
        <div>
          <h2 className="text-xl font-bold text-white">Start free — 14 days on us</h2>
          <p className="text-sm text-[#A0A0BC] mt-1">No credit card required.</p>
        </div>

        <form onSubmit={handleSignup} className="flex flex-col gap-4">
          <Input
            label="Email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
          <Input
            label="Password"
            type="password"
            placeholder="At least 8 characters"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            autoComplete="new-password"
            hint="Minimum 8 characters"
          />
          <Button type="submit" loading={loading} fullWidth size="lg">
            Create account
          </Button>
        </form>

        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-[#3A3A55]" />
          <span className="text-xs text-[#5A5A7A]">or</span>
          <div className="flex-1 h-px bg-[#3A3A55]" />
        </div>

        <Button variant="secondary" loading={googleLoading} fullWidth onClick={handleGoogle}>
          <GoogleIcon />
          Continue with Google
        </Button>
      </div>

      <p className="text-center text-sm text-[#A0A0BC]">
        Already have an account?{' '}
        <Link href="/login" className="text-[#FF6B2B] font-semibold hover:text-[#FF8550]">
          Log in
        </Link>
      </p>
    </div>
  )
}
