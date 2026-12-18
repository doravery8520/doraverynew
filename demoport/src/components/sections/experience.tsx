import { experience } from "@/lib/profile"
import { Section } from "./section"

export function Experience() {
  return (
    <Section id="experience" eyebrow="Experience" title="경력">
      <ol className="relative space-y-10 border-l pl-8">
        {experience.map((job) => (
          <li key={job.org + job.period} className="relative">
            <span
              aria-hidden
              className="absolute top-1.5 -left-[2.4rem] size-3 rounded-full border-2 border-primary bg-background"
            />
            <p className="text-sm text-muted-foreground">{job.period}</p>
            <h3 className="mt-1 text-lg font-semibold">{job.org}</h3>
            <p className="text-sm font-medium text-primary">{job.role}</p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-muted-foreground">
              {job.highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </Section>
  )
}
