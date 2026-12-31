import { InvoicesCard } from "../components/invoices-card"

/** Invoices of the user's depots: list, customer wise and gate pass wise views over one set of filters. Read only. */
export function InvoicesPage() {
  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <InvoicesCard />
    </div>
  )
}
