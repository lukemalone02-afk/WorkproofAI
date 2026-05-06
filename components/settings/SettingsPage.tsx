'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { BusinessProfile, Subscription, PLAN_LIMITS } from '@/types'
import { OnboardingForm } from '@/components/profile/OnboardingForm'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { useToast } from '@/components/ui/Toast'
import { createClient } from '@/lib/supabase/client'
import { LogOut, Trash2, ExternalLink, Check } from 'lucide-react'

type Tab = 'profile' | 'socials' | 'billing' | 'notifications'

interface SettingsPageProps {
  profile: BusinessProfile
  subscription: Subscription | null
  userEmail: string
  initialTab: string
}

export function SettingsPage({ profile, subscription, userEmail, initialTab }: SettingsPageProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [activeTab, setActiveTab] = useState<Tab>((initialTab as Tab) ?? 'profile')
  const [portalLoading, setPortalLoading] = useState(false)
  const [connectLoading, setConnectLoading] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const plan = subscription?.plan ?? 'free_trial'
  const planInfo = PLAN_LIMITS[plan as keyof typeof PLAN_LIMITS]

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  async function openBillingPortal() {
    setPortalLoading(true)
    try {
      const res = await fetch('/api/stripe/create-portal', { method: 'POST' })
      const data = await res.json()
      if (data.url) window.location.href = data.url
      else toast('error', 'Could not open billing portal.')
    } catch {
      toast('error', 'Something went wrong.')
    } finally {
      setPortalLoading(false)
    }
  }

  async function handleUpgrade(selectedPlan: string) {
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: selectedPlan }),
      })
      const data = await res.json()
      if (data.url) window.location.href = data.url
      else toast('error', 'Could not start checkout.')
    } catch {
      toast('error', 'Something went wrong.')
    }
  }

  async function connectSocials() {
    setConnectLoading(true)
    try {
      const res = await fetch('/api/bundle/connect-url')
      const data = await res.json()
      if (data.url) window.open(data.url, '_blank')
      else toast('error', 'Could not get connection URL.')
    } catch {
      toast('error', 'Something went wrong.')
    } finally {
      setConnectLoading(false)
    }
  }

  async function handleDeleteAccount() {
    setDeleting(true)
    try {
      const res = await fetch('/api/account', { method: 'DELETE' })
      if (!res.ok) {
        const data = await res.json()
        toast('error', data.error ?? 'Could not delete account.')
        return
      }
      const supabase = createClient()
      await supabase.auth.signOut()
      router.push('/signup')
    } catch {
      toast('error', 'Something went wrong.')
    } finally {
      setDeleting(false)
    }
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: 'profile', label: 'Profile' },
    { id: 'socials', label: 'Socials' },
    { id: 'billing', label: 'Billing' },
    { id: 'notifications', label: 'Notifs' },
  ]

  return (
    <div className="max-w-lg mx-auto px-4 pt-6 pb-4 flex flex-col gap-5">
      <h1 className="text-2xl font-black text-white">Settings</h1>

      {/* Tab bar */}
      <div className="flex gap-1 bg-[#252538] rounded-xl p-1">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === tab.id ? 'bg-[#FF6B2B] text-white' : 'text-[#A0A0BC] hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Profile tab */}
      {activeTab === 'profile' && (
        <OnboardingForm
          userId={profile.user_id}
          isEditing
          initialData={{
            ...profile,
            tagline: profile.tagline ?? '',
            phone: profile.phone ?? '',
            website: profile.website ?? '',
            preferred_hashtags: profile.preferred_hashtags?.join(', ') ?? '',
          }}
        />
      )}

      {/* Socials tab */}
      {activeTab === 'socials' && (
        <div className="flex flex-col gap-4">
          <Card className="p-4 flex flex-col gap-4">
            <h2 className="text-base font-bold text-white">Connected Accounts</h2>
            <p className="text-sm text-[#A0A0BC]">
              Connect your Facebook, Instagram, and Google Business Profile via bundle.social. Your posts will publish directly to all connected accounts.
            </p>
            {profile.bundle_social_profile_id ? (
              <div className="flex flex-col gap-2">
                {['Facebook', 'Instagram', 'Google Business'].map(platform => (
                  <div key={platform} className="flex items-center justify-between py-2 border-b border-[#3A3A55] last:border-0">
                    <span className="text-sm text-white">{platform}</span>
                    <Badge variant="default">Check in app</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <Badge variant="warning">No accounts connected</Badge>
            )}
            <Button variant="secondary" loading={connectLoading} onClick={connectSocials}>
              <ExternalLink className="w-4 h-4" />
              {profile.bundle_social_profile_id ? 'Manage Connections' : 'Connect Social Accounts'}
            </Button>
          </Card>
        </div>
      )}

      {/* Billing tab */}
      {activeTab === 'billing' && (
        <div className="flex flex-col gap-4">
          <Card className="p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">Current Plan</h2>
              <Badge variant="accent">{planInfo.label}</Badge>
            </div>
            <p className="text-sm text-[#A0A0BC]">
              {planInfo.price} · {planInfo.posts === Infinity ? 'Unlimited' : planInfo.posts} posts/month
            </p>
            {subscription?.stripe_customer_id ? (
              <Button variant="secondary" loading={portalLoading} onClick={openBillingPortal}>
                Manage Subscription & Billing
              </Button>
            ) : (
              <p className="text-xs text-[#5A5A7A]">No billing account yet — upgrade to a paid plan to get started.</p>
            )}
          </Card>

          {/* Plan cards */}
          <div className="flex flex-col gap-3">
            {([
              { id: 'starter', name: 'Starter', price: '$19.99/mo', posts: 20, features: ['20 posts/month', 'AI post generation', 'Basic analytics'] },
              { id: 'pro', name: 'Pro', price: '$49/mo', posts: 60, features: ['60 posts/month', 'Scheduling', 'Full analytics', 'AI learning'] },
              { id: 'agency', name: 'Agency', price: '$119/mo', posts: null, features: ['Unlimited posts', 'Scheduling', 'Full analytics', 'AI learning', 'Multi-profile'] },
            ] as const).map(p => (
              <Card key={p.id} raised={plan === p.id} className={`p-4 ${plan === p.id ? 'border-[#FF6B2B]' : ''}`}>
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <span className="font-bold text-white">{p.name}</span>
                    <span className="text-sm text-[#A0A0BC] ml-2">{p.price}</span>
                  </div>
                  {plan === p.id && <Badge variant="accent">Current</Badge>}
                </div>
                <ul className="flex flex-col gap-1 mb-3">
                  {p.features.map(f => (
                    <li key={f} className="flex items-center gap-2 text-xs text-[#A0A0BC]">
                      <Check className="w-3 h-3 text-[#22C55E]" /> {f}
                    </li>
                  ))}
                </ul>
                {plan !== p.id && (
                  <Button fullWidth size="sm" onClick={() => handleUpgrade(p.id)}>
                    Upgrade to {p.name}
                  </Button>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Notifications tab */}
      {activeTab === 'notifications' && (
        <Card className="p-4">
          <h2 className="text-base font-bold text-white mb-3">Notifications</h2>
          <p className="text-sm text-[#A0A0BC]">Notification preferences coming soon. You&apos;ll receive an email when posts are published and a weekly performance summary.</p>
        </Card>
      )}

      {/* Account actions */}
      <div className="flex flex-col gap-3 pt-4 border-t border-[#3A3A55]">
        <p className="text-xs text-[#5A5A7A]">Logged in as {userEmail}</p>
        <Button variant="ghost" onClick={handleLogout} className="justify-start">
          <LogOut className="w-4 h-4" /> Log out
        </Button>
        {!deleteConfirm ? (
          <Button variant="ghost" onClick={() => setDeleteConfirm(true)} className="justify-start text-[#EF4444] hover:text-red-400">
            <Trash2 className="w-4 h-4" /> Delete account
          </Button>
        ) : (
          <Card className="p-4 border-[#EF4444]/30 bg-[#EF4444]/5">
            <p className="text-sm text-white font-medium mb-1">Are you sure?</p>
            <p className="text-xs text-[#A0A0BC] mb-3">This will permanently delete your account, all jobs, posts, and disconnect your social accounts. This cannot be undone.</p>
            <div className="flex gap-2">
              <Button variant="danger" size="sm" loading={deleting} onClick={handleDeleteAccount}>
                Yes, delete everything
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setDeleteConfirm(false)}>Cancel</Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}
