import { z } from "zod"

import { ROUTE_CODE_MAX, ROUTE_CODE_MIN, ROUTE_CODE_PATTERN, ROUTE_NAME_MAX } from "./constants"

/**
 * Same rules as the backend RouteCreate / RouteUpdate, so most mistakes show
 * before saving. The code is checked only for a new route (it never changes).
 * `activeDepots`: codes of the active depots; an active route needs one.
 */
export function routeFormSchema(isNew: boolean, activeDepots: string[]) {
  return z
    .object({
      route_code: z.string().trim(),
      route_name: z.string().trim().min(1, "Enter the route name").max(ROUTE_NAME_MAX, `At most ${ROUTE_NAME_MAX} characters`),
      depot_code: z.string().min(1, "Choose a depot"),
      active: z.boolean(),
    })
    .superRefine((values, ctx) => {
      if (values.active && values.depot_code && !activeDepots.includes(values.depot_code)) {
        ctx.addIssue({ code: "custom", path: ["depot_code"], message: "This depot is inactive. Pick an active depot, or switch the route off." })
      }
      if (!isNew) return
      if (values.route_code.length < ROUTE_CODE_MIN || values.route_code.length > ROUTE_CODE_MAX) {
        ctx.addIssue({ code: "custom", path: ["route_code"], message: `${ROUTE_CODE_MIN} to ${ROUTE_CODE_MAX} characters` })
      } else if (!ROUTE_CODE_PATTERN.test(values.route_code)) {
        ctx.addIssue({ code: "custom", path: ["route_code"], message: "Capital letters and digits only, e.g. 400001" })
      }
    })
}

export type RouteFormValues = z.infer<ReturnType<typeof routeFormSchema>>
