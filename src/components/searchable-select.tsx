"use client"

import { useState, useEffect, useRef } from "react"
import { ChevronDown, Search, Check } from "lucide-react"
import { cn } from "@/lib/utils"

export default function SearchableSelect({
  value,
  onSelect,
  options,
  placeholder,
  invalid,
  className,
}: {
  value: string
  onSelect: (value: string) => void
  options: { value: string; label: string }[]
  placeholder?: string
  invalid?: boolean
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", onClick)
    return () => document.removeEventListener("mousedown", onClick)
  }, [])

  useEffect(() => {
    if (!open) setQuery("")
  }, [open])

  const filtered = options.filter((o) =>
    o.label.toLowerCase().includes(query.trim().toLowerCase())
  )

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-xl border bg-white px-4 py-3 text-sm text-left focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden",
          invalid ? "border-red-400" : "border-neutral-300",
          value ? "text-neutral-900" : "text-neutral-400"
        )}
      >
        <span className="truncate">{value || placeholder || "Select..."}</span>
        <ChevronDown className={cn("h-4 w-4 flex-shrink-0 text-neutral-400 transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div className="absolute z-20 mt-1 w-full rounded-xl border border-neutral-200 bg-white shadow-lg dark:border-neutral-700 dark:bg-neutral-900">
          <div className="flex items-center gap-2 border-b border-neutral-100 px-3 dark:border-neutral-700">
            <Search className="h-4 w-4 flex-shrink-0 text-neutral-400" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search..."
              className="w-full bg-transparent py-2.5 text-sm text-neutral-900 focus:outline-hidden dark:text-neutral-100"
            />
          </div>
          <div className="max-h-56 overflow-y-auto p-1.5">
            {filtered.length === 0 && (
              <p className="px-3 py-3 text-xs text-neutral-400">No matches found</p>
            )}
            {filtered.map((o) => (
              <button
                key={o.value}
                type="button"
                onClick={() => {
                  onSelect(o.value)
                  setOpen(false)
                }}
                className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
              >
                <span className="truncate">{o.label}</span>
                {o.value === value && <Check className="h-4 w-4 flex-shrink-0 text-red-600" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
