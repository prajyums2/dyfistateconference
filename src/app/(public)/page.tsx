import { redirect } from "next/navigation"
import { auth } from "@/lib/auth/auth"
import LandingHome from "./landing-home"

export default async function HomePage() {
  const session = await auth()

  if (session) {
    if (session.user.role === "admin" || session.user.role === "super_admin") {
      redirect("/admin")
    }
    redirect("/dashboard")
  }

  return <LandingHome />
}
