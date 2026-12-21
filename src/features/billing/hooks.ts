import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import * as billingApi from "./api"
import type { BillingMethod, BillingRuleInput } from "./types"

/** Every billing query starts with this key, so one invalidate refreshes them all. */
export const billingKeys = {
  all: ["billing"] as const,
  rules: ["billing", "rules"] as const,
  setting: ["billing", "setting"] as const,
}

/**
 * All rules, active and inactive. The list is small (a handful of rules), so the
 * Active / Inactive filter runs in the browser and switching it needs no request.
 */
export function useBillingRules() {
  return useQuery({
    queryKey: billingKeys.rules,
    queryFn: () => billingApi.listRules(),
  })
}

export function useBillingSetting() {
  return useQuery({
    queryKey: billingKeys.setting,
    queryFn: billingApi.getSetting,
  })
}

/** Create when `id` is empty, otherwise replace that rule. */
export function useSaveRule() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id?: number; body: BillingRuleInput }) =>
      id ? billingApi.updateRule(id, body) : billingApi.createRule(body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: billingKeys.rules }),
  })
}

export function useDeleteRule() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: billingApi.deleteRule,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: billingKeys.rules }),
  })
}

export function useUpdateSetting() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (method: BillingMethod) => billingApi.updateSetting(method),
    // The answer is the new setting: put it in the cache instead of asking again.
    onSuccess: (setting) => queryClient.setQueryData(billingKeys.setting, setting),
  })
}
