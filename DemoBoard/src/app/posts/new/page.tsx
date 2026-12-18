import type { Metadata } from "next"
import { Suspense } from "react"
import { redirect } from "next/navigation"
import { createPost } from "@/app/actions/posts"
import { getCurrentUser } from "@/lib/session"
import { PostForm } from "@/components/post-form"

export const metadata: Metadata = { title: "글쓰기" }

export default function NewPostPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold tracking-tight">글쓰기</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
        <NewPostForm />
      </Suspense>
    </div>
  )
}

async function NewPostForm() {
  const user = await getCurrentUser()
  if (!user) redirect("/login?next=/posts/new")
  return <PostForm action={createPost} cancelHref="/posts" submitLabel="등록" />
}
