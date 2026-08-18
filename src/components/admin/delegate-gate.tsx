"use client"

import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"

// Delegates may only enter the conference shell for conferences they belong to.
// Anywhere else under /admin they are sent back to their own delegate dashboard.
export default function DelegateGate() {
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    if (!pathname.startsWith("/admin/conferences/")) {
      router.replace("/dashboard")
    }
  }, [pathname, router])

  return null
}
