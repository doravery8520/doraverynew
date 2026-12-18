# DemoBoard

Next.js(App Router) + TypeScript + shadcn/ui(Tailwind CSS)로 만든 게시판 데모입니다.

## 실행

```bash
npm install
# .env.example을 복사해 .env를 만들고 DATABASE_URL에 Neon 접속 문자열을 넣습니다.
npm run db:setup   # 처음 한 번: 데이터베이스 표(테이블) 만들기
npm run dev
```

브라우저에서 http://localhost:3000 을 열면 됩니다.

## 기능

- **회원가입 / 로그인 / 로그아웃** — 아이디와 비밀번호만 사용
  - 아이디: 영문·숫자·`_` 4~20자 (대소문자 구분 없이 중복 불가)
  - 비밀번호: 6자 이상, bcrypt로 해시하여 저장
  - 세션은 httpOnly 쿠키(7일)로 유지
- **게시판** — 목록(페이지당 10개, 페이지네이션), 제목/내용 검색, 상세 보기, 조회수
- **글쓰기 / 수정 / 삭제** — 로그인 필요, 수정·삭제는 작성자 본인만 가능
- **댓글** — 로그인 사용자 작성, 본인 댓글 삭제

## 구조

```
src/
  app/
    actions/auth.ts      회원가입·로그인·로그아웃 Server Actions
    actions/posts.ts     게시글·댓글 Server Actions
    login/, signup/      인증 페이지
    posts/               목록 · new(글쓰기) · [id](상세) · [id]/edit(수정)
  components/            화면 컴포넌트 (ui/ 는 shadcn/ui)
  lib/
    db.ts                Neon 데이터베이스 연결
    session.ts           세션 쿠키 관리
    posts.ts             게시글 조회 함수
```

`scripts/setup-db.mjs` — 데이터베이스 표 만들기

## 데이터 저장

[Neon](https://neon.tech) PostgreSQL 데이터베이스에 저장합니다.

- 접속 문자열은 `.env` 파일의 `DATABASE_URL`에 있습니다. (`.env`는 git에 올라가지 않습니다)
- 표(테이블): `users`(회원), `sessions`(로그인 상태), `posts`(게시글), `comments`(댓글)
- 표 구조는 `scripts/setup-db.mjs`에 있고, `npm run db:setup`으로 만듭니다.
