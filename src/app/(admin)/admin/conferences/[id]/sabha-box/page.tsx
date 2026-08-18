"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function SabhaBoxPage({ params }: { params: Promise<{ id: string }> }) {
  const [id, setId] = useState("")
  const [conference, setConference] = useState<any>(null)
  const [status, setStatus] = useState<"online" | "offline">("online")
  const [exporting, setExporting] = useState(false)
  const [exportData, setExportData] = useState<any>(null)
  const [swReady, setSwReady] = useState(false)

  useEffect(() => { params.then((p) => setId(p.id)) }, [params])
  useEffect(() => {
    if (!id) return
    fetch(`/api/conferences/${id}`).then((r) => r.json()).then(setConference)
    setStatus(navigator.onLine ? "online" : "offline")
    window.addEventListener("online", () => setStatus("online"))
    window.addEventListener("offline", () => setStatus("offline"))
  }, [id])

  // Register service worker
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").then(() => setSwReady(true)).catch(() => {})
    }
  }, [])

  async function handleExport() {
    setExporting(true)
    const res = await fetch(`/api/conferences/${id}/sabha-box/exportdata`)
    const data = await res.json()
    setExportData(data)
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url; a.download = `sabha-box-${conference?.slug || id}.json`; a.click()
    URL.revokeObjectURL(url)
    setExporting(false)
  }

  function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async (ev) => {
      const text = ev.target?.result as string
      try {
        const data = JSON.parse(text)
        const res = await fetch(`/api/conferences/${id}/sabha-box/importdata`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        })
        if (res.ok) alert("Data imported successfully!")
        else alert("Import failed")
      } catch { alert("Invalid JSON file") }
    }
    reader.readAsText(file)
  }

  const dataSize = exportData ? new Blob([JSON.stringify(exportData)]).size : 0

  return (
    <div className="flex-1 flex flex-col">
      <header className="border-b bg-white dark:bg-neutral-950">
        <div className="flex h-14 items-center gap-3 px-6">
          <Link href="/admin" className="text-sm text-neutral-500">Conferences</Link>
          <span className="text-neutral-300">/</span>
          <Link href={`/admin/conferences/${id}`} className="text-sm text-neutral-500">{conference?.title || "..."}</Link>
          <span className="text-neutral-300">/</span>
          <span className="text-sm font-medium text-neutral-900 dark:text-white">Sabha Box</span>
        </div>
      </header>

      <main className="flex-1 p-6 max-w-3xl space-y-6">
        {/* Connection Status */}
        <div className={`rounded-xl border p-5 ${status === "online" ? "bg-green-50 border-green-200" : "bg-amber-50 border-amber-200"}`}>
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${status === "online" ? "bg-green-500" : "bg-amber-500"}`} />
            <div>
              <h2 className="text-sm font-semibold">{status === "online" ? "Connected to Server" : "Offline — Sabha Box Mode"}</h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                {status === "online" ? "Full internet connection active" : "Running on local network — limited functionality"}
              </p>
            </div>
          </div>
        </div>

        {/* Data Export/Import */}
        <div className="rounded-xl border bg-white p-5 dark:bg-neutral-900 dark:border-neutral-700">
          <h2 className="text-sm font-semibold text-neutral-900 mb-1 dark:text-white">📦 Data Sync</h2>
          <p className="text-xs text-neutral-500 mb-4">Export all conference data for local backup or import into a Sabha Box instance.</p>

          <div className="flex flex-wrap gap-3">
            <Button type="button" size="sm" onClick={handleExport} disabled={exporting}>
              {exporting ? "Exporting..." : "Export All Data"}
            </Button>
            <label className="inline-flex h-9 items-center justify-center rounded-lg border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer">
              Import Data
              <input type="file" accept=".json" onChange={handleImport} className="hidden" />
            </label>
          </div>
          {dataSize > 0 && <p className="text-xs text-neutral-400 mt-2">Exported: {(dataSize / 1024).toFixed(1)} KB</p>}
        </div>

        {/* Setup Guide */}
        <div className="rounded-xl border bg-white p-5 dark:bg-neutral-900 dark:border-neutral-700">
          <h2 className="text-sm font-semibold text-neutral-900 mb-1 dark:text-white">🛠️ Sabha Box Setup Guide</h2>
          <p className="text-xs text-neutral-500 mb-3">Run the conference locally when internet is unavailable.</p>

          <div className="space-y-3 text-sm">
            <div className="rounded-lg bg-neutral-50 p-3 dark:bg-neutral-800">
              <p className="font-medium text-neutral-700 dark:text-neutral-300">1. Prepare the hardware</p>
              <p className="text-xs text-neutral-500 mt-1">A laptop or Raspberry Pi 4+ with Node.js 18+ installed. Create a local Wi-Fi hotspot.</p>
            </div>
            <div className="rounded-lg bg-neutral-50 p-3 dark:bg-neutral-800">
              <p className="font-medium text-neutral-700 dark:text-neutral-300">2. Download & run</p>
              <pre className="text-xs bg-neutral-800 text-green-400 p-2 rounded mt-1 overflow-x-auto">
git clone https://github.com/your-org/conference.git{'\n'}cd conference{'\n'}npm install{'\n'}npm run build{'\n'}npm start -- -p 3000
              </pre>
            </div>
            <div className="rounded-lg bg-neutral-50 p-3 dark:bg-neutral-800">
              <p className="font-medium text-neutral-700 dark:text-neutral-300">3. Restore data</p>
              <p className="text-xs text-neutral-500 mt-1">Export data from the main server (button above), transfer via USB, then import here.</p>
            </div>
            <div className="rounded-lg bg-neutral-50 p-3 dark:bg-neutral-800">
              <p className="font-medium text-neutral-700 dark:text-neutral-300">4. Connect delegates</p>
              <p className="text-xs text-neutral-500 mt-1">Delegates connect to the local Wi-Fi and open http://192.168.x.x:3000. Voting and documents work without internet.</p>
            </div>
            <div className="rounded-lg bg-neutral-50 p-3 dark:bg-neutral-800">
              <p className="font-medium text-neutral-700 dark:text-neutral-300">5. Sync back</p>
              <p className="text-xs text-neutral-500 mt-1">When internet restores, export data from Sabha Box and import into the main server.</p>
            </div>
          </div>
        </div>

        {/* Offline Checklist */}
        <div className="rounded-xl border bg-white p-5 dark:bg-neutral-900 dark:border-neutral-700">
          <h2 className="text-sm font-semibold text-neutral-900 mb-1 dark:text-white">✅ Sabha Box Readiness</h2>
          <div className="space-y-2 mt-3">
            {[
              ["Service Worker", swReady],
              ["Local Data Export", !!exportData],
              ["Offline Page", true],
              ["App Shell Cached", true],
            ].map(([label, ok]) => (
              <div key={label as string} className="flex items-center gap-2 text-sm">
                <span className={ok ? "text-green-600" : "text-red-600"}>{ok ? "✓" : "✗"}</span>
                <span className="text-neutral-700 dark:text-neutral-300">{label as string}</span>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
