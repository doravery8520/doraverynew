import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { profile } from "@/lib/profile"
import { SiteHeader } from "@/components/site-header"
import { ThemeProvider } from "@/components/theme-provider"
import "./globals.css"

const geistSans = Geist({ variable: "--font-sans", subsets: ["latin"] })
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] })

const description = `${profile.name} · ${profile.role}. ${profile.tagline}`

export const metadata: Metadata = {
  title: `${profile.name} | ${profile.role}`,
  description,
  openGraph: {
    title: `${profile.name} | ${profile.role}`,
    description,
    type: "profile",
    locale: "ko_KR",
  },
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <ThemeProvider>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <footer className="border-t py-8 text-center text-xs text-muted-foreground">
            © {new Date().getFullYear()} {profile.name} ({profile.nameEn})
          </footer>
        </ThemeProvider>
      </body>
    </html>
  )
}
