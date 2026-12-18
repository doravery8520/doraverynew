import { profile } from "@/lib/profile"
import { ThemeToggle } from "@/components/theme-toggle"

const nav = [
  { href: "#about", label: "소개" },
  { href: "#skills", label: "역량" },
  { href: "#experience", label: "경력" },
  { href: "#projects", label: "프로젝트" },
  { href: "#contact", label: "연락" },
]

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4 px-4">
        <a href="#top" className="font-semibold tracking-tight">
          {profile.name}
        </a>
        <nav aria-label="섹션 이동" className="flex items-center gap-1 overflow-x-auto text-sm">
          {nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="hidden rounded-md px-2.5 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:block"
            >
              {item.label}
            </a>
          ))}
          <ThemeToggle />
        </nav>
      </div>
    </header>
  )
}
