"use client"

export default function OfflinePage() {
  return (
    <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-6">
      <div className="text-center max-w-sm">
        <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-4">
          <span className="text-2xl">📡</span>
        </div>
        <h1 className="text-xl font-bold text-neutral-900 mb-2">Sabha Box Mode</h1>
        <p className="text-sm text-neutral-500 mb-4">
          You are connected to the local conference network. Some features may be limited while offline.
        </p>
        <div className="rounded-lg bg-green-50 border border-green-200 p-3 text-sm text-green-700">
          ✅ Local connection active — conference data available
        </div>
        <button onClick={() => window.location.reload()} className="mt-4 text-sm text-blue-600 underline">
          Retry connection
        </button>
      </div>
    </div>
  )
}
