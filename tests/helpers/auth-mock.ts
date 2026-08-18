import { vi } from "vitest"

export interface TestSession {
  user: {
    id: string
    name: string
    email: string
    role: string
  }
  expires: string
}

export function noSession(): { session: null } {
  return { session: null }
}

/**
 * Builds vi.mock for @/lib/auth/auth. Route handlers call auth() from this
 * module (usually via guards in @/lib/api-helpers). Swap session between tests.
 *
 * Must be called at the top level of a test file (vi.mock is hoisted).
 */
export function mockAuth() {
  const state = vi.hoisted(() => ({
    session: null as TestSession | null,
    auth: async (): Promise<TestSession | null> => {
      return state.session
    },
  }))

  vi.mock("@/lib/auth/auth", () => ({
    auth: state.auth,
  }))

  return {
    setSession: (s: TestSession | null) => {
      state.session = s
    },
    session: (role: string, id = "u_delegate", email = "delegate@test.org") => {
      setSessionFor(state, { role, id, email })
    },
  }
}

function setSessionFor(
  state: { session: TestSession | null },
  opts: { role: string; id: string; email: string }
) {
  state.session = {
    user: { id: opts.id, name: "Test User", email: opts.email, role: opts.role },
    expires: "2030-01-01T00:00:00.000Z",
  }
}