"use client"

import { useState, useEffect } from "react"
import { X, Share, MoreHorizontal, Download } from "lucide-react"

declare global {
  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent
  }
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

function isIOS() {
  if (typeof navigator === "undefined") return false
  return /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as any).standalone === true
  )
}

export default function PWAInstall() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const [showIOSHelp, setShowIOSHelp] = useState(false)
  const [ios, setIos] = useState(false)
  const [standalone, setStandalone] = useState(false)

  useEffect(() => {
    const iosDevice = isIOS()
    setIos(iosDevice)
    setStandalone(isStandalone())

    const onPrompt = (e: BeforeInstallPromptEvent) => {
      e.preventDefault()
      setDeferred(e)
    }
    const onInstalled = () => {
      setInstalled(true)
      setDeferred(null)
    }
    const onVisibility = () => {
      if (document.visibilityState === "visible") setStandalone(isStandalone())
    }
    window.addEventListener("beforeinstallprompt", onPrompt)
    window.addEventListener("appinstalled", onInstalled)
    document.addEventListener("visibilitychange", onVisibility)

    // iOS Safari never fires beforeinstallprompt — show the manual steps popup
    // after a short delay (and only if not already dismissed).
    if (iosDevice && !isStandalone()) {
      const t = setTimeout(() => setShowIOSHelp(true), 1200)
      return () => {
        window.removeEventListener("beforeinstallprompt", onPrompt)
        window.removeEventListener("appinstalled", onInstalled)
        document.removeEventListener("visibilitychange", onVisibility)
        clearTimeout(t)
      }
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt)
      window.removeEventListener("appinstalled", onInstalled)
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [])

  async function install() {
    if (!deferred) return
    await deferred.prompt()
    const { outcome } = await deferred.userChoice
    if (outcome === "accepted") setDeferred(null)
  }

  // iOS has no beforeinstallprompt — show manual "Add to Home Screen" steps.
  if (installed || standalone || dismissed) return null

  const visible = !!deferred || (ios && showIOSHelp)

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-tertiary/40 backdrop-blur-[2px]">
      <div className="w-full max-w-sm rounded-2xl border border-outline-variant bg-surface shadow-[0_8px_30px_rgba(0,0,0,0.15)] overflow-hidden">
        <div className="bg-primary px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/images/conference-logo.png"
              alt="DYFI"
              className="w-11 h-11 rounded-xl object-cover ring-2 ring-white/40 shadow-sm"
            />
            <div>
              <p className="font-momentum text-sm font-extrabold text-on-primary leading-tight">DYFI</p>
              <p className="text-[10px] uppercase tracking-widest text-on-primary/80">Conference App</p>
            </div>
          </div>
          <button
            onClick={() => setDismissed(true)}
            className="w-8 h-8 flex items-center justify-center rounded-full text-on-primary hover:bg-white/10 transition-colors"
            aria-label="Dismiss install prompt"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5">
          <p className="text-sm font-semibold text-tertiary">
            {ios ? "Add DYFI to your Home Screen" : "Install the DYFI app"}
          </p>
          <p className="text-[13px] text-on-surface-variant mt-1 leading-snug">
            Get the delegate portal on your phone for faster access — agenda, credentials, ID card and more, even offline.
          </p>

          {ios ? (
            <div className="mt-4 space-y-3">
              <StepIcon icon={Share} step="1" text="Tap the Share button in Safari" />
              <StepIcon icon={MoreHorizontal} step="2" text="Choose “Add to Home Screen”" />
              <StepIcon icon={Download} step="3" text="Tap Add to finish installing DYFI" />
              <button
                onClick={() => setDismissed(true)}
                className="mt-3 w-full rounded-xl bg-primary text-on-primary py-3 text-sm font-bold uppercase tracking-wider hover:bg-primary-dark transition-colors active:scale-[0.98]"
              >
                Got it
              </button>
            </div>
          ) : (
            <>
              <button
                onClick={install}
                disabled={!deferred}
                className="mt-4 w-full rounded-xl bg-primary text-on-primary py-3 text-sm font-bold uppercase tracking-wider hover:bg-primary-dark transition-colors active:scale-[0.98] disabled:opacity-50"
              >
                {deferred ? "Install App" : "Install not available on this browser"}
              </button>
              <button
                onClick={() => setDismissed(true)}
                className="mt-2 w-full rounded-xl py-2 text-xs font-semibold text-on-surface-variant hover:text-on-surface transition-colors"
              >
                Not now
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function StepIcon({
  icon: Icon,
  step,
  text,
}: {
  icon: React.ComponentType<{ className?: string }>
  step: string
  text: string
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="relative flex items-center justify-center w-9 h-9 rounded-full bg-primary-container text-primary flex-shrink-0">
        <Icon className="w-4 h-4" />
        <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-tertiary text-on-primary text-[9px] font-bold flex items-center justify-center">
          {step}
        </span>
      </span>
      <span className="text-sm text-on-surface-variant">{text}</span>
    </div>
  )
}