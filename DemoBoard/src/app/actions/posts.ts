"use server"

import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { sql } from "@/lib/db"
import { getCurrentUser } from "@/lib/session"

export type PostFormState = {
  error?: string
  title?: string
  content?: string
} | undefined

export type CommentFormState = { error?: string; ok?: number } | undefined

function readPostForm(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim()
  const content = String(formData.get("content") ?? "").trim()
  let error: string | undefined
  if (!title) error = "제목을 입력해 주세요."
  else if (title.length > 100) error = "제목은 100자 이하로 입력해 주세요."
  else if (!content) error = "내용을 입력해 주세요."
  else if (content.length > 10000) error = "내용은 10,000자 이하로 입력해 주세요."
  return { title, content, error }
}

async function requireUser(next: string) {
  const user = await getCurrentUser()
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`)
  return user
}

export async function createPost(_prev: PostFormState, formData: FormData): Promise<PostFormState> {
  const user = await requireUser("/posts/new")
  const { title, content, error } = readPostForm(formData)
  if (error) return { error, title, content }

  const rows = await sql`
    INSERT INTO posts (title, content, author_id) VALUES (${title}, ${content}, ${user.id})
    RETURNING id`
  const id = rows[0].id as number

  revalidatePath("/posts")
  redirect(`/posts/${id}`)
}

export async function updatePost(
  postId: number,
  _prev: PostFormState,
  formData: FormData
): Promise<PostFormState> {
  const user = await requireUser(`/posts/${postId}/edit`)
  const { title, content, error } = readPostForm(formData)
  if (error) return { error, title, content }

  const rows = await sql`
    SELECT author_id FROM posts WHERE id = ${postId}`
  const result = !rows.length ? "missing" : rows[0].author_id !== user.id ? "forbidden" : "ok"
  if (result === "ok") {
    await sql`
      UPDATE posts SET title = ${title}, content = ${content}, updated_at = now()
      WHERE id = ${postId} AND author_id = ${user.id}`
  }

  if (result === "missing") return { error: "게시글을 찾을 수 없습니다.", title, content }
  if (result === "forbidden") return { error: "본인이 작성한 글만 수정할 수 있습니다.", title, content }

  revalidatePath("/posts")
  revalidatePath(`/posts/${postId}`)
  redirect(`/posts/${postId}`)
}

export async function deletePost(postId: number) {
  const user = await requireUser(`/posts/${postId}`)

  // 댓글은 ON DELETE CASCADE로 함께 삭제됩니다.
  const rows = await sql`
    DELETE FROM posts WHERE id = ${postId} AND author_id = ${user.id} RETURNING id`
  const ok = rows.length > 0

  if (!ok) throw new Error("게시글을 삭제할 수 없습니다.")
  revalidatePath("/posts")
  redirect("/posts")
}

export async function addComment(
  postId: number,
  _prev: CommentFormState,
  formData: FormData
): Promise<CommentFormState> {
  const user = await requireUser(`/posts/${postId}`)
  const content = String(formData.get("content") ?? "").trim()
  if (!content) return { error: "댓글 내용을 입력해 주세요." }
  if (content.length > 1000) return { error: "댓글은 1,000자 이하로 입력해 주세요." }

  const rows = await sql`
    INSERT INTO comments (post_id, author_id, content)
    SELECT id, ${user.id}, ${content} FROM posts WHERE id = ${postId}
    RETURNING id`
  const ok = rows.length > 0

  if (!ok) return { error: "게시글을 찾을 수 없습니다." }
  revalidatePath(`/posts/${postId}`)
  return { ok: Date.now() }
}

export async function deleteComment(commentId: number, postId: number) {
  const user = await requireUser(`/posts/${postId}`)
  await sql`DELETE FROM comments WHERE id = ${commentId} AND author_id = ${user.id}`
  revalidatePath(`/posts/${postId}`)
}
