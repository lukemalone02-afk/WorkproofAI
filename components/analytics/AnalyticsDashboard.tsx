'use client'

import { useState } from 'react'
import { PostAnalytic, AccountAnalytic, AiInsight } from '@/types'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Eye, ThumbsUp, MessageCircle, Share2, Bookmark, Sparkles, RefreshCw } from 'lucide-react'
import { useToast } from '@/components/ui/Toast'

interface AnalyticsDashboardProps {
  analytics: (PostAnalytic & { posts?: { id: string; post_body: string; jobs?: { job_type: string; location: string } } })[]
  accountAnalytics: AccountAnalytic[]
  aiInsight: AiInsight | null
  plan: string
}

export function AnalyticsDashboard({ analytics, accountAnalytics, aiInsight, plan }: AnalyticsDashboardProps) {
  const { toast } = useToast()
  const [insight, setInsight] = useState<AiInsight | null>(aiInsight)
  const [refreshing, setRefreshing] = useState(false)

  const totalImpressions = analytics.reduce((s, a) => s + a.impressions, 0)
  const totalLikes = analytics.reduce((s, a) => s + a.likes, 0)
  const totalComments = analytics.reduce((s, a) => s + a.comments, 0)
  const totalShares = analytics.reduce((s, a) => s + a.shares, 0)
  const totalSaves = analytics.reduce((s, a) => s + a.saves, 0)

  // Best performing post
  const postMap = new Map<string, { total: number; post: typeof analytics[0] }>()
  analytics.forEach(a => {
    const score = a.likes + a.comments * 2 + a.shares * 3 + a.impressions * 0.01
    const existing = postMap.get(a.post_id)
    if (!existing || score > existing.total) postMap.set(a.post_id, { total: score, post: a })
  })
  const bestPost = [...postMap.values()].sort((a, b) => b.total - a.total)[0]?.post

  async function refreshInsights() {
    setRefreshing(true)
    try {
      const res = await fetch('/api/ai/insights', { method: 'POST' })
      if (!res.ok) {
        const data = await res.json()
        toast('error', data.error ?? 'Failed to refresh insights.')
        return
      }
      const data = await res.json()
      setInsight(data)
      toast('success', 'Insights updated!')
    } catch {
      toast('error', 'Something went wrong.')
    } finally {
      setRefreshing(false)
    }
  }

  const statCards = [
    { label: 'Impressions', value: totalImpressions, icon: Eye },
    { label: 'Likes', value: totalLikes, icon: ThumbsUp },
    { label: 'Comments', value: totalComments, icon: MessageCircle },
    { label: 'Shares', value: totalShares, icon: Share2 },
    { label: 'Saves', value: totalSaves, icon: Bookmark },
  ]

  return (
    <div className="max-w-lg mx-auto px-4 pt-6 pb-4 flex flex-col gap-5">
      <h1 className="text-2xl font-black text-white">Analytics</h1>

      {/* Summary stats */}
      <div className="grid grid-cols-2 gap-3">
        {statCards.map(({ label, value, icon: Icon }) => (
          <Card key={label} raised className="p-4 flex flex-col gap-1">
            <Icon className="w-4 h-4 text-[#A0A0BC]" />
            <span className="text-2xl font-black text-white">{value.toLocaleString()}</span>
            <span className="text-xs text-[#A0A0BC]">{label}</span>
          </Card>
        ))}
      </div>

      {/* Account analytics (followers) */}
      {accountAnalytics.length > 0 && (
        <Card className="p-4">
          <h2 className="text-sm font-bold text-white mb-3">Followers</h2>
          <div className="flex flex-col gap-2">
            {accountAnalytics.slice(0, 5).map(a => (
              <div key={a.id} className="flex items-center justify-between">
                <span className="text-sm capitalize text-[#A0A0BC]">{a.platform}</span>
                <span className="text-sm font-bold text-white">{a.followers.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Best performing post */}
      {bestPost?.posts && (
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-sm font-bold text-white">Top Post</span>
            <span className="text-xs bg-[#FF6B2B]/20 text-[#FF6B2B] px-2 py-0.5 rounded-full">Best performer</span>
          </div>
          <p className="text-sm text-[#A0A0BC] line-clamp-3 mb-2">{bestPost.posts.post_body}</p>
          {bestPost.posts.jobs && (
            <p className="text-xs text-[#5A5A7A]">{bestPost.posts.jobs.job_type} · {bestPost.posts.jobs.location}</p>
          )}
          <div className="flex gap-4 mt-3 text-xs text-[#A0A0BC]">
            <span>👍 {bestPost.likes}</span>
            <span>💬 {bestPost.comments}</span>
            <span>↗️ {bestPost.impressions}</span>
          </div>
        </Card>
      )}

      {/* AI Insights */}
      <Card className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#FF6B2B]" />
            <span className="text-sm font-bold text-white">AI Performance Insights</span>
          </div>
          <Button variant="ghost" size="sm" loading={refreshing} onClick={refreshInsights}>
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </Button>
        </div>

        {insight ? (
          <>
            <p className="text-sm text-[#A0A0BC] leading-relaxed">{insight.insights_text}</p>
            <p className="text-xs text-[#5A5A7A] mt-3">
              Last updated {new Date(insight.generated_at).toLocaleDateString('en-AU', { day: 'numeric', month: 'long' })}
            </p>
          </>
        ) : (
          <div className="text-center py-4">
            <p className="text-sm text-[#A0A0BC] mb-3">No insights yet — publish some posts and come back after 48 hours.</p>
            <Button variant="secondary" size="sm" loading={refreshing} onClick={refreshInsights}>
              Generate Insights
            </Button>
          </div>
        )}
      </Card>

      {/* No data state */}
      {analytics.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <div className="text-4xl">📊</div>
          <p className="text-sm text-[#A0A0BC]">No engagement data yet. Analytics appear 48–72 hours after your posts go live.</p>
        </div>
      )}
    </div>
  )
}
