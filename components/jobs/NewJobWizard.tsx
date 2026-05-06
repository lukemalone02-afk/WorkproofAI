'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { BusinessProfile, Platform, PLAN_LIMITS, PLATFORMS } from '@/types'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { ArrowLeft, Camera, X, Calendar, Copy, CheckCircle, ChevronRight, Sparkles, Lock } from 'lucide-react'
import { PlatformIcon } from '@/components/ui/PlatformIcon'
import { compressImage } from '@/lib/imageCompression'

interface NewJobWizardProps {
  profile: BusinessProfile
  plan: string
  postsUsed: number
}

interface UploadedPhoto {
  file: File
  preview: string
  type: 'before' | 'after'
  orderIndex: number
  storageUrl?: string
}

type Step = 'start' | 'before-photos' | 'after-photos' | 'description' | 'generate' | 'approve' | 'publish' | 'success'

export function NewJobWizard({ profile, plan, postsUsed }: NewJobWizardProps) {
  const router = useRouter()
  const { toast } = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [step, setStep] = useState<Step>('start')
  const [jobType, setJobType] = useState<string>(profile.trade_types[0] ?? '')
  const [jobLocation, setJobLocation] = useState(profile.location)
  const [beforePhotos, setBeforePhotos] = useState<UploadedPhoto[]>([])
  const [afterPhotos, setAfterPhotos] = useState<UploadedPhoto[]>([])
  const [description, setDescription] = useState('')
  const [generatedPost, setGeneratedPost] = useState('')
  const [generatedHashtags, setGeneratedHashtags] = useState<string[]>([])
  const [selectedPlatforms, setSelectedPlatforms] = useState<Platform[]>(['facebook', 'instagram', 'googlebusiness'])
  const [scheduledFor, setScheduledFor] = useState('')
  const [showSchedule, setShowSchedule] = useState(false)
  const [generatingPost, setGeneratingPost] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [jobId, setJobId] = useState<string | null>(null)
  const [currentPhotoType, setCurrentPhotoType] = useState<'before' | 'after'>('before')

  const limits = PLAN_LIMITS[plan as keyof typeof PLAN_LIMITS]
  const canSchedule = limits.scheduling
  const postsLimit = limits.posts === Infinity ? null : limits.posts
  const atLimit = postsLimit !== null && postsUsed >= postsLimit

  async function handlePhotoSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    const currentPhotos = currentPhotoType === 'before' ? beforePhotos : afterPhotos
    const remaining = 6 - currentPhotos.length

    const toProcess = files.slice(0, remaining)
    const compressed = await Promise.all(toProcess.map(f => compressImage(f)))

    const newPhotos: UploadedPhoto[] = compressed.map((file, i) => ({
      file,
      preview: URL.createObjectURL(file),
      type: currentPhotoType,
      orderIndex: currentPhotos.length + i,
    }))

    if (currentPhotoType === 'before') setBeforePhotos(p => [...p, ...newPhotos])
    else setAfterPhotos(p => [...p, ...newPhotos])

    e.target.value = ''
  }

  function removePhoto(type: 'before' | 'after', index: number) {
    if (type === 'before') setBeforePhotos(p => p.filter((_, i) => i !== index).map((ph, i) => ({ ...ph, orderIndex: i })))
    else setAfterPhotos(p => p.filter((_, i) => i !== index).map((ph, i) => ({ ...ph, orderIndex: i })))
  }

  async function uploadPhotos(photos: UploadedPhoto[], jId: string): Promise<{ storage_url: string; type: string; order_index: number }[]> {
    const results = []
    for (const photo of photos) {
      const fd = new FormData()
      fd.append('file', photo.file)
      fd.append('type', photo.type)
      fd.append('order_index', String(photo.orderIndex))
      const res = await fetch(`/api/jobs/${jId}/photos`, { method: 'POST', body: fd })
      if (res.ok) {
        const data = await res.json()
        results.push(data)
      }
    }
    return results
  }

  async function handleGenerate() {
    if (!description.trim()) {
      toast('error', 'Add a job description first.')
      return
    }
    setGeneratingPost(true)
    setStep('generate')

    try {
      // Create job in DB first
      const jobRes = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_type: jobType, location: jobLocation, description, photos: [] }),
      })
      if (!jobRes.ok) throw new Error('Failed to create job')
      const job = await jobRes.json()
      setJobId(job.id)

      // Upload photos
      await uploadPhotos([...beforePhotos, ...afterPhotos], job.id)

      // Generate post
      const aiRes = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_type: jobType, location: jobLocation, description, profile, plan }),
      })

      if (!aiRes.ok) throw new Error('AI generation failed')
      const { post, hashtags } = await aiRes.json()

      setGeneratedPost(post)
      setGeneratedHashtags(hashtags)
      setStep('approve')
    } catch (err) {
      toast('error', 'Failed to generate post. Please try again.')
      setStep('description')
    } finally {
      setGeneratingPost(false)
    }
  }

  async function handlePublish() {
    if (!jobId) return
    if (atLimit) {
      toast('error', "You've hit your monthly limit. Upgrade to continue.")
      return
    }

    setPublishing(true)
    try {
      const photoUrls = [...beforePhotos, ...afterPhotos]
        .filter(p => p.storageUrl)
        .map(p => p.storageUrl!)

      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          job_id: jobId,
          post_body: generatedPost,
          hashtags: generatedHashtags,
          platforms: selectedPlatforms,
          scheduled_for: showSchedule && scheduledFor ? scheduledFor : null,
          photo_urls: photoUrls,
          profile_id: profile.bundle_social_profile_id,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        if (data.error === 'monthly_limit_reached') {
          toast('error', data.message)
        } else if (data.error === 'scheduling_not_available') {
          toast('error', data.message)
        } else {
          toast('error', 'Failed to publish. Please try again.')
        }
        return
      }

      setStep('success')
    } catch {
      toast('error', 'Something went wrong. Please try again.')
    } finally {
      setPublishing(false)
    }
  }

  function copyPost() {
    navigator.clipboard.writeText(`${generatedPost}\n\n${generatedHashtags.map(h => `#${h}`).join(' ')}`)
    toast('success', 'Post copied to clipboard!')
  }

  const PhotoGrid = ({ photos, type }: { photos: UploadedPhoto[], type: 'before' | 'after' }) => (
    <div className="grid grid-cols-3 gap-2">
      {photos.map((photo, i) => (
        <div key={i} className="relative aspect-square rounded-xl overflow-hidden bg-[#252538]">
          <img src={photo.preview} alt="" className="w-full h-full object-cover" />
          <button
            onClick={() => removePhoto(type, i)}
            className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 flex items-center justify-center"
          >
            <X className="w-3 h-3 text-white" />
          </button>
        </div>
      ))}
      {photos.length < 6 && (
        <button
          onClick={() => {
            setCurrentPhotoType(type)
            fileInputRef.current?.click()
          }}
          className="aspect-square rounded-xl border-2 border-dashed border-[#3A3A55] flex flex-col items-center justify-center gap-1 hover:border-[#FF6B2B] transition-colors"
        >
          <Camera className="w-6 h-6 text-[#5A5A7A]" />
          <span className="text-xs text-[#5A5A7A]">Add</span>
        </button>
      )}
    </div>
  )

  const platformLabels: Record<Platform, string> = {
    facebook: 'Facebook',
    instagram: 'Instagram',
    googlebusiness: 'Google Business',
  }

  return (
    <div className="max-w-lg mx-auto min-h-dvh flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 pt-6 pb-4 border-b border-[#3A3A55]">
        <button onClick={() => (step === 'start' ? router.back() : setStep(prev => {
          const steps: Step[] = ['start', 'before-photos', 'after-photos', 'description', 'generate', 'approve']
          const idx = steps.indexOf(prev)
          return idx > 0 ? steps[idx - 1] : 'start'
        }))} className="p-2 -ml-2 text-[#A0A0BC] hover:text-white transition-colors">
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h1 className="text-lg font-bold text-white">
          {step === 'start' && 'New Job'}
          {step === 'before-photos' && 'Before Photos'}
          {step === 'after-photos' && 'After Photos'}
          {step === 'description' && 'Job Description'}
          {step === 'generate' && 'Writing your post...'}
          {step === 'approve' && 'Review Post'}
          {step === 'publish' && 'Publish'}
          {step === 'success' && 'Posted! 🎉'}
        </h1>
        {/* Step indicator */}
        {!['generate', 'success'].includes(step) && (
          <div className="ml-auto flex gap-1">
            {(['start', 'before-photos', 'after-photos', 'description', 'approve'] as Step[]).map((s, i) => (
              <div key={s} className={`w-1.5 h-1.5 rounded-full ${step === s ? 'bg-[#FF6B2B]' : (['start', 'before-photos', 'after-photos', 'description', 'approve'] as Step[]).indexOf(step) > i ? 'bg-[#FF6B2B]/40' : 'bg-[#3A3A55]'}`} />
            ))}
          </div>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        capture="environment"
        className="hidden"
        onChange={handlePhotoSelect}
      />

      <div className="flex-1 overflow-y-auto px-4 py-5 flex flex-col gap-5">

        {/* Step: Start */}
        {step === 'start' && (
          <>
            {atLimit && (
              <div className="p-4 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-sm text-[#EF4444]">
                You&apos;ve hit your monthly limit. <a href="/settings?tab=billing" className="underline font-semibold">Upgrade your plan</a> to keep posting.
              </div>
            )}
            <div className="flex flex-col gap-3">
              <Input
                label="Job type"
                placeholder="e.g. Switchboard upgrade, Split system install"
                value={jobType}
                onChange={e => setJobType(e.target.value)}
              />
              <Input
                label="Location (suburb)"
                placeholder="Mandurah, WA"
                value={jobLocation}
                onChange={e => setJobLocation(e.target.value)}
              />
            </div>
            <Button fullWidth size="lg" onClick={() => setStep('before-photos')} disabled={!jobType || !jobLocation}>
              Next — Before Photos <ChevronRight className="w-5 h-5 ml-1" />
            </Button>
          </>
        )}

        {/* Step: Before Photos */}
        {step === 'before-photos' && (
          <>
            <p className="text-sm text-[#A0A0BC]">Add up to 6 before photos. These show the problem you solved.</p>
            <PhotoGrid photos={beforePhotos} type="before" />
            {beforePhotos.length === 0 && (
              <button
                onClick={() => { setCurrentPhotoType('before'); fileInputRef.current?.click() }}
                className="w-full py-10 rounded-2xl border-2 border-dashed border-[#3A3A55] flex flex-col items-center gap-2 hover:border-[#FF6B2B] transition-colors"
              >
                <Camera className="w-8 h-8 text-[#5A5A7A]" />
                <span className="text-sm text-[#A0A0BC]">Tap to add before photos</span>
                <span className="text-xs text-[#5A5A7A]">Up to 6 photos</span>
              </button>
            )}
            <Button fullWidth size="lg" onClick={() => setStep('after-photos')}>
              {beforePhotos.length === 0 ? 'Skip' : `Done — ${beforePhotos.length} photo${beforePhotos.length !== 1 ? 's' : ''} added`} <ChevronRight className="w-5 h-5 ml-1" />
            </Button>
          </>
        )}

        {/* Step: After Photos */}
        {step === 'after-photos' && (
          <>
            <p className="text-sm text-[#A0A0BC]">Add up to 6 after photos. Show the finished result!</p>
            <PhotoGrid photos={afterPhotos} type="after" />
            {afterPhotos.length === 0 && (
              <button
                onClick={() => { setCurrentPhotoType('after'); fileInputRef.current?.click() }}
                className="w-full py-10 rounded-2xl border-2 border-dashed border-[#3A3A55] flex flex-col items-center gap-2 hover:border-[#FF6B2B] transition-colors"
              >
                <Camera className="w-8 h-8 text-[#5A5A7A]" />
                <span className="text-sm text-[#A0A0BC]">Tap to add after photos</span>
              </button>
            )}
            <Button fullWidth size="lg" onClick={() => setStep('description')}>
              {afterPhotos.length === 0 ? 'Skip' : `Done — ${afterPhotos.length} photo${afterPhotos.length !== 1 ? 's' : ''} added`} <ChevronRight className="w-5 h-5 ml-1" />
            </Button>
          </>
        )}

        {/* Step: Description */}
        {step === 'description' && (
          <>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-[#A0A0BC]">Job description</label>
              <textarea
                className="w-full px-4 py-3 rounded-xl bg-[#252538] border border-[#3A3A55] text-white placeholder-[#5A5A7A] focus:outline-none focus:ring-2 focus:ring-[#FF6B2B]/40 focus:border-[#FF6B2B] transition-all resize-none"
                rows={6}
                maxLength={500}
                placeholder="Briefly describe the job — what did you do, what was the problem, what did you fix?"
                value={description}
                onChange={e => setDescription(e.target.value)}
              />
              <div className="text-right text-xs text-[#5A5A7A]">{description.length}/500</div>
            </div>
            <Button fullWidth size="lg" onClick={handleGenerate} disabled={!description.trim()}>
              <Sparkles className="w-5 h-5" />
              Generate Post
            </Button>
          </>
        )}

        {/* Step: Generating */}
        {step === 'generate' && (
          <div className="flex-1 flex flex-col items-center justify-center gap-6 py-16">
            <div className="w-16 h-16 border-3 border-[#3A3A55] border-t-[#FF6B2B] rounded-full animate-spin" />
            <div className="text-center">
              <p className="text-lg font-bold text-white">Putting it together...</p>
              <p className="text-sm text-[#A0A0BC] mt-1">WorkProof AI is writing your post</p>
            </div>
          </div>
        )}

        {/* Step: Approve */}
        {step === 'approve' && (
          <>
            {/* Photo preview carousel */}
            {(beforePhotos.length > 0 || afterPhotos.length > 0) && (
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                {[...beforePhotos, ...afterPhotos].map((p, i) => (
                  <div key={i} className="relative shrink-0">
                    <img src={p.preview} alt="" className="w-20 h-20 rounded-xl object-cover" />
                    <span className="absolute bottom-1 left-1 text-[9px] font-semibold bg-black/70 text-white px-1 py-0.5 rounded">
                      {p.type.toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Generated post */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-[#A0A0BC]">Generated post (tap to edit)</label>
              <textarea
                className="w-full px-4 py-3 rounded-xl bg-[#252538] border border-[#3A3A55] text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B2B]/40 focus:border-[#FF6B2B] transition-all resize-none"
                rows={8}
                value={generatedPost}
                onChange={e => setGeneratedPost(e.target.value)}
              />
            </div>

            {/* Hashtags */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-[#A0A0BC]">Hashtags</label>
              <div className="flex flex-wrap gap-1.5">
                {generatedHashtags.map((tag, i) => (
                  <span key={i} className="px-2.5 py-1 rounded-full bg-[#252538] text-[#A0A0BC] text-xs border border-[#3A3A55]">
                    #{tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Platforms */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-[#A0A0BC]">Publish to</label>
              <div className="flex flex-col gap-2">
                {PLATFORMS.map(p => (
                  <button
                    key={p}
                    onClick={() => setSelectedPlatforms(prev =>
                      prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p]
                    )}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-colors ${
                      selectedPlatforms.includes(p)
                        ? 'bg-[#FF6B2B]/10 border-[#FF6B2B] text-white'
                        : 'bg-[#252538] border-[#3A3A55] text-[#A0A0BC]'
                    }`}
                  >
                    <PlatformIcon platform={p} size="sm" />
                    <span className="text-sm font-medium">{platformLabels[p]}</span>
                    {selectedPlatforms.includes(p) && <CheckCircle className="w-4 h-4 text-[#FF6B2B] ml-auto" />}
                  </button>
                ))}
              </div>
            </div>

            {/* No social accounts connected */}
            {!profile.bundle_social_profile_id && (
              <div className="p-4 rounded-xl bg-[#F59E0B]/10 border border-[#F59E0B]/30">
                <p className="text-sm text-[#F59E0B] font-medium mb-2">No social accounts connected</p>
                <p className="text-xs text-[#A0A0BC] mb-3">Connect your accounts to publish directly, or copy your post to share manually.</p>
                <div className="flex gap-2">
                  <button onClick={copyPost} className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#252538] text-sm text-white border border-[#3A3A55] hover:border-[#5A5A7A]">
                    <Copy className="w-4 h-4" /> Copy post
                  </button>
                  <a href="/settings?tab=socials" className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#FF6B2B] text-sm text-white">
                    Connect accounts
                  </a>
                </div>
              </div>
            )}

            {/* Scheduling */}
            <div className="flex flex-col gap-3">
              {canSchedule ? (
                <>
                  <button
                    onClick={() => setShowSchedule(s => !s)}
                    className="flex items-center gap-2 text-sm text-[#A0A0BC] hover:text-white"
                  >
                    <Calendar className="w-4 h-4" />
                    {showSchedule ? 'Post now instead' : 'Schedule for later'}
                  </button>
                  {showSchedule && (
                    <input
                      type="datetime-local"
                      value={scheduledFor}
                      onChange={e => setScheduledFor(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-[#252538] border border-[#3A3A55] text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B2B]/40"
                    />
                  )}
                </>
              ) : (
                <div className="flex items-center gap-2 text-sm text-[#5A5A7A]">
                  <Lock className="w-4 h-4" />
                  Scheduling available on Pro and Agency plans.{' '}
                  <a href="/settings?tab=billing" className="text-[#FF6B2B]">Upgrade</a>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <Button fullWidth size="lg" loading={publishing} onClick={handlePublish} disabled={selectedPlatforms.length === 0 || atLimit}>
                {showSchedule && scheduledFor ? `Schedule for ${new Date(scheduledFor).toLocaleString('en-AU', { dateStyle: 'medium', timeStyle: 'short' })}` : 'Post Now'}
              </Button>
              <Button fullWidth variant="ghost" onClick={copyPost}>
                <Copy className="w-4 h-4" /> Copy post text
              </Button>
            </div>
          </>
        )}

        {/* Step: Success */}
        {step === 'success' && (
          <div className="flex-1 flex flex-col items-center justify-center gap-6 py-10 text-center">
            <div className="w-20 h-20 rounded-full bg-[#22C55E]/20 flex items-center justify-center">
              <CheckCircle className="w-10 h-10 text-[#22C55E]" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-white">Your job is live!</h2>
              <p className="text-sm text-[#A0A0BC] mt-2">
                {showSchedule && scheduledFor
                  ? `Scheduled for ${new Date(scheduledFor).toLocaleString('en-AU', { dateStyle: 'medium', timeStyle: 'short' })}`
                  : 'Posted to your connected social accounts.'}
              </p>
            </div>
            <div className="flex flex-col gap-3 w-full">
              <Button fullWidth size="lg" onClick={() => { router.push('/'); router.refresh() }}>
                Back to Dashboard
              </Button>
              <Button fullWidth variant="ghost" onClick={() => {
                setStep('start')
                setBeforePhotos([])
                setAfterPhotos([])
                setDescription('')
                setGeneratedPost('')
                setGeneratedHashtags([])
                setJobId(null)
              }}>
                Post Another Job
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
