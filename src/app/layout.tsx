import type { Metadata } from "next"
import { Geist, Geist_Mono, Montserrat } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "@/providers/theme-provider"
import { SessionProvider } from "@/providers/session-provider"
import ServiceWorkerRegister from "@/components/service-worker-register"
import PWAInstall from "@/components/pwa-install"

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] })
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] })
const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin"] })

export const metadata: Metadata = {
  title: "DYFI Conference Platform",
  description: "Digital platform for DYFI conferences — paperless agenda, motions, and suggestions",
  manifest: "/manifest.json",
  applicationName: "DYFI",
  appleWebApp: {
    capable: true,
    title: "DYFI",
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
  },
  other: {
    "theme-color": "#dc2626",
    "mobile-web-app-capable": "yes",
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${montserrat.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        <SessionProvider>
          <ServiceWorkerRegister />
          <ThemeProvider>{children}</ThemeProvider>
          <PWAInstall />
        </SessionProvider>
      </body>
    </html>
  )
}
