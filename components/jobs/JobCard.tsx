'use client'

import Link from 'next/link'
import { Job, PostStatus } from '@/types'
import { Badge } from '@/components/ui/Badge'
import { PlatformIcon } from '@/components/ui/PlatformIcon'
import { ThumbsUp, MessageCircle, Share2 } from 'lucide-react'

const statusVariant: Record<PostStatus, 'success' | 'warning' | 'default' | 'error'> = {
  published: 'success',
  scheduled: 'warning',
  draft: 'default',
  failed: 'error',
}

export function JobCard({ job }: { job: Job }) {
  const post = job.posts?.[0]
  const status = post?.status ?? 'draft'
  const beforePhotos = job.job_photos?.filter(p => p.type === 'before').sort((a, b) => a.order_index - b.order_index) ?? []
  const afterPhotos = job.job_photos?.filter(p => p.type === 'after').sort((a, b) => a.order_index - b.order_index) ?? []
  const postedDate = post?.published_at ?? post?.scheduled_for ?? job.created_at

  return (
    <Link href={`/jobs/${job.id}`}>
      <div className="bg-[#252538] rounded-2xl border border-[#3A3A55] overflow-hidden hover:border-[#FF6B2B]/40 transition-colors">
        {/* Photos */}
        <div className="flex h-32">
          <div className="flex-1 relative bg-[#1C1C2E]">
            {beforePhotos[0] ? (
              <img src={beforePhotos[0].storage_url} alt="Before" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[#5A5A7A] text-xs">Before</div>
            )}
            <span className="absolute bottom-1.5 left-1.5 text-[10px] font-semibold bg-black/60 text-white px-1.5 py-0.5 rounded-md">BEFORE</span>
          </div>
          <div className="w-px bg-[#1C1C2E]" />
          <div className="flex-1 relative bg-[#1C1C2E]">
            {afterPhotos[0] ? (
              <img src={afterPhotos[0].storage_url} alt="After" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[#5A5A7A] text-xs">After</div>
            )}
            <span className="absolute bottom-1.5 left-1.5 text-[10px] font-semibold bg-black/60 text-white px-1.5 py-0.5 rounded-md">AFTER</span>
          </div>
        </div>

        {/* Info */}
        <div className="p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-white">{job.job_type}</p>
              <p className="text-xs text-[#A0A0BC]">{job.location} · {new Date(postedDate).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' })}</p>
            </div>
            <Badge variant={statusVariant[status as PostStatus]}>
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </Badge>
          </div>

          {/* Platform icons + basic analytics */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              {post?.platforms?.map(p => <PlatformIcon key={p} platform={p} size="sm" />)}
            </div>
            {post?.post_analytics && post.post_analytics.length > 0 && (
              <div className="flex items-center gap-3 text-xs text-[#A0A0BC]">
                <span className="flex items-center gap-1"><ThumbsUp className="w-3 h-3" />{post.post_analytics.reduce((s, a) => s + a.likes, 0)}</span>
                <span className="flex items-center gap-1"><MessageCircle className="w-3 h-3" />{post.post_analytics.reduce((s, a) => s + a.comments, 0)}</span>
                <span className="flex items-center gap-1"><Share2 className="w-3 h-3" />{post.post_analytics.reduce((s, a) => s + a.impressions, 0)} reach</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </Link>
  )
}
