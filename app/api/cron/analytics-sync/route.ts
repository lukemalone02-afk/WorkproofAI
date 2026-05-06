import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getBundlePostAnalytics } from '@/lib/bundlesocial'

export async function GET(request: Request) {
  // Verify cron secret to prevent unauthorized calls
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = await createServiceClient()
  const cutoff = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString()

  const { data: posts } = await supabase
    .from('posts')
    .select('id, user_id, bundle_social_post_id, platforms, published_at')
    .eq('status', 'published')
    .eq('analytics_fetched', false)
    .lt('published_at', cutoff)
    .not('bundle_social_post_id', 'is', null)
    .limit(50)

  if (!posts?.length) {
    return NextResponse.json({ synced: 0 })
  }

  let synced = 0
  for (const post of posts) {
    try {
      const analyticsData = await getBundlePostAnalytics(post.bundle_social_post_id)

      // bundle.social returns per-platform analytics
      const platforms = Array.isArray(analyticsData) ? analyticsData : [analyticsData]

      const analyticsRows = platforms.map((d: Record<string, unknown>) => ({
        post_id: post.id,
        user_id: post.user_id,
        platform: d.platform ?? 'unknown',
        impressions: d.impressions ?? 0,
        impressions_unique: d.impressions_unique ?? d.uniqueImpressions ?? 0,
        views: d.views ?? 0,
        likes: d.likes ?? 0,
        comments: d.comments ?? 0,
        shares: d.shares ?? 0,
        saves: d.saves ?? 0,
        fetched_at: new Date().toISOString(),
      }))

      await supabase.from('post_analytics').insert(analyticsRows)
      await supabase.from('posts').update({ analytics_fetched: true }).eq('id', post.id)
      synced++
    } catch (err) {
      console.error(`Analytics sync failed for post ${post.id}:`, err)
    }
  }

  return NextResponse.json({ synced })
}
