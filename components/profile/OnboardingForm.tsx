'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'
import { Toggle } from '@/components/ui/Toggle'
import { useToast } from '@/components/ui/Toast'
import { TRADE_TYPES, TONES, TARGET_AUDIENCES, TradeType, ToneOfVoice, TargetAudience } from '@/types'
import { Check } from 'lucide-react'

interface OnboardingFormProps {
  userId: string
  initialData?: Partial<ProfileFormData>
  isEditing?: boolean
}

interface ProfileFormData {
  business_name: string
  owner_name: string
  trade_types: TradeType[]
  location: string
  tagline: string
  target_audience: TargetAudience
  tone: ToneOfVoice
  phone: string
  website: string
  include_phone: boolean
  include_website: boolean
  include_cta: boolean
  preferred_hashtags: string
}

export function OnboardingForm({ userId, initialData, isEditing }: OnboardingFormProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)

  const [form, setForm] = useState<ProfileFormData>({
    business_name: initialData?.business_name ?? '',
    owner_name: initialData?.owner_name ?? '',
    trade_types: initialData?.trade_types ?? [],
    location: initialData?.location ?? '',
    tagline: initialData?.tagline ?? '',
    target_audience: initialData?.target_audience ?? 'Homeowners',
    tone: initialData?.tone ?? 'Professional',
    phone: initialData?.phone ?? '',
    website: initialData?.website ?? '',
    include_phone: initialData?.include_phone ?? false,
    include_website: initialData?.include_website ?? false,
    include_cta: initialData?.include_cta ?? true,
    preferred_hashtags: initialData?.preferred_hashtags ?? '',
  })

  function toggleTrade(trade: TradeType) {
    setForm(f => ({
      ...f,
      trade_types: f.trade_types.includes(trade)
        ? f.trade_types.filter(t => t !== trade)
        : [...f.trade_types, trade],
    }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.business_name || !form.owner_name || form.trade_types.length === 0 || !form.location) {
      toast('error', 'Please fill in all required fields.')
      return
    }

    setLoading(true)
    const res = await fetch('/api/profile', {
      method: isEditing ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        preferred_hashtags: form.preferred_hashtags
          .split(',')
          .map(h => h.trim().replace(/^#/, ''))
          .filter(Boolean),
      }),
    })

    if (!res.ok) {
      const data = await res.json()
      toast('error', data.error ?? 'Something went wrong.')
      setLoading(false)
      return
    }

    toast('success', isEditing ? 'Profile updated.' : 'Business profile saved!')
    router.push('/')
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <Card className="p-5 flex flex-col gap-4">
        <h2 className="font-bold text-white text-base">Business details</h2>
        <Input
          label="Business name *"
          placeholder="Sparky's Electrical Services"
          value={form.business_name}
          onChange={e => setForm(f => ({ ...f, business_name: e.target.value }))}
          required
        />
        <Input
          label="Your first name *"
          placeholder="Luke"
          value={form.owner_name}
          onChange={e => setForm(f => ({ ...f, owner_name: e.target.value }))}
          required
        />
        <Input
          label="Location / Service area *"
          placeholder="Mandurah, WA"
          value={form.location}
          onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
          required
        />
        <Input
          label="Business tagline (optional)"
          placeholder="Mandurah's trusted sparky"
          value={form.tagline}
          onChange={e => setForm(f => ({ ...f, tagline: e.target.value }))}
        />
      </Card>

      <Card className="p-5 flex flex-col gap-3">
        <h2 className="font-bold text-white text-base">Trade type *</h2>
        <div className="flex flex-wrap gap-2">
          {TRADE_TYPES.map(trade => (
            <button
              key={trade}
              type="button"
              onClick={() => toggleTrade(trade)}
              className={`px-3 py-2 rounded-xl text-sm font-medium border transition-colors ${
                form.trade_types.includes(trade)
                  ? 'bg-[#FF6B2B]/20 border-[#FF6B2B] text-[#FF6B2B]'
                  : 'bg-[#252538] border-[#3A3A55] text-[#A0A0BC] hover:border-[#5A5A7A]'
              }`}
            >
              {form.trade_types.includes(trade) && <Check className="w-3 h-3 inline mr-1" />}
              {trade}
            </button>
          ))}
        </div>
      </Card>

      <Card className="p-5 flex flex-col gap-3">
        <h2 className="font-bold text-white text-base">Audience & tone</h2>
        <div>
          <label className="text-sm font-medium text-[#A0A0BC] mb-2 block">Target audience</label>
          <div className="flex gap-2">
            {TARGET_AUDIENCES.map(a => (
              <button
                key={a}
                type="button"
                onClick={() => setForm(f => ({ ...f, target_audience: a }))}
                className={`flex-1 py-2 rounded-xl text-sm font-medium border transition-colors ${
                  form.target_audience === a
                    ? 'bg-[#FF6B2B]/20 border-[#FF6B2B] text-[#FF6B2B]'
                    : 'bg-[#252538] border-[#3A3A55] text-[#A0A0BC]'
                }`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-sm font-medium text-[#A0A0BC] mb-2 block">Tone of voice</label>
          <div className="grid grid-cols-2 gap-2">
            {TONES.map(tone => (
              <button
                key={tone}
                type="button"
                onClick={() => setForm(f => ({ ...f, tone }))}
                className={`py-2 px-3 rounded-xl text-sm font-medium border text-left transition-colors ${
                  form.tone === tone
                    ? 'bg-[#FF6B2B]/20 border-[#FF6B2B] text-[#FF6B2B]'
                    : 'bg-[#252538] border-[#3A3A55] text-[#A0A0BC]'
                }`}
              >
                {tone}
              </button>
            ))}
          </div>
        </div>
      </Card>

      <Card className="p-5 flex flex-col gap-4">
        <h2 className="font-bold text-white text-base">Post settings</h2>
        <Toggle
          checked={form.include_phone}
          onChange={v => setForm(f => ({ ...f, include_phone: v }))}
          label="Include phone number in posts"
        />
        {form.include_phone && (
          <Input
            label="Phone number"
            type="tel"
            placeholder="0400 000 000"
            value={form.phone}
            onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
          />
        )}
        <Toggle
          checked={form.include_website}
          onChange={v => setForm(f => ({ ...f, include_website: v }))}
          label="Include website in posts"
        />
        {form.include_website && (
          <Input
            label="Website URL"
            type="url"
            placeholder="https://yoursite.com.au"
            value={form.website}
            onChange={e => setForm(f => ({ ...f, website: e.target.value }))}
          />
        )}
        <Toggle
          checked={form.include_cta}
          onChange={v => setForm(f => ({ ...f, include_cta: v }))}
          label="Include call to action"
          description='e.g. "Call us today for a free quote"'
        />
        <Input
          label="Preferred hashtags (optional)"
          placeholder="#electrician, #mandurah, #sparky"
          value={form.preferred_hashtags}
          onChange={e => setForm(f => ({ ...f, preferred_hashtags: e.target.value }))}
          hint="Comma separated — AI will also auto-generate hashtags"
        />
      </Card>

      <Button type="submit" loading={loading} fullWidth size="lg">
        {isEditing ? 'Save changes' : "Let's go →"}
      </Button>
    </form>
  )
}
