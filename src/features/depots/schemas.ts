import { z } from "zod"

import { EMAIL_MAX, EMAIL_PATTERN, MOBILE_PATTERN } from "@/features/users/constants"

import { COORD_DECIMALS, DEPOT_CODE_MAX, DEPOT_CODE_MIN, DEPOT_CODE_PATTERN, DEPOT_NAME_MAX } from "./constants"

/** Empty text means "not given" (null for the API). */
const optional = (schema: z.ZodString) => z.union([z.literal(""), schema])

const DECIMAL = new RegExp(`^-?\\d{1,3}(\\.\\d{1,${COORD_DECIMALS}})?$`)

/** A latitude or longitude typed as text: empty, or a number within ±max with up to 6 decimals. */
function coordinate(max: number, name: string) {
  return z
    .string()
    .trim()
    .refine((v) => v === "" || DECIMAL.test(v), `A number with up to ${COORD_DECIMALS} decimals, e.g. 23.810332`)
    .refine((v) => v === "" || Math.abs(Number(v)) <= max, `${name} must be between -${max} and ${max}`)
}

/**
 * Same rules as the backend DepotCreate / DepotUpdate, so most mistakes show
 * before saving. The code is checked only for a new depot (it never changes).
 */
export function depotFormSchema(isNew: boolean) {
  return z
    .object({
      depot_code: z.string().trim(),
      depot_name: z.string().trim().min(1, "Enter the depot name").max(DEPOT_NAME_MAX, `At most ${DEPOT_NAME_MAX} characters`),
      mobile_no: optional(z.string().trim().regex(MOBILE_PATTERN, "Digits only, 6 to 20, may start with +")),
      email: optional(z.string().trim().max(EMAIL_MAX).regex(EMAIL_PATTERN, "Enter a valid email")),
      latitude: coordinate(90, "Latitude"),
      longitude: coordinate(180, "Longitude"),
      active: z.boolean(),
    })
    .superRefine((values, ctx) => {
      // Half a location cannot be shown on a map.
      if (!values.latitude !== !values.longitude) {
        const missing = values.latitude ? "longitude" : "latitude"
        ctx.addIssue({ code: "custom", path: [missing], message: "Give both latitude and longitude, or neither" })
      }
      if (!isNew) return
      if (values.depot_code.length < DEPOT_CODE_MIN || values.depot_code.length > DEPOT_CODE_MAX) {
        ctx.addIssue({ code: "custom", path: ["depot_code"], message: `${DEPOT_CODE_MIN} to ${DEPOT_CODE_MAX} characters` })
      } else if (!DEPOT_CODE_PATTERN.test(values.depot_code)) {
        ctx.addIssue({ code: "custom", path: ["depot_code"], message: "Capital letters and digits only, e.g. RD28" })
      }
    })
}

export type DepotFormValues = z.infer<ReturnType<typeof depotFormSchema>>
