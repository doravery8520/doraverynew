import { ArrowDownIcon, MailIcon } from "lucide-react"
import { profile } from "@/lib/profile"
import { Button } from "@/components/ui/button"

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]"
      />
      <div className="relative mx-auto flex min-h-[calc(100svh-3.5rem)] w-full max-w-5xl flex-col justify-center px-4 py-24">
        <p className="text-sm font-medium text-primary">{profile.nameEn}</p>
        <h1 className="mt-3 text-5xl font-bold tracking-tight sm:text-6xl">{profile.name}</h1>
        <p className="mt-4 text-xl font-medium sm:text-2xl">{profile.role}</p>
        <p className="mt-3 max-w-xl text-muted-foreground">{profile.tagline}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button size="lg" nativeButton={false} render={<a href="#projects" />}>
            <ArrowDownIcon />
            프로젝트 보기
          </Button>
          <Button size="lg" variant="outline" nativeButton={false} render={<a href="#contact" />}>
            <MailIcon />
            연락하기
          </Button>
        </div>
      </div>
    </section>
  )
}
