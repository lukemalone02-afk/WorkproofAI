import { NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { createBundleSocialProfile } from '@/lib/bundlesocial'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await request.json()

    // Create bundle.social profile in background (non-blocking)
    let bundleProfileId: string | null = null
    try {
      bundleProfileId = await createBundleSocialProfile(user.email ?? user.id)
    } catch {
      // Non-fatal — can retry from settings
    }

    const serviceClient = await createServiceClient()

    const { data, error } = await serviceClient
      .from('business_profiles')
      .insert({
        user_id: user.id,
        business_name: body.business_name,
        owner_name: body.owner_name,
        trade_types: body.trade_types,
        location: body.location,
        tagline: body.tagline || null,
        target_audience: body.target_audience,
        tone: body.tone,
        phone: body.phone || null,
        website: body.website || null,
        include_phone: body.include_phone,
        include_website: body.include_website,
        include_cta: body.include_cta,
        preferred_hashtags: body.preferred_hashtags ?? [],
        bundle_social_profile_id: bundleProfileId,
      })
      .select()
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    // Create free trial subscription
    await serviceClient.from('subscriptions').insert({
      user_id: user.id,
      plan: 'free_trial',
      status: 'trialing',
      posts_used_this_month: 0,
      trial_ends_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
    })

    return NextResponse.json(data)
  } catch (err) {
    console.error('Profile POST error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await request.json()
    const serviceClient = await createServiceClient()

    const { data, error } = await serviceClient
      .from('business_profiles')
      .update({
        business_name: body.business_name,
        owner_name: body.owner_name,
        trade_types: body.trade_types,
        location: body.location,
        tagline: body.tagline || null,
        target_audience: body.target_audience,
        tone: body.tone,
        phone: body.phone || null,
        website: body.website || null,
        include_phone: body.include_phone,
        include_website: body.include_website,
        include_cta: body.include_cta,
        preferred_hashtags: body.preferred_hashtags ?? [],
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', user.id)
      .select()
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json(data)
  } catch (err) {
    console.error('Profile PUT error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
