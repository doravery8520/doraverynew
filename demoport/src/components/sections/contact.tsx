import { MailIcon } from "lucide-react"
import { profile } from "@/lib/profile"
import { Button } from "@/components/ui/button"
import { CopyEmailButton } from "@/components/copy-email-button"
import { Section } from "./section"

export function Contact() {
  return (
    <Section id="contact" eyebrow="Contact" title="연락하기">
      <p className="max-w-xl text-lg text-muted-foreground">
        채용, 협업, 기술 교류 등 무엇이든 편하게 메일 주세요.
      </p>
      <p className="mt-6 text-2xl font-semibold break-all">{profile.email}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button size="lg" nativeButton={false} render={<a href={`mailto:${profile.email}`} />}>
          <MailIcon />
          메일 보내기
        </Button>
        <CopyEmailButton email={profile.email} />
        {profile.links.map((l) => (
          <Button key={l.href} size="lg" variant="ghost" nativeButton={false} render={<a href={l.href} target="_blank" rel="noreferrer" />}>
            {l.label}
          </Button>
        ))}
      </div>
    </Section>
  )
}
