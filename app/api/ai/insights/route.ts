import { NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { PLAN_LIMITS } from '@/types'

function getAnthropic() { return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY }) }

export async function POST() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('plan')
      .eq('user_id', user.id)
      .single()

    const plan = subscription?.plan ?? 'free_trial'
    if (!PLAN_LIMITS[plan as keyof typeof PLAN_LIMITS]?.analytics) {
      return NextResponse.json({ error: 'Upgrade to Pro or Agency to access AI insights.' }, { status: 403 })
    }

    const { data: profile } = await supabase
      .from('business_profiles')
      .select('business_name')
      .eq('user_id', user.id)
      .single()

    const { data: analytics } = await supabase
      .from('post_analytics')
      .select('*, posts(post_body, created_at)')
      .eq('user_id', user.id)
      .order('fetched_at', { ascending: false })
      .limit(30)

    if (!analytics?.length) {
      return NextResponse.json({ error: 'Not enough data yet — publish some posts and check back in 48 hours.' }, { status: 400 })
    }

    const analyticsJson = JSON.stringify(analytics.map(a => ({
      platform: a.platform,
      impressions: a.impressions,
      likes: a.likes,
      comments: a.comments,
      shares: a.shares,
      saves: a.saves,
      post_snippet: a.posts?.post_body?.slice(0, 100),
    })))

    const anthropic = getAnthropic()
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 400,
      system: 'You are a social media performance analyst helping Australian tradies understand what content works for their business. Write in plain, simple English — no jargon. Be specific and actionable. Keep it under 150 words. Write in second person ("Your posts that...").',
      messages: [{
        role: 'user',
        content: `Here is the engagement data for ${profile?.business_name ?? 'this business'}'s last ${analytics.length} posts:\n${analyticsJson}\nIdentify 3-4 specific patterns that explain what's working and what isn't. Give one clear recommendation for their next post.`,
      }],
    })

    const insightsText = message.content[0].type === 'text' ? message.content[0].text : ''

    const serviceClient = await createServiceClient()
    const { data: insight } = await serviceClient
      .from('ai_insights')
      .upsert({
        user_id: user.id,
        insights_text: insightsText,
        generated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' })
      .select()
      .single()

    return NextResponse.json(insight)
  } catch (err) {
    console.error('AI insights error:', err)
    return NextResponse.json({ error: 'Failed to generate insights. Please try again.' }, { status: 500 })
  }
}
