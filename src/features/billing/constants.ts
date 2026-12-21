import type { BillingMethod, BillingRule, BillingRuleField, BillingRuleInput, RuleMatchType } from "./types"

/** Same order as the backend enum, so the field list never jumps around. */
export const RULE_FIELDS: { value: BillingRuleField; label: string }[] = [
  { value: "billing_type", label: "Billing type" },
  { value: "sales_type", label: "Sales type" },
  { value: "sales_org", label: "Sales org" },
  { value: "plant", label: "Plant" },
  { value: "item_category", label: "Item category" },
  { value: "company_code", label: "Company code" },
]

export function fieldLabel(field: BillingRuleField): string {
  return RULE_FIELDS.find((f) => f.value === field)?.label ?? field
}

export const METHOD_LABELS: Record<BillingMethod, string> = {
  cash: "Cash",
  credit: "Credit",
}

export const MATCH_TYPE_LABELS: Record<RuleMatchType, string> = {
  all: "All conditions (AND)",
  any: "Any condition (OR)",
}

// Limits the backend checks too (BillingRuleIn); the form shows them before saving.
export const NAME_MAX = 200
export const PRIORITY_MIN = 1
export const PRIORITY_MAX = 10_000
export const VALUE_MAX_LENGTH = 10
export const VALUES_MAX = 50
export const CONDITIONS_MAX = RULE_FIELDS.length

/** Gap between priorities of new rules, so a rule can later be put in between. */
export const PRIORITY_STEP = 10

/** Priority for a new rule: after the last one, so it is checked last. */
export function nextPriority(rules: BillingRule[] | undefined): number {
  const highest = Math.max(0, ...(rules ?? []).map((r) => r.priority))
  return Math.min(PRIORITY_MAX, highest + PRIORITY_STEP)
}

/** The PUT body for a rule we already have, e.g. to switch it on or off. */
export function toInput(rule: BillingRule): BillingRuleInput {
  return {
    name: rule.name,
    billing_method: rule.billing_method,
    match_type: rule.match_type,
    priority: rule.priority,
    active: rule.active,
    conditions: rule.conditions.map((c) => ({ field: c.field, match_values: [...c.match_values] })),
  }
}
