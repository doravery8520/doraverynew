// 데이터베이스 표(테이블)를 만듭니다. 여러 번 실행해도 안전합니다.
// 실행: npm run db:setup
import { neon } from "@neondatabase/serverless"

const url = process.env.DATABASE_URL
if (!url) {
  console.error("DATABASE_URL 환경변수가 없습니다. .env 파일을 확인하세요.")
  process.exit(1)
}

const sql = neon(url)

const statements = [
  `CREATE TABLE IF NOT EXISTS users (
     id            SERIAL PRIMARY KEY,
     username      VARCHAR(20) NOT NULL,
     password_hash TEXT NOT NULL,
     created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower_idx ON users (lower(username))`,

  `CREATE TABLE IF NOT EXISTS sessions (
     token      CHAR(64) PRIMARY KEY,
     user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     expires_at TIMESTAMPTZ NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS sessions_expires_idx ON sessions (expires_at)`,

  `CREATE TABLE IF NOT EXISTS posts (
     id         SERIAL PRIMARY KEY,
     title      VARCHAR(100) NOT NULL,
     content    TEXT NOT NULL,
     author_id  INTEGER REFERENCES users(id) ON DELETE SET NULL,
     views      INTEGER NOT NULL DEFAULT 0,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,

  `CREATE TABLE IF NOT EXISTS comments (
     id         SERIAL PRIMARY KEY,
     post_id    INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
     author_id  INTEGER REFERENCES users(id) ON DELETE SET NULL,
     content    TEXT NOT NULL,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS comments_post_idx ON comments (post_id)`,
]

for (const statement of statements) {
  await sql.query(statement)
}

const tables = await sql`
  SELECT table_name FROM information_schema.tables
  WHERE table_schema = 'public' ORDER BY table_name`
console.log("완료! 테이블:", tables.map((t) => t.table_name).join(", "))
