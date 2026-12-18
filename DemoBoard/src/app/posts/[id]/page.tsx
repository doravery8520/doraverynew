import Link from "next/link"
import { Suspense } from "react"
import { notFound } from "next/navigation"
import { ArrowLeftIcon, EyeIcon, PencilIcon } from "lucide-react"
import { formatDate, getPost, incrementViews } from "@/lib/posts"
import { getCurrentUser } from "@/lib/session"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { CommentSection } from "@/components/comment-section"
import { DeletePostButton } from "@/components/delete-post-button"

export async function generateMetadata({ params }: PageProps<"/posts/[id]">) {
  const { id } = await params
  const post = await getPost(Number(id))
  return { title: post?.title ?? "게시글" }
}

export default function PostDetailPage({ params }: PageProps<"/posts/[id]">) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/posts" />}>
          <ArrowLeftIcon data-icon="inline-start" />
          목록으로
        </Button>
      </div>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
        <PostDetail params={params} />
      </Suspense>
    </div>
  )
}

async function PostDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const postId = Number(id)
  if (!Number.isInteger(postId)) notFound()

  const [user] = await Promise.all([getCurrentUser(), incrementViews(postId)])
  const post = await getPost(postId)
  if (!post) notFound()

  const isOwner = user?.id === post.authorId
  const edited = post.updatedAt !== post.createdAt

  return (
    <>
      <Card>
        <CardHeader className="gap-3">
          <CardTitle className="text-2xl leading-snug break-words">{post.title}</CardTitle>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{post.author}</span>
            <span>{formatDate(post.createdAt)}</span>
            {edited && <span>(수정됨 {formatDate(post.updatedAt)})</span>}
            <span className="flex items-center gap-1">
              <EyeIcon className="size-3.5" />
              {post.views}
            </span>
          </div>
        </CardHeader>
        <Separator />
        <CardContent>
          <div className="min-h-40 leading-relaxed break-words whitespace-pre-wrap">{post.content}</div>
          {isOwner && (
            <div className="mt-8 flex justify-end gap-2">
              <Button variant="outline" size="sm" nativeButton={false} render={<Link href={`/posts/${post.id}/edit`} />}>
                <PencilIcon data-icon="inline-start" />
                수정
              </Button>
              <DeletePostButton postId={post.id} />
            </div>
          )}
        </CardContent>
      </Card>

      <CommentSection
        postId={post.id}
        currentUserId={user?.id ?? null}
        comments={post.comments.map((c) => ({
          id: c.id,
          author: c.author,
          authorId: c.authorId,
          content: c.content,
          createdAtText: formatDate(c.createdAt),
        }))}
      />
    </>
  )
}
