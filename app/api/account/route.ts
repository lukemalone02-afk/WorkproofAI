import { NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { deleteBundleProfile } from '@/lib/bundlesocial'

export async function DELETE() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const serviceClient = await createServiceClient()

    // Delete bundle.social profile
    const { data: profile } = await serviceClient
      .from('business_profiles')
      .select('bundle_social_profile_id')
      .eq('user_id', user.id)
      .single()

    if (profile?.bundle_social_profile_id) {
      try {
        await deleteBundleProfile(profile.bundle_social_profile_id)
      } catch (err) {
        console.error('bundle.social profile deletion failed:', err)
      }
    }

    // Delete all user data in order (foreign keys)
    await serviceClient.from('post_analytics').delete().eq('user_id', user.id)
    await serviceClient.from('account_analytics').delete().eq('user_id', user.id)
    await serviceClient.from('ai_insights').delete().eq('user_id', user.id)

    const { data: posts } = await serviceClient
      .from('posts')
      .select('id')
      .eq('user_id', user.id)
    if (posts?.length) {
      await serviceClient.from('post_analytics').delete().in('post_id', posts.map(p => p.id))
    }
    await serviceClient.from('posts').delete().eq('user_id', user.id)

    const { data: jobs } = await serviceClient.from('jobs').select('id').eq('user_id', user.id)
    if (jobs?.length) {
      await serviceClient.from('job_photos').delete().in('job_id', jobs.map(j => j.id))
    }
    await serviceClient.from('jobs').delete().eq('user_id', user.id)
    await serviceClient.from('business_profiles').delete().eq('user_id', user.id)
    await serviceClient.from('subscriptions').delete().eq('user_id', user.id)

    // Delete auth user via admin API
    await serviceClient.auth.admin.deleteUser(user.id)

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Account deletion error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
