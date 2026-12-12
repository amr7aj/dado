import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"
import styles from "./office-page-hero.module.css"

type Tone = "jade" | "iris" | "rose" | "ochre"

export function OfficePageHero({
  title, eyebrow, description, icon: Icon, tone = "jade", children,
}: {
  title: string
  eyebrow: string
  description: string
  icon: LucideIcon
  tone?: Tone
  children?: ReactNode
}) {
  return (
    <section className={styles.hero} data-tone={tone} aria-label={eyebrow}>
      <div className={styles.art} aria-hidden="true">
        <span /><span /><span /><span />
        <Icon size={34} strokeWidth={1.35} />
      </div>
      <div className={styles.copy}>
        <p className={styles.kicker}><span />{eyebrow}</p>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.description}>{description}</p>
      </div>
      {children && <div className={styles.actions}>{children}</div>}
    </section>
  )
}
