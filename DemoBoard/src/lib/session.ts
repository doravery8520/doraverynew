import { randomBytes } from "crypto"
import { cookies } from "next/headers"
import { sql } from "@/lib/db"

const COOKIE_NAME = "demoboard_session"
const SESSION_DAYS = 7

export type CurrentUser = { id: number; username: string }

/** 새 세션을 만들고 httpOnly 쿠키에 저장합니다. (Server Action 전용) */
export async function createSession(userId: number) {
  const token = randomBytes(32).toString("hex")
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000)

  await sql`DELETE FROM sessions WHERE expires_at < now()`
  await sql`INSERT INTO sessions (token, user_id, expires_at) VALUES (${token}, ${userId}, ${expiresAt})`

  const cookieStore = await cookies()
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  })
}

/** 현재 세션을 삭제합니다. (Server Action 전용) */
export async function deleteSession() {
  const cookieStore = await cookies()
  const token = cookieStore.get(COOKIE_NAME)?.value
  if (token) await sql`DELETE FROM sessions WHERE token = ${token}`
  cookieStore.delete(COOKIE_NAME)
}

/** 로그인한 사용자 정보를 반환합니다. 로그인하지 않았다면 null. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(COOKIE_NAME)?.value
  if (!token) return null

  const rows = await sql`
    SELECT u.id, u.username
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token = ${token} AND s.expires_at > now()`
  return rows.length ? { id: rows[0].id as number, username: rows[0].username as string } : null
}
