import { neon } from "@neondatabase/serverless"

/**
 * Neon PostgreSQL 연결.
 * 접속 문자열은 .env 파일의 DATABASE_URL에서 읽습니다.
 * 표(테이블)는 `npm run db:setup`으로 만듭니다.
 */

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL 환경변수가 없습니다. .env 파일을 확인하세요.")
}

export const sql = neon(process.env.DATABASE_URL)
