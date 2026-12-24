import { z } from "zod"

import { passwordSchema } from "@/features/users/schemas"

import { DA_CODE_MAX, DA_CODE_PATTERN, DA_MOBILE_PATTERN, DA_NAME_MAX, SHORT_TEXT_MAX } from "./constants"

/** Empty text means "not given" (null for the API). */
const optionalShort = z.union([z.literal(""), z.string().trim().max(SHORT_TEXT_MAX, `At most ${SHORT_TEXT_MAX} characters`)])

/**
 * Same rules as the backend DaCreate / DaUpdate, so most mistakes show before saving.
 * Code and password are checked only for a new DA. `activeDepots`: an active DA needs one.
 */
export function daFormSchema(isNew: boolean, activeDepots: string[]) {
  return z
    .object({
      da_code: z.string().trim(),
      password: z.string(),
      da_name: z.string().trim().min(1, "Enter the DA's name").max(DA_NAME_MAX, `At most ${DA_NAME_MAX} characters`),
      mobile_no: z.string().trim().regex(DA_MOBILE_PATTERN, "6 to 15 digits, may start with +"),
      user_type: optionalShort,
      designation: optionalShort,
      depot_code: z.string().min(1, "Choose a depot"),
      active: z.boolean(),
      allow_multi_device: z.boolean(),
    })
    .superRefine((values, ctx) => {
      if (values.active && values.depot_code && !activeDepots.includes(values.depot_code)) {
        ctx.addIssue({ code: "custom", path: ["depot_code"], message: "This depot is inactive. Pick an active depot, or remove the DA." })
      }
      if (!isNew) return
      if (!values.da_code || values.da_code.length > DA_CODE_MAX) {
        ctx.addIssue({ code: "custom", path: ["da_code"], message: `1 to ${DA_CODE_MAX} digits` })
      } else if (!DA_CODE_PATTERN.test(values.da_code)) {
        ctx.addIssue({ code: "custom", path: ["da_code"], message: "Digits only, not starting with 0" })
      }
      const password = passwordSchema.safeParse(values.password)
      if (!password.success) {
        ctx.addIssue({ code: "custom", path: ["password"], message: password.error.issues[0]?.message ?? "Invalid" })
      }
    })
}

export type DaFormValues = z.infer<ReturnType<typeof daFormSchema>>
