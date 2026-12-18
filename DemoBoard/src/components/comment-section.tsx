"use client"

import Link from "next/link"
import { useActionState, useEffect, useRef, useTransition } from "react"
import { XIcon } from "lucide-react"
import { toast } from "sonner"
import { addComment, deleteComment, type CommentFormState } from "@/app/actions/posts"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"

type CommentView = {
  id: number
  author: string
  authorId: number | null
  content: string
  createdAtText: string
}

type Props = {
  postId: number
  comments: CommentView[]
  currentUserId: number | null
}

export function CommentSection({ postId, comments, currentUserId }: Props) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">댓글 {comments.length}</h2>

      {comments.length > 0 && (
        <ul className="flex flex-col divide-y rounded-xl border bg-background">
          {comments.map((c) => (
            <CommentItem key={c.id} comment={c} postId={postId} mine={currentUserId !== null && c.authorId === currentUserId} />
          ))}
        </ul>
      )}

      {currentUserId ? (
        <CommentForm postId={postId} />
      ) : (
        <p className="rounded-xl border border-dashed bg-background p-4 text-center text-sm text-muted-foreground">
          댓글을 작성하려면{" "}
          <Link href={`/login?next=/posts/${postId}`} className="font-medium text-foreground underline">
            로그인
          </Link>
          해 주세요.
        </p>
      )}
    </section>
  )
}

function CommentItem({ comment, postId, mine }: { comment: CommentView; postId: number; mine: boolean }) {
  const [pending, startTransition] = useTransition()

  return (
    <li className="flex gap-3 p-4">
      <Avatar className="size-8">
        <AvatarFallback className="text-xs">{comment.author.slice(0, 1).toUpperCase()}</AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center gap-2 text-sm">
          <span className="font-medium">{comment.author}</span>
          <span className="text-xs text-muted-foreground">{comment.createdAtText}</span>
          {mine && (
            <Button
              variant="ghost"
              size="icon-xs"
              className="ml-auto"
              aria-label="댓글 삭제"
              disabled={pending}
              onClick={() => {
                if (!confirm("댓글을 삭제할까요?")) return
                startTransition(async () => {
                  await deleteComment(comment.id, postId)
                  toast.success("댓글이 삭제되었습니다.")
                })
              }}
            >
              <XIcon />
            </Button>
          )}
        </div>
        <p className="text-sm break-words whitespace-pre-wrap">{comment.content}</p>
      </div>
    </li>
  )
}

function CommentForm({ postId }: { postId: number }) {
  const [state, action, pending] = useActionState<CommentFormState, FormData>(
    addComment.bind(null, postId),
    undefined
  )
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (state?.ok) formRef.current?.reset()
    if (state?.error) toast.error(state.error)
  }, [state])

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-2">
      <Textarea name="content" placeholder="댓글을 입력하세요" maxLength={1000} required className="bg-background" />
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "등록 중..." : "댓글 등록"}
        </Button>
      </div>
    </form>
  )
}
