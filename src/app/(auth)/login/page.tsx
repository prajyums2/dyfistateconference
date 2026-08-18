"use client"

import { useState, Suspense } from "react"
import { signIn } from "next-auth/react"
import { useRouter, useSearchParams } from "next/navigation"
import { Eye, EyeOff, ArrowRight, CheckCircle2 } from "lucide-react"

const LOGO = "/739855454_1494762846024297_5690446040291900008_n.jpeg"

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const registered = searchParams.get("registered") === "true"
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setLoading(true)

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    })

    setLoading(false)

    if (result?.error) {
      setError("Invalid email or password")
      return
    }

    const session = await fetch("/api/auth/session").then((r) => r.json())
    const role = session?.user?.role
    const committeeType = session?.user?.committeeType
    const committeeConference = session?.user?.committeeConference
    if (committeeType && committeeConference) {
      router.push(`/admin/conferences/${committeeConference}/committee/${committeeType}`)
    } else {
      router.push(role === "admin" || role === "super_admin" ? "/admin" : "/dashboard")
    }
    router.refresh()
  }

  const inputClass =
    "block w-full rounded-xl border border-outline-variant bg-surface-container-low px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:bg-surface focus:ring-2 focus:ring-primary/20 focus:outline-hidden transition-all"

  return (
    <div className="min-h-screen bg-surface-dim flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <img src={LOGO} alt="DYFI" className="mx-auto h-12 w-auto object-contain mb-5" />
          <p className="font-momentum text-xs font-extrabold uppercase tracking-widest text-primary mb-2">
            Welcome Back
          </p>
          <h1 className="font-momentum text-2xl font-extrabold text-tertiary">Sign in to your DYFI account</h1>
          <p className="mt-2 text-sm text-on-surface-variant">Access your delegate dashboard</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {registered && (
            <div className="rounded-xl bg-[#f0fdf4] border border-[#bbf7d0] p-3 text-sm text-[#166534] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              Account created successfully! Sign in to continue.
            </div>
          )}
          {error && (
            <div className="rounded-xl bg-error-container border border-error/20 p-3 text-sm text-on-error-container">
              {error}
            </div>
          )}
          <div>
            <label htmlFor="email" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
              placeholder="you@example.com"
              required
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${inputClass} px-4 pr-11`}
                placeholder="Enter your password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-on-surface-variant hover:text-primary transition-colors"
                aria-label={showPassword ? "Hide password" : "Show password"}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary-dark text-on-primary py-3.5 px-4 text-sm font-bold uppercase tracking-wider transition-all disabled:opacity-60 active:scale-[0.98] shadow-sm"
          >
            {loading ? "Signing in..." : "Sign In"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-6 flex items-center gap-4">
          <div className="flex-1 h-px bg-outline-variant" />
          <span className="text-xs text-on-surface-variant uppercase tracking-widest">Or</span>
          <div className="flex-1 h-px bg-outline-variant" />
        </div>

        <p className="mt-6 text-center text-sm text-on-surface-variant">
          Need an account?{" "}
          <a href="/register" className="font-semibold text-primary hover:text-primary-dark">
            Register
          </a>
        </p>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-surface-dim flex items-center justify-center"><p className="text-on-surface-variant">Loading...</p></div>}>
      <LoginForm />
    </Suspense>
  )
}