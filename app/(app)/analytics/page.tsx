import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { PLAN_LIMITS } from '@/types'
import { AnalyticsDashboard } from '@/components/analytics/AnalyticsDashboard'
import { Lock } from 'lucide-react'
import Link from 'next/link'

export default async function AnalyticsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: subscription } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', user.id)
    .single()

  const plan = subscription?.plan ?? 'free_trial'
  const hasAnalytics = PLAN_LIMITS[plan as keyof typeof PLAN_LIMITS]?.analytics

  if (!hasAnalytics) {
    return (
      <div className="max-w-lg mx-auto px-4 pt-12 flex flex-col items-center gap-5 text-center">
        <div className="w-16 h-16 rounded-full bg-[#3A3A55] flex items-center justify-center">
          <Lock className="w-8 h-8 text-[#A0A0BC]" />
        </div>
        <div>
          <h1 className="text-xl font-black text-white">Analytics on Pro & Agency</h1>
          <p className="text-sm text-[#A0A0BC] mt-2">
            See what&apos;s working — full engagement data, AI insights, and account-level stats.
          </p>
        </div>
        {/* Blurred placeholder */}
        <div className="w-full relative">
          <div className="blur-sm pointer-events-none select-none">
            <div className="grid grid-cols-2 gap-3 mb-4">
              {['Impressions', 'Likes', 'Comments', 'Shares'].map(label => (
                <div key={label} className="bg-[#252538] rounded-2xl border border-[#3A3A55] p-4">
                  <div className="text-2xl font-black text-white">—</div>
                  <div className="text-xs text-[#A0A0BC]">{label}</div>
                </div>
              ))}
            </div>
            <div className="bg-[#252538] rounded-2xl border border-[#3A3A55] p-4 h-24" />
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <Link href="/settings?tab=billing"
              className="px-6 py-3 rounded-xl bg-[#FF6B2B] text-white font-semibold text-sm shadow-lg shadow-[#FF6B2B]/30">
              Upgrade to Pro — $49/mo
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const { data: analytics } = await supabase
    .from('post_analytics')
    .select('*, posts(id, post_body, job_id, created_at, jobs(job_type, location))')
    .eq('user_id', user.id)
    .order('fetched_at', { ascending: false })
    .limit(50)

  const { data: accountAnalytics } = await supabase
    .from('account_analytics')
    .select('*')
    .eq('user_id', user.id)
    .order('recorded_at', { ascending: false })

  const { data: aiInsight } = await supabase
    .from('ai_insights')
    .select('*')
    .eq('user_id', user.id)
    .single()

  return (
    <AnalyticsDashboard
      analytics={analytics ?? []}
      accountAnalytics={accountAnalytics ?? []}
      aiInsight={aiInsight}
      plan={plan}
    />
  )
}
