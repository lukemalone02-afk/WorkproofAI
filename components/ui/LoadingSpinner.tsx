interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  message?: string
}

const sizes = { sm: 'w-4 h-4', md: 'w-8 h-8', lg: 'w-12 h-12' }

export function LoadingSpinner({ size = 'md', message }: LoadingSpinnerProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div className={`${sizes[size]} border-2 border-[#3A3A55] border-t-[#FF6B2B] rounded-full animate-spin`} />
      {message && <p className="text-sm text-[#A0A0BC]">{message}</p>}
    </div>
  )
}

export function PageLoader({ message }: { message?: string }) {
  return (
    <div className="min-h-dvh flex items-center justify-center bg-[#1C1C2E]">
      <LoadingSpinner size="lg" message={message} />
    </div>
  )
}
