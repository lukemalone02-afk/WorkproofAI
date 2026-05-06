import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { FloatingActionButton } from '@/components/layout/FloatingActionButton'
import { JobCard } from '@/components/jobs/JobCard'

export default async function JobsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: jobs } = await supabase
    .from('jobs')
    .select(`
      *,
      job_photos(id, type, storage_url, order_index),
      posts(id, status, platforms, scheduled_for, published_at, post_analytics(*))
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  return (
    <>
      <div className="max-w-lg mx-auto px-4 pt-6 pb-4">
        <h1 className="text-2xl font-black text-white mb-5">Job History</h1>
        {!jobs?.length ? (
          <div className="flex flex-col items-center gap-3 py-20 text-center">
            <div className="text-4xl">📋</div>
            <p className="text-[#A0A0BC] text-sm">No jobs yet. Start by posting your first job!</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {jobs.map(job => <JobCard key={job.id} job={job} />)}
          </div>
        )}
      </div>
      <FloatingActionButton />
    </>
  )
}
