import { redirect, notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { ArrowLeft, ThumbsUp, MessageCircle, Share2, Eye, Bookmark } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { PlatformIcon } from '@/components/ui/PlatformIcon'
import { PostStatus } from '@/types'

const statusVariant: Record<PostStatus, 'success' | 'warning' | 'default' | 'error'> = {
  published: 'success', scheduled: 'warning', draft: 'default', failed: 'error',
}

export default async function JobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: job } = await supabase
    .from('jobs')
    .select(`
      *,
      job_photos(*, order_index),
      posts(*, post_analytics(*))
    `)
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (!job) notFound()

  const post = job.posts?.[0]
  const beforePhotos = job.job_photos?.filter((p: { type: string }) => p.type === 'before').sort((a: { order_index: number }, b: { order_index: number }) => a.order_index - b.order_index) ?? []
  const afterPhotos = job.job_photos?.filter((p: { type: string }) => p.type === 'after').sort((a: { order_index: number }, b: { order_index: number }) => a.order_index - b.order_index) ?? []
  const analytics = post?.post_analytics ?? []

  return (
    <div className="max-w-lg mx-auto px-4 pt-6 pb-6">
      <div className="flex items-center gap-3 mb-5">
        <Link href="/jobs" className="p-2 -ml-2 text-[#A0A0BC] hover:text-white">
          <ArrowLeft className="w-6 h-6" />
        </Link>
        <div className="flex-1">
          <h1 className="text-xl font-black text-white">{job.job_type}</h1>
          <p className="text-sm text-[#A0A0BC]">{job.location}</p>
        </div>
        {post && <Badge variant={statusVariant[post.status as PostStatus]}>{post.status}</Badge>}
      </div>

      {/* Photos */}
      {(beforePhotos.length > 0 || afterPhotos.length > 0) && (
        <div className="flex gap-3 mb-5">
          <div className="flex-1 flex flex-col gap-2">
            <span className="text-xs font-semibold text-[#A0A0BC] uppercase tracking-wide">Before</span>
            <div className="grid grid-cols-2 gap-1">
              {beforePhotos.slice(0, 4).map((p: { id: string; storage_url: string }) => (
                <img key={p.id} src={p.storage_url} alt="Before" className="rounded-lg aspect-square object-cover w-full" />
              ))}
            </div>
          </div>
          <div className="flex-1 flex flex-col gap-2">
            <span className="text-xs font-semibold text-[#A0A0BC] uppercase tracking-wide">After</span>
            <div className="grid grid-cols-2 gap-1">
              {afterPhotos.slice(0, 4).map((p: { id: string; storage_url: string }) => (
                <img key={p.id} src={p.storage_url} alt="After" className="rounded-lg aspect-square object-cover w-full" />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Post content */}
      {post && (
        <Card className="p-4 mb-4 flex flex-col gap-3">
          <p className="text-sm text-white leading-relaxed whitespace-pre-wrap">{post.post_body}</p>
          <div className="flex flex-wrap gap-1">
            {post.hashtags?.map((h: string, i: number) => (
              <span key={i} className="text-xs text-[#FF6B2B]">#{h}</span>
            ))}
          </div>
          <div className="flex gap-2 pt-1 border-t border-[#3A3A55]">
            {post.platforms?.map((p: string) => (
              <PlatformIcon key={p} platform={p} size="sm" />
            ))}
          </div>
        </Card>
      )}

      {/* Analytics */}
      {analytics.length > 0 && (
        <Card className="p-4 flex flex-col gap-3">
          <h2 className="text-sm font-bold text-white">Engagement</h2>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Impressions', value: analytics.reduce((s: number, a: { impressions: number }) => s + a.impressions, 0), icon: Eye },
              { label: 'Likes', value: analytics.reduce((s: number, a: { likes: number }) => s + a.likes, 0), icon: ThumbsUp },
              { label: 'Comments', value: analytics.reduce((s: number, a: { comments: number }) => s + a.comments, 0), icon: MessageCircle },
              { label: 'Shares', value: analytics.reduce((s: number, a: { shares: number }) => s + a.shares, 0), icon: Share2 },
              { label: 'Saves', value: analytics.reduce((s: number, a: { saves: number }) => s + a.saves, 0), icon: Bookmark },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="flex flex-col gap-1 p-3 rounded-xl bg-[#2E2E45]">
                <Icon className="w-4 h-4 text-[#A0A0BC]" />
                <span className="text-xl font-black text-white">{value.toLocaleString()}</span>
                <span className="text-xs text-[#A0A0BC]">{label}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Job description */}
      <Card className="p-4 mt-4">
        <h3 className="text-sm font-bold text-white mb-2">Job notes</h3>
        <p className="text-sm text-[#A0A0BC] leading-relaxed">{job.description}</p>
        <p className="text-xs text-[#5A5A7A] mt-3">
          Created {new Date(job.created_at).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
      </Card>
    </div>
  )
}
