import { sql } from "@/lib/db"

export const PAGE_SIZE = 10
const DELETED_USER = "(탈퇴한 사용자)"

export type PostListItem = {
  id: number
  title: string
  author: string
  views: number
  commentCount: number
  createdAt: string
}

const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v))

export async function listPosts(page: number, q: string) {
  const keyword = q.trim()
  const pattern = `%${keyword.replace(/[\\%_]/g, (c) => `\\${c}`)}%`

  const [{ count }] = await sql`
    SELECT count(*)::int AS count FROM posts
    WHERE ${keyword} = '' OR title ILIKE ${pattern} OR content ILIKE ${pattern}`

  const total = count as number
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const current = Math.min(Math.max(1, page), totalPages)

  const rows = await sql`
    SELECT p.id, p.title, u.username AS author, p.views, p.created_at,
           (SELECT count(*)::int FROM comments c WHERE c.post_id = p.id) AS comment_count
    FROM posts p LEFT JOIN users u ON u.id = p.author_id
    WHERE ${keyword} = '' OR p.title ILIKE ${pattern} OR p.content ILIKE ${pattern}
    ORDER BY p.id DESC
    LIMIT ${PAGE_SIZE} OFFSET ${(current - 1) * PAGE_SIZE}`

  const items: PostListItem[] = rows.map((r) => ({
    id: r.id,
    title: r.title,
    author: r.author ?? DELETED_USER,
    views: r.views,
    commentCount: r.comment_count,
    createdAt: iso(r.created_at),
  }))

  return { items, total, totalPages, page: current }
}

export async function getPost(id: number) {
  const rows = await sql`
    SELECT p.*, u.username AS author
    FROM posts p LEFT JOIN users u ON u.id = p.author_id
    WHERE p.id = ${id}`
  if (!rows.length) return null
  const p = rows[0]

  const comments = await sql`
    SELECT c.id, c.post_id, c.author_id, c.content, c.created_at, u.username AS author
    FROM comments c LEFT JOIN users u ON u.id = c.author_id
    WHERE c.post_id = ${id}
    ORDER BY c.id`

  return {
    id: p.id as number,
    title: p.title as string,
    content: p.content as string,
    authorId: p.author_id as number | null,
    views: p.views as number,
    createdAt: iso(p.created_at),
    updatedAt: iso(p.updated_at),
    author: (p.author as string | null) ?? DELETED_USER,
    comments: comments.map((c) => ({
      id: c.id as number,
      postId: c.post_id as number,
      authorId: c.author_id as number | null,
      content: c.content as string,
      createdAt: iso(c.created_at),
      author: (c.author as string | null) ?? DELETED_USER,
    })),
  }
}

export async function incrementViews(postId: number) {
  await sql`UPDATE posts SET views = views + 1 WHERE id = ${postId}`
}

export function formatDate(iso: string, withTime = true) {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    ...(withTime ? { hour: "2-digit", minute: "2-digit", hour12: false } : {}),
  }).format(new Date(iso))
}
