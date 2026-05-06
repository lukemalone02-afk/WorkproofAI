import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { NewJobWizard } from '@/components/jobs/NewJobWizard'

export default async function NewJobPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('business_profiles')
    .select('*')
    .eq('user_id', user.id)
    .single()

  if (!profile) redirect('/onboarding')

  const { data: subscription } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', user.id)
    .single()

  const plan = subscription?.plan ?? 'free_trial'
  const postsUsed = subscription?.posts_used_this_month ?? 0

  return (
    <NewJobWizard
      profile={profile}
      plan={plan}
      postsUsed={postsUsed}
    />
  )
}
