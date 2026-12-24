const STREAKS = [12, 28, 44, 62, 80]

/** One backdrop for the whole login page: navy, a faint map grid and speed streaks like the logo. */
export function LoginBackground() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-brand-navy">
      <svg className="absolute inset-0 size-full opacity-[0.07]">
        <defs>
          <pattern id="login-grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="white" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#login-grid)" />
      </svg>
      {STREAKS.map((top, i) => (
        <span
          key={top}
          className="hero-streak absolute left-0 h-[3px] rounded-full bg-gradient-to-r from-transparent via-brand-red/70 to-transparent"
          style={{
            top: `${top}%`,
            width: `${14 + (i % 3) * 5}%`,
            animationDelay: `${i * 0.9}s`,
            animationDuration: `${5 + (i % 2) * 2}s`,
          }}
        />
      ))}
    </div>
  )
}
