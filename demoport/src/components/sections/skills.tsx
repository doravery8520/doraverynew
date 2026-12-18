import { CarIcon, LayersIcon, ActivityIcon, WrenchIcon } from "lucide-react"
import { skills } from "@/lib/profile"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Section } from "./section"

const icons = [CarIcon, LayersIcon, ActivityIcon, WrenchIcon]

export function Skills() {
  return (
    <Section id="skills" eyebrow="Skills" title="기술 역량">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {skills.map((group, i) => {
          const Icon = icons[i % icons.length]
          return (
            <Card key={group.category}>
              <CardHeader>
                <Icon className="size-5 text-primary" aria-hidden />
                <CardTitle>{group.category}</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-1.5 text-sm text-muted-foreground">
                  {group.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </Section>
  )
}
