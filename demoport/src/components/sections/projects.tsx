import { ChevronDownIcon } from "lucide-react"
import { projects } from "@/lib/profile"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Section } from "./section"

export function Projects() {
  return (
    <Section id="projects" eyebrow="Projects" title="프로젝트">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {projects.map((p) => (
          <Card key={p.title} className="flex flex-col">
            <CardHeader>
              <CardDescription>
                {p.period} · {p.role}
              </CardDescription>
              <CardTitle className="leading-snug">{p.title}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-4">
              <p className="text-sm text-muted-foreground">{p.summary}</p>
              <ul className="flex flex-wrap gap-1.5">
                {p.tags.map((t) => (
                  <li key={t}>
                    <Badge variant="outline">{t}</Badge>
                  </li>
                ))}
              </ul>
              <details className="group mt-auto rounded-lg border bg-muted/40 text-sm">
                <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2 font-medium">
                  자세히 보기
                  <ChevronDownIcon className="size-4 transition-transform group-open:rotate-180" />
                </summary>
                <dl className="space-y-3 px-3 pb-3">
                  <div>
                    <dt className="font-semibold">문제</dt>
                    <dd className="text-muted-foreground">{p.problem}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold">접근</dt>
                    <dd className="text-muted-foreground">{p.approach}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold">결과</dt>
                    <dd className="text-muted-foreground">{p.result}</dd>
                  </div>
                </dl>
              </details>
            </CardContent>
          </Card>
        ))}
      </div>
    </Section>
  )
}
