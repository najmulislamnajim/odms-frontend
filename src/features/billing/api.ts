import { api, unwrap } from "@/lib/api-client"

import type { BillingMethod, BillingRule, BillingRuleInput, BillingSetting } from "./types"

// Raw HTTP calls for /panel/billing-rules. Components use the hooks in hooks.ts, not these.

const BASE = "/panel/billing-rules"

/** Rules in the order the transform checks them (priority, then id). */
export async function listRules(active?: boolean) {
  // axios drops `active` when it is undefined, so no filter means all rules.
  const res = await api.get(BASE, { params: { active } })
  return unwrap<BillingRule[]>(res.data)
}

export async function createRule(body: BillingRuleInput) {
  const res = await api.post(BASE, body)
  return unwrap<BillingRule>(res.data)
}

/** Full replace: the conditions sent become the rule's only conditions. */
export async function updateRule(id: number, body: BillingRuleInput) {
  const res = await api.put(`${BASE}/${id}`, body)
  return unwrap<BillingRule>(res.data)
}

/** The backend answers with data: null, so there is nothing to unwrap. */
export async function deleteRule(id: number) {
  await api.delete(`${BASE}/${id}`)
}

export async function getSetting() {
  const res = await api.get(`${BASE}/settings`)
  return unwrap<BillingSetting>(res.data)
}

export async function updateSetting(defaultBillingMethod: BillingMethod) {
  const res = await api.put(`${BASE}/settings`, { default_billing_method: defaultBillingMethod })
  return unwrap<BillingSetting>(res.data)
}
