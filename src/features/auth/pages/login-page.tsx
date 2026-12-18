import { AnimatedLogo } from "@/components/brand/animated-logo"

import { LoginForm } from "../components/login-form"
import { LoginHero } from "../components/login-hero"

export function LoginPage() {
  return (
    <div className="grid min-h-svh lg:grid-cols-[1.1fr_1fr]">
      <LoginHero />

      <main className="relative flex flex-col items-center justify-center px-6 py-12 sm:px-10">
        {/* Soft brand glow behind the form. */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-40 right-[-10%] size-[460px] rounded-full bg-primary/5 blur-3xl"
        />
        <div className="relative w-full max-w-[400px]">
          <AnimatedLogo className="mx-auto mb-10 max-w-[300px]" />

          <div className="fade-up mb-8 space-y-1.5" style={{ animationDelay: "0.5s" }}>
            <h1 className="text-2xl font-bold tracking-tight">Welcome back</h1>
            <p className="text-sm text-muted-foreground">
              Sign in to the ODMS admin panel. Depot users sign in with their depot code.
            </p>
          </div>

          <div className="fade-up" style={{ animationDelay: "0.65s" }}>
            <LoginForm />
          </div>

          <p className="mt-10 text-center text-xs text-muted-foreground">
            Trouble signing in? Contact your system admin.
          </p>
        </div>
      </main>
    </div>
  )
}
