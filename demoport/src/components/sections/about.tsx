import { profile } from "@/lib/profile"
import { Badge } from "@/components/ui/badge"
import { Section } from "./section"

export function About() {
  return (
    <Section id="about" eyebrow="About" title="소개">
      <div className="grid gap-10 md:grid-cols-[2fr_1fr]">
        <div className="space-y-4 text-lg leading-relaxed">
          {profile.about.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
        <div>
          <h3 className="text-sm font-semibold text-muted-foreground">관심 분야</h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {profile.interests.map((i) => (
              <li key={i}>
                <Badge variant="secondary">{i}</Badge>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  )
}
