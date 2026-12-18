import type { Metadata } from "next"
import { Suspense } from "react"
import { notFound, redirect } from "next/navigation"
import { updatePost } from "@/app/actions/posts"
import { getPost } from "@/lib/posts"
import { getCurrentUser } from "@/lib/session"
import { PostForm } from "@/components/post-form"

export const metadata: Metadata = { title: "글 수정" }

export default function EditPostPage({ params }: PageProps<"/posts/[id]/edit">) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold tracking-tight">글 수정</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
        <EditForm params={params} />
      </Suspense>
    </div>
  )
}

async function EditForm({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const postId = Number(id)
  if (!Number.isInteger(postId)) notFound()

  const user = await getCurrentUser()
  if (!user) redirect(`/login?next=/posts/${postId}/edit`)

  const post = await getPost(postId)
  if (!post) notFound()
  if (post.authorId !== user.id) redirect(`/posts/${postId}`)

  return (
    <PostForm
      action={updatePost.bind(null, postId)}
      initial={{ title: post.title, content: post.content }}
      cancelHref={`/posts/${postId}`}
      submitLabel="수정 완료"
    />
  )
}
