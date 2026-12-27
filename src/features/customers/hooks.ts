import { keepPreviousData, useQuery } from "@tanstack/react-query"

import * as customersApi from "./api"
import type { CustomerFilters } from "./types"

export const customerKeys = {
  all: ["customers"] as const,
  lists: ["customers", "list"] as const,
  depotOptions: ["customers", "depot-options"] as const,
  routeOptions: ["customers", "route-options"] as const,
}

/**
 * One page of customers. The old page stays on screen while the next one loads.
 * Refreshes every minute: the delivery / collection flags change during the day.
 */
export function useCustomers(filters: CustomerFilters) {
  return useQuery({
    queryKey: [...customerKeys.lists, filters],
    queryFn: () => customersApi.listCustomers(filters),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  })
}

export function useCustomerDepotOptions() {
  return useQuery({
    queryKey: customerKeys.depotOptions,
    queryFn: customersApi.listCustomerDepotOptions,
    staleTime: 5 * 60_000,
  })
}

/** Routes of the picked depot. Off until a depot is picked (all routes of every depot is too long a list). */
export function useCustomerRouteOptions(depotCode: string | undefined) {
  return useQuery({
    queryKey: [...customerKeys.routeOptions, depotCode],
    queryFn: () => customersApi.listCustomerRouteOptions(depotCode!),
    enabled: !!depotCode,
    staleTime: 5 * 60_000,
  })
}
