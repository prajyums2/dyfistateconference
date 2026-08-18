"use client"

export default function DelegateError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-6">
      <div className="text-center max-w-sm">
        <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
          <span className="text-2xl">!</span>
        </div>
        <h1 className="text-lg font-bold text-neutral-900 mb-1">Something went wrong</h1>
        <p className="text-sm text-neutral-500 mb-4">{error.message || "An unexpected error occurred."}</p>
        <button onClick={reset} className="rounded-xl bg-red-600 text-white px-6 py-2.5 text-sm font-semibold hover:bg-red-700 transition-all">
          Try Again
        </button>
      </div>
    </div>
  )
}
