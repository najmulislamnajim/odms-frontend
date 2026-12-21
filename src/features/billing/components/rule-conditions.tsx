import { Fragment } from "react"

import { fieldLabel } from "../constants"
import type { BillingRuleCondition, RuleMatchType } from "../types"

/** Codes as small monospace chips: SAP codes are easier to read this way. */
function ValueChips({ values }: { values: string[] }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      {values.map((value) => (
        <code key={value} className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
          {value}
        </code>
      ))}
    </span>
  )
}

/**
 * A rule's conditions as plain sentences, one per line:
 * "Billing type is ZF2 or ZF5", joined by AND / OR.
 */
export function RuleConditions({
  conditions,
  matchType,
}: {
  conditions: BillingRuleCondition[]
  matchType: RuleMatchType
}) {
  const joiner = matchType === "all" ? "AND" : "OR"
  return (
    <div className="space-y-1.5">
      {conditions.map((condition, index) => (
        <Fragment key={condition.field}>
          {index > 0 && <div className="text-[10px] font-bold tracking-wide text-muted-foreground">{joiner}</div>}
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm">
            <span className="font-medium">{fieldLabel(condition.field)}</span>
            <span className="text-muted-foreground">{condition.match_values.length > 1 ? "is one of" : "is"}</span>
            <ValueChips values={condition.match_values} />
          </div>
        </Fragment>
      ))}
    </div>
  )
}
