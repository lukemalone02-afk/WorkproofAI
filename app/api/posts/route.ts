import { NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { publishBundlePost } from '@/lib/bundlesocial'
import { PLAN_LIMITS } from '@/types'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await request.json()
    const { job_id, post_body, hashtags, platforms, scheduled_for, photo_urls, profile_id } = body

    const serviceClient = await createServiceClient()

    // Check usage limit
    const { data: subscription } = await serviceClient
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .single()

    const plan = subscription?.plan ?? 'free_trial'
    const limit = PLAN_LIMITS[plan as keyof typeof PLAN_LIMITS].posts
    const used = subscription?.posts_used_this_month ?? 0

    if (limit !== Infinity && used >= limit) {
      return NextResponse.json({ error: 'monthly_limit_reached', message: "You've hit your monthly post limit. Upgrade your plan to continue." }, { status: 403 })
    }

    // Scheduling gate
    if (scheduled_for && !PLAN_LIMITS[plan as keyof typeof PLAN_LIMITS].scheduling) {
      return NextResponse.json({ error: 'scheduling_not_available', message: 'Scheduling is available on Pro and Agency plans only.' }, { status: 403 })
    }

    // Build combined content string
    const content = `${post_body}\n\n${hashtags.map((h: string) => `#${h.replace(/^#/, '')}`).join(' ')}`

    let bundlePostId: string | null = null
    let postStatus: string = scheduled_for ? 'scheduled' : 'published'

    // Publish via bundle.social if profile is connected
    if (profile_id) {
      try {
        bundlePostId = await publishBundlePost({
          profileId: profile_id,
          platforms,
          content,
          mediaUrls: photo_urls ?? [],
          ...(scheduled_for ? { scheduledAt: scheduled_for } : {}),
        })
      } catch (err) {
        console.error('bundle.social publish error:', err)
        postStatus = 'draft'
        bundlePostId = null
      }
    } else {
      postStatus = 'draft'
    }

    const { data: post, error } = await serviceClient
      .from('posts')
      .insert({
        job_id,
        user_id: user.id,
        post_body,
        hashtags,
        platforms,
        status: postStatus,
        scheduled_for: scheduled_for ?? null,
        published_at: postStatus === 'published' ? new Date().toISOString() : null,
        bundle_social_post_id: bundlePostId,
        analytics_fetched: false,
      })
      .select()
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    // Update job status
    await serviceClient
      .from('jobs')
      .update({ status: postStatus, published_at: postStatus === 'published' ? new Date().toISOString() : null })
      .eq('id', job_id)

    // Increment usage counter
    await serviceClient
      .from('subscriptions')
      .update({ posts_used_this_month: used + 1 })
      .eq('user_id', user.id)

    return NextResponse.json({ post, connected: !!profile_id })
  } catch (err) {
    console.error('Posts POST error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
