"use client"

import { useState, useEffect } from "react"
import { X, Smartphone } from "lucide-react"

declare global {
  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent
  }
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

export default function PWAInstall() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    const onPrompt = (e: BeforeInstallPromptEvent) => {
      e.preventDefault()
      setDeferred(e)
    }
    const onInstalled = () => {
      setInstalled(true)
      setDeferred(null)
    }
    window.addEventListener("beforeinstallprompt", onPrompt)
    window.addEventListener("appinstalled", onInstalled)
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt)
      window.removeEventListener("appinstalled", onInstalled)
    }
  }, [])

  async function install() {
    if (!deferred) return
    await deferred.prompt()
    const { outcome } = await deferred.userChoice
    if (outcome === "accepted") setDeferred(null)
  }

  if (installed || dismissed || !deferred) return null

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 p-4 flex justify-center pointer-events-none">
      <div className="pointer-events-auto w-full max-w-sm rounded-2xl border border-outline-variant bg-surface shadow-[0_8px_30px_rgba(0,0,0,0.12)] p-5">
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-xl bg-primary-container flex items-center justify-center flex-shrink-0">
            <Smartphone className="w-6 h-6 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-momentum text-sm font-extrabold text-tertiary">Install DYFI Conference</p>
            <p className="text-[13px] text-on-surface-variant mt-0.5 leading-snug">
              Get the delegate portal app on your phone for faster access.
            </p>
          </div>
          <button
            onClick={() => setDismissed(true)}
            className="w-8 h-8 flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container transition-colors"
            aria-label="Dismiss install prompt"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <button
          onClick={install}
          className="mt-4 w-full rounded-xl bg-primary text-on-primary py-3 text-sm font-bold uppercase tracking-wider hover:bg-primary-dark transition-colors active:scale-[0.98]"
        >
          Install App
        </button>
        <button
          onClick={() => setDismissed(true)}
          className="mt-2 w-full rounded-xl py-2 text-xs font-semibold text-on-surface-variant hover:text-on-surface transition-colors"
        >
          Not now
        </button>
      </div>
    </div>
  )
}