import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import * as rolesApi from "./api"
import type { RoleCreateInput, RoleLogFilters, RoleUpdateInput } from "./types"

export const roleKeys = {
  all: ["roles"] as const,
  list: ["roles", "list"] as const,
  permissions: ["roles", "permissions"] as const,
  logs: ["roles", "logs"] as const,
}

/**
 * All roles in one request. There are only a few, so search and the
 * Active / Inactive filter run in the browser.
 */
export function useRoles() {
  return useQuery({ queryKey: roleKeys.list, queryFn: rolesApi.listRoles })
}

/** The permission list comes from the backend code, so it only changes with a deploy. */
export function usePermissionCatalog() {
  return useQuery({
    queryKey: roleKeys.permissions,
    queryFn: rolesApi.listPermissions,
    staleTime: Infinity,
  })
}

/** One page of the change history. The old page stays on screen while the next one loads. */
export function useRoleLogs(filters: RoleLogFilters, enabled = true) {
  return useQuery({
    queryKey: [...roleKeys.logs, filters],
    queryFn: () => rolesApi.listRoleLogs(filters),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useCreateRole() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: RoleCreateInput) => rolesApi.createRole(body),
    onSuccess: () => invalidateAfterChange(queryClient),
  })
}

export function useUpdateRole() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ roleCode, body }: { roleCode: string; body: RoleUpdateInput }) =>
      rolesApi.updateRole(roleCode, body),
    onSuccess: () => invalidateAfterChange(queryClient),
  })
}

export function useDeleteRole() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (roleCode: string) => rolesApi.deleteRole(roleCode),
    onSuccess: () => invalidateAfterChange(queryClient),
  })
}

/**
 * A create, change or delete updates the list and adds a history row, so both reload.
 * Returned, so the mutation stays pending until the new list is in.
 */
function invalidateAfterChange(queryClient: ReturnType<typeof useQueryClient>) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: roleKeys.list }),
    queryClient.invalidateQueries({ queryKey: roleKeys.logs }),
  ])
}
