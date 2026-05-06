import { HTMLAttributes } from 'react'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  raised?: boolean
}

export function Card({ raised, className = '', children, ...props }: CardProps) {
  return (
    <div
      className={`rounded-2xl border border-[#3A3A55] ${raised ? 'bg-[#2E2E45]' : 'bg-[#252538]'} ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}
