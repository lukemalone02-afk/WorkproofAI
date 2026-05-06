import { HTMLAttributes } from 'react'

type BadgeVariant = 'default' | 'success' | 'warning' | 'error' | 'accent'

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
}

const variants: Record<BadgeVariant, string> = {
  default: 'bg-[#3A3A55] text-[#A0A0BC]',
  success: 'bg-[#22C55E]/20 text-[#22C55E]',
  warning: 'bg-[#F59E0B]/20 text-[#F59E0B]',
  error: 'bg-[#EF4444]/20 text-[#EF4444]',
  accent: 'bg-[#FF6B2B]/20 text-[#FF6B2B]',
}

export function Badge({ variant = 'default', className = '', children, ...props }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  )
}
