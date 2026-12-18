import Link from "next/link"
import { Suspense } from "react"
import { MessagesSquareIcon } from "lucide-react"
import { getCurrentUser } from "@/lib/session"
import { Button } from "@/components/ui/button"
import { UserMenu } from "@/components/user-menu"

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between px-4">
        <Link href="/posts" className="flex items-center gap-2 font-semibold">
          <MessagesSquareIcon className="size-5" />
          DemoBoard
        </Link>
        <Suspense fallback={<div className="h-8 w-28 animate-pulse rounded-lg bg-muted" />}>
          <HeaderAuth />
        </Suspense>
      </div>
    </header>
  )
}

async function HeaderAuth() {
  const user = await getCurrentUser()

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Button variant="ghost" nativeButton={false} render={<Link href="/login" />}>
          로그인
        </Button>
        <Button nativeButton={false} render={<Link href="/signup" />}>
          회원가입
        </Button>
      </div>
    )
  }

  return <UserMenu username={user.username} />
}
