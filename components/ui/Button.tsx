'use client'

import { ButtonHTMLAttributes, forwardRef } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  fullWidth?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', loading, fullWidth, className = '', children, disabled, ...props }, ref) => {
    const base = 'inline-flex items-center justify-center font-semibold rounded-xl transition-all duration-150 select-none focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#1C1C2E]'

    const variants = {
      primary: 'bg-[#FF6B2B] text-white hover:bg-[#FF8550] active:scale-95 focus:ring-[#FF6B2B] disabled:opacity-50 disabled:cursor-not-allowed',
      secondary: 'bg-[#252538] text-white border border-[#3A3A55] hover:bg-[#2E2E45] active:scale-95 focus:ring-[#3A3A55] disabled:opacity-50 disabled:cursor-not-allowed',
      ghost: 'text-[#A0A0BC] hover:text-white hover:bg-[#252538] active:scale-95 focus:ring-[#3A3A55] disabled:opacity-50 disabled:cursor-not-allowed',
      danger: 'bg-[#EF4444] text-white hover:bg-red-600 active:scale-95 focus:ring-[#EF4444] disabled:opacity-50 disabled:cursor-not-allowed',
    }

    const sizes = {
      sm: 'px-3 py-1.5 text-sm gap-1.5',
      md: 'px-5 py-3 text-base gap-2',
      lg: 'px-6 py-4 text-lg gap-2',
    }

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={`${base} ${variants[variant]} ${sizes[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
        {...props}
      >
        {loading && (
          <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
        )}
        {children}
      </button>
    )
  }
)

Button.displayName = 'Button'
