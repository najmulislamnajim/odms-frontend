import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import * as usersApi from "./api"
import type { PanelUserCreateInput, PanelUserFilters, PanelUserUpdateInput, UserLogFilters } from "./types"

export const userKeys = {
  all: ["users"] as const,
  lists: ["users", "list"] as const,
  logs: ["users", "logs"] as const,
  roleOptions: ["users", "role-options"] as const,
  depotOptions: ["users", "depot-options"] as const,
}

/** One page of users. The old page stays on screen while the next one loads. */
export function useUsers(filters: PanelUserFilters) {
  return useQuery({
    queryKey: [...userKeys.lists, filters],
    queryFn: () => usersApi.listUsers(filters),
    placeholderData: keepPreviousData,
  })
}

export function useUserLogs(filters: UserLogFilters, enabled = true) {
  return useQuery({
    queryKey: [...userKeys.logs, filters],
    queryFn: () => usersApi.listUserLogs(filters),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useRoleOptions() {
  return useQuery({ queryKey: userKeys.roleOptions, queryFn: usersApi.listRoleOptions, staleTime: 60_000 })
}

export function useDepotOptions() {
  return useQuery({ queryKey: userKeys.depotOptions, queryFn: usersApi.listDepotOptions, staleTime: 5 * 60_000 })
}

/**
 * Every write changes the list and adds a history row, so both reload.
 * Returned, so the mutation stays pending until the new list is in.
 */
function useInvalidateAfterChange() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: userKeys.lists }),
      queryClient.invalidateQueries({ queryKey: userKeys.logs }),
    ])
}

export function useCreateUser() {
  const invalidate = useInvalidateAfterChange()
  return useMutation({
    mutationFn: (body: PanelUserCreateInput) => usersApi.createUser(body),
    onSuccess: invalidate,
  })
}

export function useUpdateUser() {
  const invalidate = useInvalidateAfterChange()
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: PanelUserUpdateInput }) => usersApi.updateUser(id, body),
    onSuccess: invalidate,
  })
}

export function useSetLocked() {
  const invalidate = useInvalidateAfterChange()
  return useMutation({
    mutationFn: ({ id, locked }: { id: number; locked: boolean }) => usersApi.setLocked(id, locked),
    onSuccess: invalidate,
  })
}

export function useResetPassword() {
  const invalidate = useInvalidateAfterChange()
  return useMutation({
    mutationFn: ({ id, password }: { id: number; password: string }) => usersApi.resetPassword(id, password),
    onSuccess: invalidate,
  })
}
