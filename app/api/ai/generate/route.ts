import { NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { createClient } from '@/lib/supabase/server'
import { PLAN_LIMITS } from '@/types'

function getAnthropic() { return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY }) }

async function buildPerformanceInsights(userId: string, plan: string, supabase: Awaited<ReturnType<typeof createClient>>): Promise<string> {
  if (!PLAN_LIMITS[plan as keyof typeof PLAN_LIMITS]?.aiLearning) {
    return 'No performance data available on this plan.'
  }

  const { data: analytics } = await supabase
    .from('post_analytics')
    .select('*, posts(post_body, created_at)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(20)

  if (!analytics || analytics.length < 5) {
    return 'Insufficient data yet — write a strong general post for this trade type and location.'
  }

  const sorted = [...analytics].sort((a, b) => (b.likes + b.comments * 2 + b.shares * 3) - (a.likes + a.comments * 2 + a.shares * 3))
  const top = sorted.slice(0, Math.ceil(sorted.length * 0.3))
  const avgLength = Math.round(top.reduce((s, a) => s + (a.posts?.post_body?.split(' ').length ?? 0), 0) / top.length)
  const totalImpressions = analytics.reduce((s, a) => s + a.impressions, 0)

  return `This business has ${analytics.length} posts with engagement data. Top performing posts had these characteristics:
- Average length of top posts: ${avgLength} words
- Total reach across all posts: ${totalImpressions} impressions
- Top posts averaged ${Math.round(top.reduce((s, a) => s + a.likes, 0) / top.length)} likes and ${Math.round(top.reduce((s, a) => s + a.comments, 0) / top.length)} comments.
Lowest performing posts tended to be vague about the problem solved. Focus on being specific about the problem, the solution, and the outcome.`
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await request.json()
    const { job_type, location, description, profile, plan } = body

    const performanceInsights = await buildPerformanceInsights(user.id, plan, supabase)

    const userMessage = `Business Profile:
- Business Name: ${profile.business_name}
- Trade Type: ${profile.trade_types?.join(', ')}
- Location: ${profile.location}
- Tone: ${profile.tone}
- Target Audience: ${profile.target_audience}
- Tagline: ${profile.tagline ?? 'None'}
- Include phone: ${profile.include_phone ? 'yes' : 'no'}${profile.include_phone && profile.phone ? ` — ${profile.phone}` : ''}
- Include website: ${profile.include_website ? 'yes' : 'no'}${profile.include_website && profile.website ? ` — ${profile.website}` : ''}
- Include CTA: ${profile.include_cta ? 'yes' : 'no'}
- Preferred hashtags: ${profile.preferred_hashtags?.length ? profile.preferred_hashtags.join(', ') : 'none'}

Job Details:
- Job type: ${job_type}
- Location: ${location}
- Description: ${description}

Performance Insights (based on this business's past posts — use these to write a better post):
${performanceInsights}

Write a before-and-after social media post for this job. Make it punchy, real, and specific to the job described. Do not make up details not provided. Keep it under 200 words.`

    const anthropic = getAnthropic()
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      system: `You are a social media copywriter specialising in trade businesses in Australia.
Your job is to write engaging, authentic before-and-after job posts for tradies.
Write in the tone and style specified in the business profile.
Posts should feel human, not corporate.
Avoid filler phrases like "Excited to share" or "We are pleased to announce".
Always write as if the tradie themselves is speaking.
If performance insights are provided, use them to inform your writing style — lean into what has worked for this business.
Return a JSON object with two fields: "post" (the post body) and "hashtags" (array of 10-15 relevant hashtags).
Return only valid JSON, no markdown, no preamble.`,
      messages: [{ role: 'user', content: userMessage }],
    })

    const text = message.content[0].type === 'text' ? message.content[0].text : ''
    const result = JSON.parse(text)

    return NextResponse.json({ post: result.post, hashtags: result.hashtags })
  } catch (err) {
    console.error('AI generate error:', err)
    return NextResponse.json({ error: 'Failed to generate post. Please try again.' }, { status: 500 })
  }
}
