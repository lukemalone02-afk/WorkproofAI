import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { FloatingActionButton } from '@/components/layout/FloatingActionButton'
import { Dashboard } from '@/components/jobs/Dashboard'

export default async function HomePage() {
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

  const { data: jobs } = await supabase
    .from('jobs')
    .select(`
      *,
      job_photos(id, type, storage_url, order_index),
      posts(id, status, platforms, scheduled_for, published_at)
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(20)

  return (
    <>
      <Dashboard
        profile={profile}
        subscription={subscription}
        jobs={jobs ?? []}
      />
      <FloatingActionButton />
    </>
  )
}
