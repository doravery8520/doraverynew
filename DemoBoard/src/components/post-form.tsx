"use client"

import Link from "next/link"
import { useActionState } from "react"
import { AlertCircleIcon } from "lucide-react"
import type { PostFormState } from "@/app/actions/posts"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

type Props = {
  action: (prev: PostFormState, formData: FormData) => Promise<PostFormState>
  initial?: { title: string; content: string }
  cancelHref: string
  submitLabel: string
}

export function PostForm({ action, initial, cancelHref, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState(action, undefined)

  return (
    <Card>
      <form action={formAction}>
        <CardContent className="flex flex-col gap-4">
          {state?.error && (
            <Alert variant="destructive">
              <AlertCircleIcon />
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor="title">제목</Label>
            <Input
              id="title"
              name="title"
              maxLength={100}
              defaultValue={state?.title ?? initial?.title}
              placeholder="제목을 입력하세요"
              required
              autoFocus
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="content">내용</Label>
            <Textarea
              id="content"
              name="content"
              maxLength={10000}
              defaultValue={state?.content ?? initial?.content}
              placeholder="내용을 입력하세요"
              className="min-h-72"
              required
            />
          </div>
        </CardContent>
        <CardFooter className="mt-6 justify-end gap-2">
          <Button variant="outline" nativeButton={false} render={<Link href={cancelHref} />}>
            취소
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? "저장 중..." : submitLabel}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
