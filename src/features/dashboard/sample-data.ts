// SAMPLE DATA ONLY. Replace with React Query hooks once the dashboard APIs exist.

export interface Kpi {
  key: "invoices" | "delivered" | "collected" | "returns"
  label: string
  value: string
  note: string
  trend: "up" | "down"
  /** Whether the trend is good news (more returns going up is bad). */
  good: boolean
}

export const KPIS: Kpi[] = [
  { key: "invoices", label: "Invoices today", value: "1,248", note: "+6.2% vs yesterday", trend: "up", good: true },
  { key: "delivered", label: "Delivered", value: "1,032", note: "82.7% of today's invoices", trend: "up", good: true },
  { key: "collected", label: "Cash collected (BDT)", value: "18,45,320", note: "71% of due amount", trend: "up", good: true },
  { key: "returns", label: "Returns", value: "46", note: "+9 vs yesterday", trend: "up", good: false },
]

export const STATUS_BREAKDOWN = [
  { label: "Delivered", value: 1032, tone: "success" },
  { label: "Partial", value: 58, tone: "warning" },
  { label: "Returned", value: 46, tone: "danger" },
  { label: "Pending", value: 112, tone: "muted" },
] as const

export const DEPOT_PROGRESS = [
  { code: "RD01", name: "Dhaka Central", delivered: 236, total: 260 },
  { code: "RD12", name: "Chattogram", delivered: 171, total: 205 },
  { code: "RD28", name: "Gazipur", delivered: 129, total: 168 },
  { code: "RD37", name: "Sylhet", delivered: 88, total: 131 },
  { code: "RD40", name: "Rajshahi", delivered: 74, total: 122 },
]

export const RECENT_INVOICES = [
  { invoice: "1100234561", customer: "Lazz Pharma", da: "Rahim Uddin", depot: "RD01", status: "Delivered", amount: "12,450.00" },
  { invoice: "1100234562", customer: "Tamanna Pharmacy", da: "Karim Mia", depot: "RD28", status: "Partial", amount: "8,300.50" },
  { invoice: "1100234563", customer: "Modern Drug House", da: "Sumon Ali", depot: "RD37", status: "Returned", amount: "2,910.00" },
  { invoice: "1100234564", customer: "City Medicine Corner", da: "Jahid Hasan", depot: "RD12", status: "Delivered", amount: "21,780.00" },
  { invoice: "1100234565", customer: "Popular Pharmacy", da: "Rahim Uddin", depot: "RD01", status: "Pending", amount: "5,640.00" },
] as const

export const TOP_DAS = [
  { name: "Rahim Uddin", depot: "RD01", delivered: 64, collected: "1,12,400" },
  { name: "Jahid Hasan", depot: "RD12", delivered: 59, collected: "98,750" },
  { name: "Karim Mia", depot: "RD28", delivered: 51, collected: "87,300" },
  { name: "Sumon Ali", depot: "RD37", delivered: 47, collected: "76,900" },
]
