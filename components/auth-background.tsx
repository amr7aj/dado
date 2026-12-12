export function AuthBackground() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 bg-background"
      style={{ backgroundImage: "radial-gradient(ellipse at 96% 0%, color-mix(in srgb, var(--accent) 80%, transparent), transparent 49%), radial-gradient(ellipse at 0% 97%, color-mix(in srgb, var(--secondary) 13%, transparent), transparent 54%)" }}
    />
  )
}
