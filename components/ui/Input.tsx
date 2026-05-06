'use client'

import { InputHTMLAttributes, forwardRef } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, className = '', id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-')

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="text-sm font-medium text-[#A0A0BC]">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={`w-full px-4 py-3 rounded-xl bg-[#252538] border text-white placeholder-[#5A5A7A] focus:outline-none focus:ring-2 transition-all ${
            error
              ? 'border-[#EF4444] focus:ring-[#EF4444]/40'
              : 'border-[#3A3A55] focus:ring-[#FF6B2B]/40 focus:border-[#FF6B2B]'
          } ${className}`}
          {...props}
        />
        {error && <p className="text-xs text-[#EF4444]">{error}</p>}
        {hint && !error && <p className="text-xs text-[#5A5A7A]">{hint}</p>}
      </div>
    )
  }
)

Input.displayName = 'Input'
