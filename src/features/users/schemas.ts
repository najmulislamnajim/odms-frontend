import { z } from "zod"

import {
  EMAIL_MAX,
  EMAIL_PATTERN,
  MOBILE_PATTERN,
  NAME_MAX,
  PASSWORD_MAX,
  PASSWORD_MIN,
  USERNAME_MAX,
  USERNAME_MIN,
  USERNAME_PATTERN,
} from "./constants"

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN, `At least ${PASSWORD_MIN} characters`)
  .max(PASSWORD_MAX, `At most ${PASSWORD_MAX} characters`)

/** Empty text means "not given" (null for the API). */
const optional = (schema: z.ZodString) => z.union([z.literal(""), schema])

/**
 * Same rules as the backend PanelUserCreate / PanelUserUpdate, so most mistakes
 * show before saving. Username and password are checked only for a new user.
 */
export function userFormSchema(isNew: boolean) {
  return z
    .object({
      username: z.string().trim(),
      password: z.string(),
      name: z.string().trim().min(1, "Enter the user's name").max(NAME_MAX, `At most ${NAME_MAX} characters`),
      mobile_no: optional(z.string().trim().regex(MOBILE_PATTERN, "Digits only, 6 to 20, may start with +")),
      email: optional(z.string().trim().max(EMAIL_MAX).regex(EMAIL_PATTERN, "Enter a valid email")),
      role_code: z.string().min(1, "Choose a role"),
      depot_codes: z.array(z.string()),
      active: z.boolean(),
    })
    .superRefine((values, ctx) => {
      if (!isNew) return
      if (values.username.length < USERNAME_MIN || values.username.length > USERNAME_MAX) {
        ctx.addIssue({ code: "custom", path: ["username"], message: `${USERNAME_MIN} to ${USERNAME_MAX} characters` })
      } else if (!USERNAME_PATTERN.test(values.username)) {
        ctx.addIssue({ code: "custom", path: ["username"], message: "Letters, numbers, dot, dash and underscore only" })
      }
      const password = passwordSchema.safeParse(values.password)
      if (!password.success) {
        ctx.addIssue({ code: "custom", path: ["password"], message: password.error.issues[0]?.message ?? "Invalid" })
      }
    })
}

export type UserFormValues = z.infer<ReturnType<typeof userFormSchema>>
