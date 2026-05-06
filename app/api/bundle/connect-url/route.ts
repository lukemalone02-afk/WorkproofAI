import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getBundleConnectionUrl } from '@/lib/bundlesocial'

export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase
      .from('business_profiles')
      .select('bundle_social_profile_id')
      .eq('user_id', user.id)
      .single()

    if (!profile?.bundle_social_profile_id) {
      return NextResponse.json({ error: 'No bundle.social profile found.' }, { status: 404 })
    }

    const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL}/settings?tab=socials`
    const url = await getBundleConnectionUrl(profile.bundle_social_profile_id, redirectUri)
    return NextResponse.json({ url })
  } catch (err) {
    console.error('Bundle connect-url error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
