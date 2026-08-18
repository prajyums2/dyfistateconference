import { useEffect, useRef, useCallback } from "react"

export function useSSE(
  conferenceId: string | undefined,
  handlers: Record<string, (data: any) => void>
) {
  const eventSourceRef = useRef<EventSource | null>(null)
  const handlersRef = useRef(handlers)

  useEffect(() => {
    handlersRef.current = handlers
  }, [handlers])

  const cleanup = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close()
      eventSourceRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!conferenceId) return cleanup

    const es = new EventSource(`/api/sse?conferenceId=${conferenceId}`)
    eventSourceRef.current = es

    for (const [event, handler] of Object.entries(handlersRef.current)) {
      es.addEventListener(event, (e: MessageEvent) => {
        try {
          handler(JSON.parse(e.data))
        } catch { /* ignore parse errors */ }
      })
    }

    es.onerror = () => {}

    return cleanup
  }, [conferenceId, cleanup])
}
