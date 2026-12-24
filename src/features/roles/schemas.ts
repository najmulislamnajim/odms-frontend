import { z } from "zod"

import { ROLE_CODE_MAX, ROLE_CODE_MIN, ROLE_CODE_PATTERN, ROLE_NAME_MAX } from "./constants"

/** Same rules as the backend RoleCreate, so most mistakes show before saving. */
export const roleFormSchema = z.object({
  role_name: z.string().trim().min(1, "Give the role a name").max(ROLE_NAME_MAX, `At most ${ROLE_NAME_MAX} characters`),
  role_code: z
    .string()
    .trim()
    .min(ROLE_CODE_MIN, `At least ${ROLE_CODE_MIN} characters`)
    .max(ROLE_CODE_MAX, `At most ${ROLE_CODE_MAX} characters`)
    .regex(ROLE_CODE_PATTERN, "Use lowercase letters and numbers, with single dashes between words (e.g. hub-dhaka)"),
  all_depot_access: z.boolean(),
  active: z.boolean(),
  permissions: z.array(z.string()),
})

export type RoleFormValues = z.infer<typeof roleFormSchema>
