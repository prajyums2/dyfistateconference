import { subscribe } from "@/lib/sse"

// SSE endpoint: public stream scoped to a conferenceId. Event consumers
// (e.g. the registration committee dashboard) attach an EventSource and
// reload their data on matching events.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const conferenceId = searchParams.get("conferenceId")
  if (!conferenceId) return new Response("conferenceId required", { status: 400 })

  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder()

      const send = (event: string, data: unknown) => {
        try {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`))
        } catch {
          /* client gone */
        }
      }
      // Inform subscribers of the machine-readable shape (even an empty
      // initial event helps EventSource clients detect the stream is open).
      controller.enqueue(encoder.encode(": connected\n\n"))

      const unsubscribe = subscribe(conferenceId, send)

      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": heartbeat\n\n"))
        } catch {
          clearInterval(heartbeat)
          unsubscribe()
        }
      }, 30000)

      req.signal.addEventListener("abort", () => {
        unsubscribe()
        clearInterval(heartbeat)
      })
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  })
}