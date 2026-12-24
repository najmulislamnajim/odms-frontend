import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { userKeys } from "@/features/users/hooks"

import * as depotsApi from "./api"
import type { DepotCreateInput, DepotFilters, DepotLogFilters, DepotUpdateInput } from "./types"

export const depotKeys = {
  all: ["depots"] as const,
  lists: ["depots", "list"] as const,
  logs: ["depots", "logs"] as const,
}

/** One page of depots. The old page stays on screen while the next one loads. */
export function useDepots(filters: DepotFilters, enabled = true) {
  return useQuery({
    queryKey: [...depotKeys.lists, filters],
    queryFn: () => depotsApi.listDepots(filters),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useDepotLogs(filters: DepotLogFilters, enabled = true) {
  return useQuery({
    queryKey: [...depotKeys.logs, filters],
    queryFn: () => depotsApi.listDepotLogs(filters),
    placeholderData: keepPreviousData,
    enabled,
  })
}

/**
 * A write changes the depot list and history, and also the depot's panel login,
 * which shows on the Panel Users page and in its depot options. All of them reload.
 * Returned, so the mutation stays pending until the new list is in.
 */
function useInvalidateAfterChange() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: depotKeys.all }),
      queryClient.invalidateQueries({ queryKey: userKeys.all }),
    ])
}

export function useCreateDepot() {
  const invalidate = useInvalidateAfterChange()
  return useMutation({
    mutationFn: (body: DepotCreateInput) => depotsApi.createDepot(body),
    onSuccess: invalidate,
  })
}

export function useUpdateDepot() {
  const invalidate = useInvalidateAfterChange()
  return useMutation({
    mutationFn: ({ depotCode, body }: { depotCode: string; body: DepotUpdateInput }) =>
      depotsApi.updateDepot(depotCode, body),
    onSuccess: invalidate,
  })
}

/** Applies the photo change of a saved depot form. Lists reload once it is done. */
export function useSaveDepotImage() {
  const invalidate = useInvalidateAfterChange()
  return useMutation({
    mutationFn: ({ depotCode, blob }: { depotCode: string; blob: Blob | null }) =>
      blob ? depotsApi.uploadDepotImage(depotCode, blob) : depotsApi.removeDepotImage(depotCode),
    onSettled: invalidate,
  })
}
