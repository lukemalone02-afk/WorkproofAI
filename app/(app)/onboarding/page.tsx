import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { OnboardingForm } from '@/components/profile/OnboardingForm'

export default async function OnboardingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('business_profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (profile) redirect('/')

  return (
    <div className="max-w-lg mx-auto px-4 pt-8 pb-8">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-black text-white">
          Set up your <span className="text-[#FF6B2B]">business</span>
        </h1>
        <p className="mt-2 text-sm text-[#A0A0BC]">
          This powers the AI — the more you fill in, the better your posts.
        </p>
      </div>
      <OnboardingForm userId={user.id} />
    </div>
  )
}
