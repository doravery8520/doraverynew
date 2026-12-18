import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { MessageSquareIcon, PenSquareIcon, SearchIcon } from "lucide-react"
import { formatDate, listPosts } from "@/lib/posts"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export const metadata: Metadata = { title: "게시판" }

export default function PostsPage({ searchParams }: PageProps<"/posts">) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">자유게시판</h1>
          <p className="text-sm text-muted-foreground">자유롭게 이야기를 나눠 보세요.</p>
        </div>
        <Button nativeButton={false} render={<Link href="/posts/new" />}>
          <PenSquareIcon data-icon="inline-start" />
          글쓰기
        </Button>
      </div>

      <Suspense fallback={<ListSkeleton />}>
        <PostList searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

async function PostList({ searchParams }: { searchParams: PageProps<"/posts">["searchParams"] }) {
  const sp = await searchParams
  const q = typeof sp.q === "string" ? sp.q : ""
  const page = Number(typeof sp.page === "string" ? sp.page : 1) || 1
  const { items, total, totalPages, page: current } = await listPosts(page, q)

  const href = (p: number) => {
    const params = new URLSearchParams()
    if (q) params.set("q", q)
    if (p > 1) params.set("page", String(p))
    const s = params.toString()
    return s ? `/posts?${s}` : "/posts"
  }

  const start = Math.max(1, current - 2)
  const end = Math.min(totalPages, start + 4)
  const pages = Array.from({ length: end - start + 1 }, (_, i) => start + i)

  return (
    <>
      <form action="/posts" className="flex gap-2">
        <Input name="q" defaultValue={q} placeholder="제목 또는 내용 검색" className="bg-background" />
        <Button type="submit" variant="outline">
          <SearchIcon data-icon="inline-start" />
          검색
        </Button>
      </form>

      <Card className="py-0">
        <CardContent className="px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16 text-center">번호</TableHead>
                <TableHead>제목</TableHead>
                <TableHead className="w-28">작성자</TableHead>
                <TableHead className="hidden w-28 sm:table-cell">작성일</TableHead>
                <TableHead className="hidden w-16 text-right sm:table-cell">조회</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                    {q ? `"${q}"에 대한 검색 결과가 없습니다.` : "아직 게시글이 없습니다. 첫 글을 작성해 보세요!"}
                  </TableCell>
                </TableRow>
              ) : (
                items.map((post) => (
                  <TableRow key={post.id}>
                    <TableCell className="text-center text-muted-foreground">{post.id}</TableCell>
                    <TableCell className="max-w-0">
                      <Link href={`/posts/${post.id}`} className="flex items-center gap-2 hover:underline">
                        <span className="truncate font-medium">{post.title}</span>
                        {post.commentCount > 0 && (
                          <Badge variant="secondary" className="shrink-0 gap-1">
                            <MessageSquareIcon />
                            {post.commentCount}
                          </Badge>
                        )}
                      </Link>
                    </TableCell>
                    <TableCell className="truncate">{post.author}</TableCell>
                    <TableCell className="hidden text-muted-foreground sm:table-cell">
                      {formatDate(post.createdAt, false)}
                    </TableCell>
                    <TableCell className="hidden text-right text-muted-foreground sm:table-cell">
                      {post.views}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="flex flex-col items-center gap-2">
        {totalPages > 1 && (
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href={href(Math.max(1, current - 1))}
                  text="이전"
                  aria-disabled={current === 1}
                  className={current === 1 ? "pointer-events-none opacity-50" : undefined}
                />
              </PaginationItem>
              {pages.map((p) => (
                <PaginationItem key={p}>
                  <PaginationLink href={href(p)} isActive={p === current}>
                    {p}
                  </PaginationLink>
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext
                  href={href(Math.min(totalPages, current + 1))}
                  text="다음"
                  aria-disabled={current === totalPages}
                  className={current === totalPages ? "pointer-events-none opacity-50" : undefined}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
        <p className="text-xs text-muted-foreground">전체 {total}개</p>
      </div>
    </>
  )
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="h-8 animate-pulse rounded-lg bg-muted" />
      <div className="h-72 animate-pulse rounded-xl bg-muted" />
    </div>
  )
}
