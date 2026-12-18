import type { Metadata } from "next"
import { Suspense } from "react"
import { AuthForm } from "@/components/auth-form"

export const metadata: Metadata = { title: "로그인" }

export default function LoginPage() {
  return (
    <div className="py-10">
      <Suspense>
        <AuthForm mode="login" />
      </Suspense>
    </div>
  )
}
