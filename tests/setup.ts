// Reset the in-memory SSE bus between tests so broadcasts from one test don't
// leak into the next. Runs fresh per test file (vitest isolate).
import { beforeEach } from "vitest"

const g = globalThis as unknown as { __dyfiSseClients?: Map<string, unknown> }

beforeEach(() => {
  if (g.__dyfiSseClients) g.__dyfiSseClients.clear()
})