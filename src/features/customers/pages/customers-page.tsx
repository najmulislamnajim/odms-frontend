import { CustomersCard } from "../components/customers-card"

/** Customers of the user's depots with today's delivery / collection state, location and photo. Read only. */
export function CustomersPage() {
  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <CustomersCard />
    </div>
  )
}
