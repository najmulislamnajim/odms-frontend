import { z } from "zod"

import { CONDITIONS_MAX, NAME_MAX, PRIORITY_MAX, PRIORITY_MIN, RULE_FIELDS, VALUE_MAX_LENGTH, VALUES_MAX } from "./constants"
import type { BillingRuleField } from "./types"

const fieldValues = RULE_FIELDS.map((f) => f.value) as [BillingRuleField, ...BillingRuleField[]]

const conditionSchema = z.object({
  field: z.enum(fieldValues, { error: "Choose a field" }),
  match_values: z
    .array(z.string().trim().min(1).max(VALUE_MAX_LENGTH, `Each value can have at most ${VALUE_MAX_LENGTH} characters`))
    .min(1, "Add at least one value")
    .max(VALUES_MAX, `At most ${VALUES_MAX} values`),
})

/** Same rules as the backend BillingRuleIn, so most mistakes show before saving. */
export const ruleFormSchema = z.object({
  name: z.string().trim().min(1, "Give the rule a name").max(NAME_MAX, `At most ${NAME_MAX} characters`),
  billing_method: z.enum(["cash", "credit"]),
  match_type: z.enum(["all", "any"]),
  priority: z
    .number({ error: "Enter a number" })
    .int("Use a whole number")
    .min(PRIORITY_MIN, `Use ${PRIORITY_MIN} or more`)
    .max(PRIORITY_MAX, `Use ${PRIORITY_MAX} or less`),
  active: z.boolean(),
  conditions: z
    .array(conditionSchema)
    .min(1, "Add at least one condition")
    .max(CONDITIONS_MAX)
    .superRefine((conditions, ctx) => {
      // The backend allows each field once per rule; point at the second one.
      const seen = new Set<string>()
      conditions.forEach((c, index) => {
        if (seen.has(c.field)) {
          ctx.addIssue({ code: "custom", message: "This field is already used in this rule", path: [index, "field"] })
        }
        seen.add(c.field)
      })
    }),
})

export type RuleFormValues = z.infer<typeof ruleFormSchema>
