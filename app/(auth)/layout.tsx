export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-dvh flex flex-col items-center justify-center px-4 py-8 bg-[#1C1C2E]">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-black tracking-tight text-white">
            Work<span className="text-[#FF6B2B]">Proof</span>
            <span className="text-[#FF6B2B]"> AI</span>
          </h1>
          <p className="mt-1 text-sm text-[#A0A0BC]">Post jobs. Build trust. Win more work.</p>
        </div>
        {children}
      </div>
    </main>
  )
}
