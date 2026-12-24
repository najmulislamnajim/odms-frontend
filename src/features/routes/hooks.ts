import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { depotKeys } from "@/features/depots/hooks"

import * as routesApi from "./api"
import type { RouteImportRow, RouteCreateInput, RouteFilters, RouteLogFilters, RouteTransferInput, RouteUpdateInput } from "./types"

export const routeKeys = {
  all: ["routes"] as const,
  lists: ["routes", "list"] as const,
  logs: ["routes", "logs"] as const,
  depotOptions: ["routes", "depot-options"] as const,
  depotRoutes: ["routes", "list", "depot-all"] as const,
}

/** One page of routes. The old page stays on screen while the next one loads. */
export function useRoutes(filters: RouteFilters, enabled = true) {
  return useQuery({
    queryKey: [...routeKeys.lists, filters],
    queryFn: () => routesApi.listRoutes(filters),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useRouteLogs(filters: RouteLogFilters, enabled = true) {
  return useQuery({
    queryKey: [...routeKeys.logs, filters],
    queryFn: () => routesApi.listRouteLogs(filters),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useRouteDepotOptions() {
  return useQuery({ queryKey: routeKeys.depotOptions, queryFn: routesApi.listRouteDepotOptions, staleTime: 5 * 60_000 })
}

/**
 * A write changes the route list and history, and the route counts on the Depots page.
 * Returned, so the mutation stays pending until the new list is in.
 */
function useInvalidateAfterChange() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: routeKeys.lists }),
      queryClient.invalidateQueries({ queryKey: routeKeys.logs }),
      queryClient.invalidateQueries({ queryKey: depotKeys.lists }),
    ])
}

export function useCreateRoute() {
  const invalidate = useInvalidateAfterChange()
  return useMutation({
    mutationFn: (body: RouteCreateInput) => routesApi.createRoute(body),
    onSuccess: invalidate,
  })
}

export function useUpdateRoute() {
  const invalidate = useInvalidateAfterChange()
  return useMutation({
    mutationFn: ({ routeCode, body }: { routeCode: string; body: RouteUpdateInput }) => routesApi.updateRoute(routeCode, body),
    onSuccess: invalidate,
  })
}

/** Every active route of one depot, for the transfer picker. Off until a depot is picked. */
export function useAllDepotRoutes(depotCode: string) {
  return useQuery({
    queryKey: [...routeKeys.depotRoutes, depotCode],
    queryFn: () => routesApi.listAllDepotRoutes(depotCode),
    enabled: !!depotCode,
  })
}

export function useTransferRoutes() {
  const invalidate = useInvalidateAfterChange()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: RouteTransferInput) => routesApi.transferRoutes(body),
    onSuccess: invalidate,
    // A refusal often means someone else moved a route meanwhile: reload, so the picker drops it.
    onError: () => queryClient.invalidateQueries({ queryKey: routeKeys.lists }),
  })
}

/**
 * Runs the Excel upload: a dry run only checks, a real run saves. Lists reload after a save
 * (a saved upload has no errors, else nothing was written).
 */
export function useImportRoutes() {
  const invalidate = useInvalidateAfterChange()
  return async (rows: RouteImportRow[], dryRun: boolean) => {
    const result = await routesApi.importRoutes(rows, dryRun)
    if (!dryRun && !result.errors.length) await invalidate()
    return result
  }
}
