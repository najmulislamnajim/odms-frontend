import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { depotKeys } from "@/features/depots/hooks"

import * as dasApi from "./api"
import type { DaCreateInput, DaFilters, DaLogFilters, DaUpdateInput } from "./types"

export const daKeys = {
  all: ["das"] as const,
  lists: ["das", "list"] as const,
  logs: ["das", "logs"] as const,
  depotOptions: ["das", "depot-options"] as const,
}

/** One page of DAs. The old page stays on screen while the next one loads. */
export function useDas(filters: DaFilters) {
  return useQuery({
    queryKey: [...daKeys.lists, filters],
    queryFn: () => dasApi.listDas(filters),
    placeholderData: keepPreviousData,
  })
}

export function useDaLogs(filters: DaLogFilters, enabled = true) {
  return useQuery({
    queryKey: [...daKeys.logs, filters],
    queryFn: () => dasApi.listDaLogs(filters),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useDaDepotOptions() {
  return useQuery({ queryKey: daKeys.depotOptions, queryFn: dasApi.listDaDepotOptions, staleTime: 5 * 60_000 })
}

/**
 * A write changes the DA list and history, and the DA counts on the Depots page.
 * Returned, so the mutation stays pending until the new list is in.
 */
function useInvalidateAfterChange() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: daKeys.lists }),
      queryClient.invalidateQueries({ queryKey: daKeys.logs }),
      queryClient.invalidateQueries({ queryKey: depotKeys.lists }),
    ])
}

export function useCreateDa() {
  const invalidate = useInvalidateAfterChange()
  return useMutation({ mutationFn: (body: DaCreateInput) => dasApi.createDa(body), onSuccess: invalidate })
}

export function useUpdateDa() {
  const invalidate = useInvalidateAfterChange()
  return useMutation({
    mutationFn: ({ daCode, body }: { daCode: string; body: DaUpdateInput }) => dasApi.updateDa(daCode, body),
    onSuccess: invalidate,
  })
}

export function useSetDaLocked() {
  const invalidate = useInvalidateAfterChange()
  return useMutation({
    mutationFn: ({ daCode, locked }: { daCode: string; locked: boolean }) => dasApi.setDaLocked(daCode, locked),
    onSuccess: invalidate,
  })
}

export function useResetDaPassword() {
  const invalidate = useInvalidateAfterChange()
  return useMutation({
    mutationFn: ({ daCode, password }: { daCode: string; password: string }) => dasApi.resetDaPassword(daCode, password),
    onSuccess: invalidate,
  })
}
