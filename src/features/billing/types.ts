// Shapes of the /panel/billing-rules API (backend app/modules/billing/schemas.py).

export type BillingMethod = "cash" | "credit"

/** all = every condition must match (AND), any = one is enough (OR). */
export type RuleMatchType = "all" | "any"

/** Invoice columns a condition may check (backend BillingRuleField). */
export type BillingRuleField =
  | "billing_type"
  | "sales_type"
  | "sales_org"
  | "plant"
  | "item_category"
  | "company_code"

export interface BillingRuleCondition {
  field: BillingRuleField
  match_values: string[]
}

export interface BillingRule {
  id: number
  name: string
  billing_method: BillingMethod
  match_type: RuleMatchType
  /** Lower number is checked first; the first rule that matches wins. */
  priority: number
  active: boolean
  conditions: BillingRuleCondition[]
  created_by: number | null
  created_at: string
  updated_at: string
}

/** Body of POST and PUT. PUT replaces the whole rule, conditions included. */
export interface BillingRuleInput {
  name: string
  billing_method: BillingMethod
  match_type: RuleMatchType
  priority: number
  active: boolean
  conditions: BillingRuleCondition[]
}

/** The billing method an invoice gets when no rule matches. */
export interface BillingSetting {
  default_billing_method: BillingMethod
  updated_by: number | null
  updated_at: string
}
