"use client"

import { useTransition } from "react"
import { Trash2Icon } from "lucide-react"
import { deletePost } from "@/app/actions/posts"
import { Button } from "@/components/ui/button"

export function DeletePostButton({ postId }: { postId: number }) {
  const [pending, startTransition] = useTransition()

  return (
    <Button
      variant="destructive"
      size="sm"
      disabled={pending}
      onClick={() => {
        if (!confirm("이 게시글을 삭제할까요? 댓글도 함께 삭제됩니다.")) return
        startTransition(() => deletePost(postId))
      }}
    >
      <Trash2Icon data-icon="inline-start" />
      {pending ? "삭제 중..." : "삭제"}
    </Button>
  )
}
