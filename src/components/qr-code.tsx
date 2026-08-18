"use client"

import { useEffect, useRef, useState } from "react"

export function QrCode({ value, size = 150, className }: { value: string; size?: number; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const QRCode = (await import("qrcode")).default
        if (cancelled || !canvasRef.current) return
        await QRCode.toCanvas(canvasRef.current, value, {
          width: size,
          margin: 1,
          errorCorrectionLevel: "M",
        })
      } catch {
        if (!cancelled) setError(true)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [value, size])

  if (error) {
    return (
      <div
        className={`inline-flex items-center justify-center rounded-lg border bg-neutral-50 text-neutral-400 ${className || ""}`}
        style={{ width: size, height: size }}
      >
        <span className="text-xs">QR error</span>
      </div>
    )
  }

  return <canvas ref={canvasRef} className={className} style={{ width: size, height: size }} />
}
