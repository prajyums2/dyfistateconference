"use client"

import { useEffect, useRef } from "react"

// Subscribe to the conference SSE stream and call `onEvent` whenever any
// broadcast arrives (agenda_update / motions_update / notices_update / ...).
// Used so delegate-facing pages refresh their data automatically instead of
// requiring a manual page reload.
export function useConferenceSSE(conferenceId: string | null | undefined, onEvent: () => void) {
  const cbRef = useRef(onEvent)
  cbRef.current = onEvent

  useEffect(() => {
    if (!conferenceId) return
    const id = conferenceId
    let es: EventSource | null = null
    let retryTimer: ReturnType<typeof setTimeout> | null = null
    let stopped = false

    function connect() {
      if (stopped) return
      es = new EventSource(`/api/sse?conferenceId=${encodeURIComponent(id)}`)
      const anyEvent = () => cbRef.current()

      es.onopen = anyEvent
      es.onerror = () => {
        es?.close()
        es = null
        if (!stopped) retryTimer = setTimeout(connect, 5000)
      }
      es.onmessage = anyEvent
      es.addEventListener("agenda_update", anyEvent)
      es.addEventListener("motions_update", anyEvent)
      es.addEventListener("notices_update", anyEvent)
      es.addEventListener("stage_change", anyEvent)
      es.addEventListener("registration_requests", anyEvent)
      es.addEventListener("floor_request_update", anyEvent)
    }

    connect()

    return () => {
      stopped = true
      if (retryTimer) clearTimeout(retryTimer)
      es?.close()
    }
  }, [conferenceId])
}
