import { AnimatedLogo } from "@/components/brand/animated-logo"

import { LoginBackground } from "../components/login-background"
import { LoginForm } from "../components/login-form"
import { LoginHero } from "../components/login-hero"

export function LoginPage() {
  return (
    <div className="light relative isolate grid min-h-svh text-foreground lg:grid-cols-[1.1fr_1fr]">
      <LoginBackground />
      <LoginHero />

      <main className="flex items-center justify-center px-4 py-8 sm:px-10 short:py-4">
        {/* The logo is navy, so the form sits on a white card. */}
        <div className="w-full max-w-[440px] rounded-xl bg-card p-6 text-card-foreground shadow-2xl shadow-black/30 sm:p-9 short:p-5 sm:short:px-8 sm:short:py-6">
          <AnimatedLogo className="mx-auto mb-8 max-w-[280px] short:mb-4 short:max-w-[200px]" />

          <div className="fade-up mb-6 space-y-1.5 short:mb-4 short:space-y-1" style={{ animationDelay: "0.5s" }}>
            <h1 className="text-2xl font-bold tracking-tight short:text-xl">Welcome back</h1>
            <p className="text-sm text-muted-foreground">
              Sign in to the ODMS admin panel. Depot users sign in with their depot code.
            </p>
          </div>

          <div className="fade-up" style={{ animationDelay: "0.65s" }}>
            <LoginForm />
          </div>

          <p className="mt-8 text-center text-xs text-muted-foreground short:mt-4">
            Trouble signing in? Contact your system admin.
          </p>
        </div>
      </main>
    </div>
  )
}
