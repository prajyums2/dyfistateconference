// In-process SSE event bus (local dev). Storage is global-this-backed so the
// broadcast store is shared across Next.js route bundles.
type SSEHandler = (event: string, data: unknown) => void

const g = globalThis as unknown as { __dyfiSseClients?: Map<string, Set<SSEHandler>> }
function clients(): Map<string, Set<SSEHandler>> {
  if (!g.__dyfiSseClients) g.__dyfiSseClients = new Map()
  return g.__dyfiSseClients
}

export function subscribe(conferenceId: string, handler: SSEHandler): () => void {
  const map = clients()
  if (!map.has(conferenceId)) map.set(conferenceId, new Set())
  map.get(conferenceId)!.add(handler)
  return () => {
    map.get(conferenceId)?.delete(handler)
  }
}

export function broadcast(conferenceId: string, event: string, data: unknown) {
  const subs = clients().get(conferenceId)
  if (subs) {
    for (const cb of subs) cb(event, data)
  }
}