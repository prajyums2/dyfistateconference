import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { connectDB } from "@/lib/db/mongoose"
import { User } from "@/lib/db/models/User"
import type { UserRole } from "@/lib/db/models/User"
import { ConferenceCommittee } from "@/lib/db/models/ConferenceCommittee"
import "next-auth/jwt"

declare module "next-auth" {
  interface User {
    role: UserRole
    committeeType?: string
    committeeConference?: string
  }
  interface Session {
    user: {
      id: string
      email: string
      name: string
      role: UserRole
      committeeType?: string
      committeeConference?: string
    }
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string
    role: UserRole
    committeeType?: string
    committeeConference?: string
  }
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
    async authorize(credentials) {
        const email = (credentials?.email as string)?.trim().toLowerCase()
        const password = credentials?.password as string

        console.log("🔍 [Auth Debug] Attempting login for:", email)

        if (!email || !password) {
          console.log("❌ [Auth Debug] Missing email or password")
          return null
        }

        await connectDB()

        // 1. Normal delegate/admin user login
        const user = await User.findOne({ email }).select("+password")
        
        if (user) {
          console.log("✅ [Auth Debug] User found in database")
          
          if (!user.password) {
            console.log("❌ [Auth Debug] User found, but no password hash exists in DB")
            return null
          }
          
          const isValid = await bcrypt.compare(password, user.password)
          console.log("🔑 [Auth Debug] Bcrypt password match result:", isValid)
          
          if (!isValid) return null
          
          return {
            id: user._id.toString(),
            email: user.email,
            name: user.name,
            role: user.role,
          }
        }

        console.log("⚠️ [Auth Debug] User not found, checking Committees...")

        // 2. Shared committee login
        const committee = await ConferenceCommittee.findOne({
          loginEmail: email,
          loginEnabled: true,
        }).select("+loginPasswordHash")

        if (committee) {
          console.log("✅ [Auth Debug] Committee found in database")
          
          if (!committee.loginPasswordHash) {
            console.log("❌ [Auth Debug] Committee found, but no loginPasswordHash exists")
            return null
          }

          const isValid = await bcrypt.compare(password, committee.loginPasswordHash)
          console.log("🔑 [Auth Debug] Bcrypt committee password match result:", isValid)
          
          if (!isValid) return null

          return {
            id: `committee:${committee._id}`,
            email: committee.loginEmail,
            name: committee.name,
            role: "committee",
            committeeType: committee.type,
            committeeConference: committee.conference.toString(),
          }
        }

        console.log("❌ [Auth Debug] No user or committee found with this email")
        return null
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id!
        token.role = user.role as UserRole
        token.committeeType = user.committeeType
        token.committeeConference = user.committeeConference
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string
        session.user.role = token.role as UserRole
        session.user.committeeType = token.committeeType as string | undefined
        session.user.committeeConference = token.committeeConference as string | undefined
      }
      return session
    },
    async redirect({ url, baseUrl }) {
      const proxy = process.env.AUTH_REDIRECT_PROXY_URL
      if (proxy) {
        if (url.startsWith("/")) return `${proxy}${url}`
        if (/^https?:\/\/localhost(:\d+)?($|\/)/.test(url)) {
          return url.replace(/^https?:\/\/localhost(:\d+)?/, proxy)
        }
      }
      if (url.startsWith("/")) return `${baseUrl}${url}`
      return url.startsWith("http") ? url : `${baseUrl}${url}`
    },
  },
  trustHost: true,
  pages: {
    signIn: "/login",
  },
  redirectProxyUrl: process.env.AUTH_REDIRECT_PROXY_URL || undefined,
  session: {
    strategy: "jwt",
    maxAge: 30 * 60, // 30 minutes in seconds
  },
})