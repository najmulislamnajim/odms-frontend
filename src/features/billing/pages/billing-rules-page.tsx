import { Info } from "lucide-react"

import { DefaultMethodCard } from "../components/default-method-card"
import { RulesCard } from "../components/rules-card"

/**
 * Billing rules: decide which invoices are cash and which are credit. The
 * transform checks the rules for each new invoice; no match means the default.
 */
export function BillingRulesPage() {
  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <div
        className="flex items-start gap-3 rounded-xl border border-info/20 bg-info-soft px-4 py-3 text-sm text-info"
        role="note"
      >
        <Info className="mt-0.5 size-4 shrink-0" />
        <p>
          Changes here apply only to invoices transformed <strong>after</strong> you save. Invoices that were already
          transformed keep their cash or credit.
        </p>
      </div>

      {/* Wide screens: default + how it works side by side, rules full width below.
          Phones: default, then the rules, and the explanation last. */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <DefaultMethodCard />
        <div className="order-last lg:order-none">
          <HowItWorks />
        </div>
        <div className="min-w-0 lg:col-span-2">
          <RulesCard />
        </div>
      </div>
    </div>
  )
}

/** Three short steps, so a new admin understands priority and the default without asking. */
function HowItWorks() {
  const steps = [
    "For each new invoice, active rules are checked from the lowest priority number.",
    "The first rule whose conditions match sets the invoice to cash or credit. Later rules are skipped.",
    "If no rule matches, the invoice gets the default.",
  ]
  return (
    <section className="rounded-xl border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="mb-4 text-base font-semibold">How it works</h2>
      <ol className="space-y-3">
        {steps.map((step, index) => (
          <li key={step} className="flex gap-3 text-sm">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-bold text-secondary-foreground">
              {index + 1}
            </span>
            <span className="text-muted-foreground">{step}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
