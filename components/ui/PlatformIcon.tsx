interface PlatformIconProps {
  platform: string
  size?: 'sm' | 'md'
}

const config: Record<string, { label: string; bg: string; color: string }> = {
  facebook: { label: 'f', bg: '#1877F2', color: '#fff' },
  instagram: { label: '▲', bg: 'linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888)', color: '#fff' },
  googlebusiness: { label: 'G', bg: '#fff', color: '#4285F4' },
}

export function PlatformIcon({ platform, size = 'md' }: PlatformIconProps) {
  const c = config[platform] ?? { label: '?', bg: '#3A3A55', color: '#fff' }
  const dim = size === 'sm' ? 'w-4 h-4 text-[8px]' : 'w-6 h-6 text-xs'
  return (
    <span
      className={`${dim} rounded-full flex items-center justify-center font-black shrink-0`}
      style={{ background: c.bg, color: c.color, border: platform === 'googlebusiness' ? '1px solid #3A3A55' : 'none' }}
    >
      {c.label}
    </span>
  )
}

export function PlatformLabel({ platform }: { platform: string }) {
  const labels: Record<string, string> = {
    facebook: 'Facebook',
    instagram: 'Instagram',
    googlebusiness: 'Google Business',
  }
  return <>{labels[platform] ?? platform}</>
}
