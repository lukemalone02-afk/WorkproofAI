import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { SettingsPage } from '@/components/settings/SettingsPage'

export default async function Settings({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: profile }, { data: subscription }] = await Promise.all([
    supabase.from('business_profiles').select('*').eq('user_id', user.id).single(),
    supabase.from('subscriptions').select('*').eq('user_id', user.id).single(),
  ])

  if (!profile) redirect('/onboarding')

  return (
    <SettingsPage
      profile={profile}
      subscription={subscription}
      userEmail={user.email ?? ''}
      initialTab={tab ?? 'profile'}
    />
  )
}
