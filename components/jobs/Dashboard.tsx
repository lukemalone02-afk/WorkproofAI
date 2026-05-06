'use client'

import { useState } from 'react'
import Link from 'next/link'
import { BusinessProfile, Subscription, Job, PLAN_LIMITS } from '@/types'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { JobCard } from './JobCard'
import { AlertTriangle } from 'lucide-react'

type Filter = 'all' | 'published' | 'scheduled' | 'draft'

interface DashboardProps {
  profile: BusinessProfile
  subscription: Subscription | null
  jobs: Job[]
}

export function Dashboard({ profile, subscription, jobs }: DashboardProps) {
  const [filter, setFilter] = useState<Filter>('all')

  const plan = subscription?.plan ?? 'free_trial'
  const limits = PLAN_LIMITS[plan]
  const postsUsed = subscription?.posts_used_this_month ?? 0
  const postsLimit = limits.posts === Infinity ? null : limits.posts
  const usagePercent = postsLimit ? Math.min((postsUsed / postsLimit) * 100, 100) : 0
  const nearLimit = postsLimit && postsUsed >= postsLimit * 0.8

  const filtered = filter === 'all' ? jobs : jobs.filter(j => {
    const post = j.posts?.[0]
    if (!post) return filter === 'draft'
    return post.status === filter
  })

  const filters: Filter[] = ['all', 'published', 'scheduled', 'draft']

  return (
    <div className="max-w-lg mx-auto px-4 pt-6 pb-4 flex flex-col gap-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-[#A0A0BC]">G&apos;day,</p>
          <h1 className="text-2xl font-black text-white">{profile.owner_name} 👋</h1>
        </div>
        <div className="text-right">
          <span className="text-xs font-semibold px-2 py-1 rounded-lg bg-[#FF6B2B]/20 text-[#FF6B2B]">
            {PLAN_LIMITS[plan].label}
          </span>
        </div>
      </div>

      {/* Usage counter */}
      {postsLimit && (
        <Card className="p-4 flex flex-col gap-2">
          <div className="flex justify-between items-center">
            <span className="text-sm text-[#A0A0BC]">
              {postsUsed} of {postsLimit} posts used this month
            </span>
            {nearLimit && postsUsed < postsLimit && (
              <span className="text-xs text-[#F59E0B]">
                {postsLimit - postsUsed} left
              </span>
            )}
          </div>
          <div className="h-2 rounded-full bg-[#3A3A55] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${usagePercent >= 100 ? 'bg-[#EF4444]' : usagePercent >= 80 ? 'bg-[#F59E0B]' : 'bg-[#FF6B2B]'}`}
              style={{ width: `${usagePercent}%` }}
            />
          </div>
          {postsUsed >= (postsLimit ?? 0) && (
            <div className="flex items-center gap-2 mt-1">
              <AlertTriangle className="w-4 h-4 text-[#EF4444] shrink-0" />
              <p className="text-xs text-[#EF4444]">
                You&apos;ve hit your monthly limit.{' '}
                <Link href="/settings?tab=billing" className="underline font-semibold">Upgrade your plan</Link> to keep posting.
              </p>
            </div>
          )}
          {nearLimit && postsUsed < (postsLimit ?? 0) && (
            <p className="text-xs text-[#F59E0B]">
              You&apos;re nearly at your limit.{' '}
              <Link href="/settings?tab=billing" className="underline">Upgrade for more posts.</Link>
            </p>
          )}
        </Card>
      )}

      {/* Trial notice */}
      {plan === 'free_trial' && (
        <Card className="p-4 border-[#FF6B2B]/30 bg-[#FF6B2B]/5">
          <p className="text-sm text-[#FF6B2B] font-medium">
            Free trial — {subscription?.trial_ends_at
              ? `expires ${new Date(subscription.trial_ends_at).toLocaleDateString('en-AU', { day: 'numeric', month: 'long' })}`
              : '14 days remaining'}.{' '}
            <Link href="/settings?tab=billing" className="underline">Choose a plan</Link>
          </p>
        </Card>
      )}

      {/* Filter tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {filters.map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors capitalize ${
              filter === f
                ? 'bg-[#FF6B2B] text-white'
                : 'bg-[#252538] text-[#A0A0BC] hover:text-white'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Job feed */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <div className="text-4xl">📸</div>
          <p className="text-[#A0A0BC] text-sm">No jobs yet. Tap the + button to add your first job.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map(job => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      )}
    </div>
  )
}
