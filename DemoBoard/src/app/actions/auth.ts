"use server"

import bcrypt from "bcryptjs"
import { redirect } from "next/navigation"
import { sql } from "@/lib/db"
import { createSession, deleteSession } from "@/lib/session"

export type AuthState = {
  error?: string
  username?: string
} | undefined

const USERNAME_RE = /^[a-zA-Z0-9_]{4,20}$/

function safeNext(value: FormDataEntryValue | null) {
  const next = typeof value === "string" ? value : ""
  // 외부 주소로의 리다이렉트를 막습니다.
  return next.startsWith("/") && !next.startsWith("//") ? next : "/posts"
}

export async function signup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const username = String(formData.get("username") ?? "").trim()
  const password = String(formData.get("password") ?? "")
  const confirm = String(formData.get("confirm") ?? "")

  if (!USERNAME_RE.test(username)) {
    return { error: "아이디는 영문, 숫자, 밑줄(_)로 4~20자여야 합니다.", username }
  }
  if (password.length < 6 || password.length > 72) {
    return { error: "비밀번호는 6~72자여야 합니다.", username }
  }
  if (password !== confirm) {
    return { error: "비밀번호 확인이 일치하지 않습니다.", username }
  }

  const passwordHash = await bcrypt.hash(password, 10)
  const rows = await sql`
    INSERT INTO users (username, password_hash) VALUES (${username}, ${passwordHash})
    ON CONFLICT DO NOTHING
    RETURNING id`

  if (!rows.length) {
    return { error: "이미 사용 중인 아이디입니다.", username }
  }
  const userId = rows[0].id as number

  await createSession(userId)
  redirect(safeNext(formData.get("next")))
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const username = String(formData.get("username") ?? "").trim()
  const password = String(formData.get("password") ?? "")

  if (!username || !password) {
    return { error: "아이디와 비밀번호를 입력해 주세요.", username }
  }

  const rows = await sql`
    SELECT id, password_hash FROM users WHERE lower(username) = lower(${username})`
  const user = rows[0] as { id: number; password_hash: string } | undefined
  const ok = user ? await bcrypt.compare(password, user.password_hash) : false

  if (!user || !ok) {
    return { error: "아이디 또는 비밀번호가 올바르지 않습니다.", username }
  }

  await createSession(user.id)
  redirect(safeNext(formData.get("next")))
}

export async function logout() {
  await deleteSession()
  redirect("/posts")
}
