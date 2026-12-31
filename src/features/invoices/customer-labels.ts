// Shop names of customers seen on this page, so the customer filter can show
// "Rahman Pharmacy" instead of a bare id after a row click or a page reload.
const labels = new Map<string, string>()

export function rememberCustomer(customerId: string, shopName: string) {
  labels.set(customerId, shopName)
}

export function customerLabel(customerId: string): string | undefined {
  return labels.get(customerId)
}
